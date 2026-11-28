import type { VercelRequest, VercelResponse } from "@vercel/node";

import { sql } from "../../server/db";
import {
  methodNotAllowed,
  readRawBody,
  requireDb,
  sendJson,
} from "../../server/http";
import {
  parseLemonWebhook,
  verifyLemonSignature,
} from "../../server/lemonsqueezy";

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    methodNotAllowed(res, ["POST"]);
    return;
  }
  if (!requireDb(res)) return;

  const secret = process.env.LEMONSQUEEZY_WEBHOOK_SECRET;
  if (!secret) {
    sendJson(res, 503, { error: "Webhook secret not configured" });
    return;
  }

  const rawBody = await readRawBody(req);
  const signature =
    (req.headers["x-signature"] as string | undefined) ?? null;

  if (!verifyLemonSignature(rawBody, signature, secret)) {
    sendJson(res, 401, { error: "Invalid signature" });
    return;
  }

  let grant;
  try {
    grant = parseLemonWebhook(rawBody);
  } catch {
    sendJson(res, 400, { error: "Invalid JSON" });
    return;
  }

  if (!grant) {
    sendJson(res, 400, { error: "Unrecognized webhook" });
    return;
  }

  const db = sql();

  const payloadJson = JSON.parse(rawBody) as Record<string, unknown>;
  const inserted = await db`
    insert into public.webhook_events (provider, external_event_id, event_name, payload)
    values ('lemonsqueezy', ${grant.externalEventId}, ${grant.eventName}, ${payloadJson as never})
    on conflict (provider, external_event_id) do nothing
    returning id
  `;

  if (inserted.length === 0) {
    sendJson(res, 200, { ok: true, duplicate: true });
    return;
  }

  const grantEvents = new Set([
    "license_key_created",
    "order_created",
    "subscription_created",
    "subscription_payment_success",
  ]);

  if (!grantEvents.has(grant.eventName) || !grant.email) {
    sendJson(res, 200, { ok: true, ignored: true });
    return;
  }

  const users = await db`
    select id from public.profiles where lower(email) = ${grant.email} limit 1
  `;
  const user = users[0] as { id: string } | undefined;
  if (!user) {
    sendJson(res, 200, { ok: true, pendingUser: true });
    return;
  }

  await db`
    insert into public.entitlements (
      user_id, plan, exam_id, license_key, valid_until, provider, external_event_id
    ) values (
      ${user.id},
      'pass',
      ${grant.examId ?? null},
      ${grant.licenseKey},
      ${grant.validUntil},
      'lemonsqueezy',
      ${grant.externalEventId}
    )
    on conflict (provider, external_event_id) do nothing
  `;

  sendJson(res, 200, { ok: true, granted: true, userId: user.id });
}

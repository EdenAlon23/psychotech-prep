import type { VercelRequest, VercelResponse } from "@vercel/node";
import { randomBytes } from "node:crypto";

import { sql } from "../../server/db.js";
import {
  methodNotAllowed,
  readRawBody,
  requireDb,
  sendJson,
} from "../../server/http.js";
import {
  parseLemonWebhook,
  verifyLemonSignature,
} from "../../server/lemonsqueezy.js";

export const config = {
  api: {
    bodyParser: false,
  },
};

function inviteCode(): string {
  return randomBytes(4).toString("hex").toUpperCase();
}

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

  if (grant.plan === "energy") {
    const amount = grant.energy ?? 15;
    await db`
      insert into public.energy_balances (user_id, balance, updated_at)
      values (${user.id}, ${amount}, now())
      on conflict (user_id) do update
        set balance = public.energy_balances.balance + ${amount},
            updated_at = now()
    `;
    sendJson(res, 200, { ok: true, energy: amount, userId: user.id });
    return;
  }

  if (grant.plan === "org") {
    const seats = grant.seats ?? 10;
    const code = inviteCode();
    const orgs = await db`
      insert into public.organizations (
        name, seat_limit, valid_until, invite_code, owner_user_id, provider, external_event_id
      ) values (
        ${grant.productName ?? "Organization"},
        ${seats},
        ${grant.validUntil},
        ${code},
        ${user.id},
        'lemonsqueezy',
        ${grant.externalEventId}
      )
      on conflict (provider, external_event_id) do nothing
      returning id, invite_code as "inviteCode"
    `;
    const org = orgs[0] as { id: string; inviteCode: string } | undefined;
    if (org) {
      await db`
        insert into public.org_members (org_id, user_id, role)
        values (${org.id}, ${user.id}, 'owner')
        on conflict do nothing
      `;
      await db`
        insert into public.entitlements (
          user_id, plan, exam_id, license_key, valid_until, billing_interval, provider, external_event_id
        ) values (
          ${user.id},
          'org',
          null,
          ${grant.licenseKey},
          ${grant.validUntil},
          'year',
          'lemonsqueezy',
          ${grant.externalEventId}
        )
        on conflict (provider, external_event_id) do nothing
      `;
    }
    sendJson(res, 200, {
      ok: true,
      granted: true,
      plan: "org",
      inviteCode: org?.inviteCode ?? code,
      userId: user.id,
    });
    return;
  }

  const plan = grant.plan === "pro" ? "pro" : "plus";
  await db`
    insert into public.entitlements (
      user_id, plan, exam_id, license_key, valid_until, provider, external_event_id
    ) values (
      ${user.id},
      ${plan},
      ${plan === "plus" ? (grant.examId ?? null) : null},
      ${grant.licenseKey},
      ${grant.validUntil},
      'lemonsqueezy',
      ${grant.externalEventId}
    )
    on conflict (provider, external_event_id) do nothing
  `;

  sendJson(res, 200, { ok: true, granted: true, plan, userId: user.id });
}

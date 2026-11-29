import type { VercelRequest, VercelResponse } from "@vercel/node";
import { z } from "zod";

import { sql } from "../../server/db.js";
import {
  methodNotAllowed,
  readJson,
  requireDb,
  requireSession,
  sendJson,
} from "../../server/http.js";

const Body = z.object({
  code: z.string().trim().min(4).max(32),
});

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    methodNotAllowed(res, ["POST"]);
    return;
  }
  if (!requireDb(res)) return;

  const session = await requireSession(req);
  if (!session) {
    sendJson(res, 401, { error: "יש להתחבר כדי להצטרף לארגון" });
    return;
  }

  const parsed = Body.safeParse(await readJson(req));
  if (!parsed.success) {
    sendJson(res, 400, { error: "קוד הזמנה לא תקין" });
    return;
  }

  const code = parsed.data.code.toUpperCase();
  const db = sql();

  const orgs = await db`
    select id, seat_limit as "seatLimit", valid_until as "validUntil"
    from public.organizations
    where upper(invite_code) = ${code}
    limit 1
  `;
  const org = orgs[0] as
    | { id: string; seatLimit: number; validUntil: string }
    | undefined;

  if (!org) {
    sendJson(res, 404, { error: "קוד הארגון לא נמצא" });
    return;
  }
  if (Date.parse(org.validUntil) < Date.now()) {
    sendJson(res, 410, { error: "המנוי הארגוני פג תוקף" });
    return;
  }

  const existing = await db`
    select 1 from public.org_members
    where org_id = ${org.id} and user_id = ${session.sub}
    limit 1
  `;
  if (existing.length > 0) {
    sendJson(res, 200, { ok: true, alreadyMember: true, plan: "org" });
    return;
  }

  const counts = await db`
    select count(*)::int as n from public.org_members where org_id = ${org.id}
  `;
  const n = (counts[0] as { n: number }).n;
  if (n >= org.seatLimit) {
    sendJson(res, 409, { error: "כל המקומות בארגון תפוסים" });
    return;
  }

  await db`
    insert into public.org_members (org_id, user_id, role)
    values (${org.id}, ${session.sub}, 'member')
  `;

  await db`
    insert into public.entitlements (
      user_id, plan, exam_id, license_key, valid_until, billing_interval, provider, external_event_id
    ) values (
      ${session.sub},
      'org',
      null,
      null,
      ${org.validUntil},
      'year',
      'org_invite',
      ${`${org.id}:${session.sub}`}
    )
    on conflict (provider, external_event_id) do nothing
  `;

  sendJson(res, 200, { ok: true, plan: "org" });
}

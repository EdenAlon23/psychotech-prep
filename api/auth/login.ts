import type { VercelRequest, VercelResponse } from "@vercel/node";

import {
  sessionCookieHeader,
  signSession,
  verifyPassword,
} from "../../server/auth.js";
import { sql } from "../../server/db.js";
import {
  methodNotAllowed,
  readJson,
  requireDb,
  sendJson,
} from "../../server/http.js";

interface Body {
  email?: string;
  password?: string;
  /** Honeypot — must stay empty. */
  website?: string;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    methodNotAllowed(res, ["POST"]);
    return;
  }
  if (!requireDb(res)) return;

  const body = readJson<Body>(req);
  if (body.website && String(body.website).trim()) {
    sendJson(res, 400, { error: "בקשה נחסמה" });
    return;
  }
  const email = body.email?.trim().toLowerCase();
  const password = body.password ?? "";
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 6) {
    sendJson(res, 400, { error: "נתונים לא תקינים" });
    return;
  }

  const db = sql();
  const rows = await db`
    select id, email, display_name, password_hash
    from public.profiles
    where lower(email) = ${email}
    limit 1
  `;
  const profile = rows[0] as
    | {
        id: string;
        email: string;
        display_name: string | null;
        password_hash: string;
      }
    | undefined;

  if (!profile) {
    sendJson(res, 401, { error: "אימייל או סיסמה שגויים" });
    return;
  }

  const ok = await verifyPassword(password, profile.password_hash);
  if (!ok) {
    sendJson(res, 401, { error: "אימייל או סיסמה שגויים" });
    return;
  }

  const token = await signSession({
    sub: profile.id,
    email: profile.email,
    displayName: profile.display_name ?? "לומד",
  });

  sendJson(
    res,
    200,
    {
      ok: true,
      user: {
        id: profile.id,
        email: profile.email,
        displayName: profile.display_name,
      },
    },
    { "Set-Cookie": sessionCookieHeader(token) },
  );
}

import type { VercelRequest, VercelResponse } from "@vercel/node";

import {
  hashPassword,
  sessionCookieHeader,
  signSession,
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
  displayName?: string;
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
  const displayName = body.displayName?.trim() || "לומד";

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 6) {
    sendJson(res, 400, { error: "נתונים לא תקינים" });
    return;
  }

  const passwordHash = await hashPassword(password);
  const db = sql();

  try {
    const rows = await db`
      insert into public.profiles (email, password_hash, display_name)
      values (${email}, ${passwordHash}, ${displayName})
      returning id, email, display_name
    `;
    const profile = rows[0] as {
      id: string;
      email: string;
      display_name: string | null;
    };

    const token = await signSession({
      sub: profile.id,
      email: profile.email,
      displayName: profile.display_name ?? displayName,
    });

    sendJson(
      res,
      201,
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
  } catch {
    sendJson(res, 409, { error: "האימייל כבר רשום" });
  }
}

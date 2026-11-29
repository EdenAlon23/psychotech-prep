import type { VercelRequest, VercelResponse } from "@vercel/node";

import { sql } from "../server/db.js";
import {
  methodNotAllowed,
  readJson,
  requireDb,
  requireSession,
  sendJson,
} from "../server/http.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!requireDb(res)) return;

  const session = await requireSession(req);
  if (!session) {
    sendJson(res, 401, { error: "Unauthorized" });
    return;
  }

  const db = sql();

  if (req.method === "GET") {
    const rows = await db`
      select payload, updated_at as "updatedAt"
      from public.progress_blobs
      where user_id = ${session.sub}
      limit 1
    `;
    const row = rows[0] as
      | { payload: Record<string, unknown>; updatedAt: string }
      | undefined;
    sendJson(res, 200, {
      payload: row?.payload ?? {},
      updatedAt: row?.updatedAt ?? null,
    });
    return;
  }

  if (req.method === "PUT") {
    const body = readJson<{ payload?: Record<string, unknown> }>(req);
    if (!body.payload || typeof body.payload !== "object") {
      sendJson(res, 400, { error: "Invalid payload" });
      return;
    }

    const serialized = JSON.stringify(body.payload);
    if (serialized.length > 1_500_000) {
      sendJson(res, 413, { error: "Progress too large" });
      return;
    }

    // Pass a parsed object so the Neon driver binds JSONB correctly.
    const payload = body.payload;
    const rows = await db`
      insert into public.progress_blobs (user_id, payload, updated_at)
      values (${session.sub}, ${payload as never}, now())
      on conflict (user_id) do update
        set payload = excluded.payload,
            updated_at = now()
      returning updated_at as "updatedAt"
    `;

    sendJson(res, 200, {
      ok: true,
      updatedAt: (rows[0] as { updatedAt: string }).updatedAt,
    });
    return;
  }

  methodNotAllowed(res, ["GET", "PUT"]);
}

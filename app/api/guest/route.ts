import { seatCount } from "../../seating";
import { env } from "cloudflare:workers";

export const dynamic = "force-dynamic";

type Rsvp = "yes" | "no";
type Vote = "cinnamon" | "cote";
type Reply = { token: string; rsvp: Rsvp; name: string; seat?: number; signature?: number[][][] };
type Action = Reply | { token: string; vote: Vote; selected: boolean };
type Snapshot = {
  rsvp: Rsvp | null;
  name: string | null;
  votes: string;
  seat: number | null;
  signature: string | null;
  occupied: string;
  cinnamon: number;
  cote: number;
};

const maxRequestBytes = 128 * 1024;

function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      Vary: "X-Guest-Token, Origin",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function isToken(value: unknown): value is string {
  return typeof value === "string" && value.length === 64 && !/[^0-9a-f]/i.test(value);
}

function validSignature(value: unknown): value is number[][][] {
  if (!Array.isArray(value) || value.length > 80) return false;
  let points = 0;
  for (const stroke of value) {
    if (!Array.isArray(stroke) || !stroke.length) return false;
    points += stroke.length;
    if (points > 1600) return false;
    for (const point of stroke) {
      if (!Array.isArray(point) || (point.length !== 2 && point.length !== 3)) return false;
      if (!point.every(n => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 1)) return false;
    }
  }
  return true;
}

function parseAction(body: unknown): Action | null {
  if (body === null || typeof body !== "object" || Array.isArray(body)) return null;
  const data = body as Record<string, unknown>;
  if (!isToken(data.token)) return null;

  const keys = Object.keys(data);
  if (data.vote === "cinnamon" || data.vote === "cote") {
    if (keys.some(key => !["token", "vote", "selected"].includes(key))) return null;
    if (data.selected !== undefined && typeof data.selected !== "boolean") return null;
    return { token: data.token, vote: data.vote, selected: data.selected !== false };
  }
  if (data.rsvp !== "yes" && data.rsvp !== "no") return null;
  if (keys.some(key => !["token", "rsvp", "name", "seat", "signature"].includes(key))) return null;
  if (typeof data.name !== "string") return null;
  const name = data.name.trim();
  if (!name || name.length > 40 || /[\u0000-\u001f\u007f-\u009f]/u.test(name)) return null;
  const reply: Reply = { token: data.token, rsvp: data.rsvp, name };
  if (data.seat !== undefined) {
    if (typeof data.seat !== "number" || !Number.isInteger(data.seat) || data.seat < 1 || data.seat > seatCount) return null;
    reply.seat = data.seat;
  }
  if (data.signature !== undefined) {
    if (!validSignature(data.signature)) return null;
    reply.signature = data.signature;
  }
  return reply;
}

async function readAction(request: Request): Promise<Action | Response> {
  const tooLarge = () => json({ error: "This reply is too large." }, 413);
  if (Number(request.headers.get("Content-Length")) > maxRequestBytes) return tooLarge();
  const reader = request.body?.getReader();
  if (reader) {
    const decoder = new TextDecoder();
    let raw = "";
    let bytes = 0;
    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        if (bytes > maxRequestBytes) return tooLarge();
        raw += decoder.decode(value, { stream: true });
      }
      const action = parseAction(JSON.parse(raw + decoder.decode()));
      if (action) return action;
    } catch {
      // Missing, interrupted or invalid JSON uses the same guest-facing response.
    } finally {
      reader.releaseLock();
    }
  }
  return json({ error: "Check your reply. An RSVP requires a name of up to 40 characters." }, 400);
}

async function hashToken(token: string) {
  const bytes = new TextEncoder().encode(token.toLowerCase());
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

// One query reads the private guest record and both public aggregates at the same instant.
function selectSnapshot(hash: string) {
  return env.DB.prepare(`
    WITH preferences AS (
      SELECT token_hash, vote AS venue FROM guests WHERE vote IS NOT NULL AND rsvp = 'yes'
      UNION SELECT token_hash, venue FROM restaurant_votes
    )
    SELECT guest.rsvp, guest.name, (SELECT json_group_array(venue) FROM preferences WHERE token_hash = ?1) AS votes, guest.seat, guest.signature, totals.cinnamon, totals.cote,
      (SELECT json_group_array(seat) FROM (
        SELECT seat FROM guests WHERE seat IS NOT NULL AND token_hash <> ?1 ORDER BY seat
      )) AS occupied
    FROM (
      SELECT count(CASE WHEN venue = 'cinnamon' THEN 1 END) AS cinnamon,
             count(CASE WHEN venue = 'cote' THEN 1 END) AS cote
      FROM preferences
    ) AS totals
    LEFT JOIN guests AS guest ON guest.token_hash = ?1
  `).bind(hash);
}

function guestView(row: Snapshot) {
  const votes = JSON.parse(row.votes) as Vote[];
  return json({
    rsvp: row.rsvp,
    name: row.name ?? "",
    votes,
    vote: votes.length === 1 ? votes[0] : null,
    counts: { cinnamon: row.cinnamon, cote: row.cote },
    seat: row.seat,
    signature: JSON.parse(row.signature ?? "[]"),
    occupiedSeats: JSON.parse(row.occupied),
  });
}

function unavailable() {
  return json({ error: "Your reply couldn’t be confirmed. Please try again." }, 503);
}

export async function GET(request: Request) {
  const token = request.headers.get("X-Guest-Token");
  if (!isToken(token)) return json({ error: "A valid invitation identifier is required." }, 400);
  try {
    const row = await selectSnapshot(await hashToken(token)).first<Snapshot>();
    return row ? guestView(row) : unavailable();
  } catch {
    return unavailable();
  }
}

function saveReply(hash: string, reply: Reply) {
  // A collision skips the entire insert or update, including any name and drawing edits.
  return env.DB.prepare(`
    INSERT INTO guests (token_hash, name, rsvp, seat, signature)
    SELECT ?1, ?2, ?3, ?4, coalesce(?5, '[]')
    WHERE ?4 IS NULL OR NOT EXISTS (
      SELECT 1 FROM guests WHERE seat = ?4 AND token_hash <> ?1
    )
    ON CONFLICT(token_hash) DO UPDATE SET
      name = excluded.name,
      rsvp = excluded.rsvp,
      vote = CASE WHEN excluded.rsvp = 'yes' THEN guests.vote ELSE NULL END,
      seat = CASE WHEN excluded.rsvp = 'yes' THEN coalesce(excluded.seat, guests.seat) ELSE NULL END,
      signature = coalesce(?5, guests.signature)
  `).bind(hash, reply.name, reply.rsvp, reply.rsvp === "yes" ? reply.seat ?? null : null,
    reply.signature === undefined ? null : JSON.stringify(reply.signature));
}

export async function POST(request: Request) {
  if (request.headers.get("Origin") !== new URL(request.url).origin) {
    return json({ error: "Please reply on the invitation page." }, 403);
  }
  if (request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return json({ error: "Please send your reply as JSON." }, 415);
  }
  const action = await readAction(request);
  if (action instanceof Response) return action;

  try {
    const hash = await hashToken(action.token);
    const changes = [];
    if ("vote" in action) {
      const statement = action.selected
        ? env.DB.prepare(`INSERT INTO restaurant_votes (token_hash, venue)
            SELECT token_hash, ?2 FROM guests WHERE token_hash = ?1 AND rsvp = 'yes'
            ON CONFLICT (token_hash, venue) DO NOTHING`)
        : env.DB.prepare("DELETE FROM restaurant_votes WHERE token_hash = ?1 AND venue = ?2");
      changes.push(statement.bind(hash, action.vote));
      // Existing guests may still have their original single preference in guests.vote.
      if (!action.selected) {
        changes.push(env.DB.prepare("UPDATE guests SET vote = NULL WHERE token_hash = ?1 AND vote = ?2").bind(hash, action.vote));
      }
    } else {
      changes.push(saveReply(hash, action));
      if (action.rsvp === "no") {
        changes.push(env.DB.prepare("DELETE FROM restaurant_votes WHERE token_hash = ?1").bind(hash));
      }
    }
    const results = await env.DB.batch<Snapshot>([...changes, selectSnapshot(hash)]);
    const snapshot = results[results.length - 1];
    const row = snapshot.results[0];
    if (!row) return unavailable();
    if ("vote" in action && row.rsvp !== "yes") {
      return json({ error: "Accept your invitation before choosing a restaurant." }, 409);
    }
    if ("rsvp" in action && action.rsvp === "yes" && action.seat !== undefined && row.seat !== action.seat) {
      return json({ error: "Another guest has taken that seat. Please choose an open seat.", occupiedSeats: JSON.parse(row.occupied) }, 409);
    }
    return guestView(row);
  } catch {
    return unavailable();
  }
}

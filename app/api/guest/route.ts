import { env } from "cloudflare:workers";

export const dynamic = "force-dynamic";

type Rsvp = "yes" | "no";
type Vote = "cinnamon" | "cote";
type Snapshot = {
  rsvp: Rsvp | null;
  name: string | null;
  vote: Vote | null;
  cinnamon: number;
  cote: number;
};

type Action =
  | { token: string; rsvp: Rsvp; name?: string }
  | { token: string; vote: Vote };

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

function parseAction(body: unknown): Action | null {
  if (body === null || typeof body !== "object" || Array.isArray(body)) return null;
  const data = body as Record<string, unknown>;
  if (!isToken(data.token)) return null;

  const keys = Object.keys(data);
  if (data.vote === "cinnamon" || data.vote === "cote") {
    if (keys.length !== 2) return null;
    return { token: data.token, vote: data.vote };
  }
  if (data.rsvp !== "yes" && data.rsvp !== "no") return null;
  if (keys.some((key) => !["token", "rsvp", "name"].includes(key))) return null;
  if (data.name === undefined) return { token: data.token, rsvp: data.rsvp };
  if (typeof data.name !== "string") return null;
  const name = data.name.trim();
  // eslint-disable-next-line no-control-regex -- Place cards use a single printable line.
  if (name.length > 40 || /[\u0000-\u001f\u007f-\u009f]/u.test(name)) return null;
  return { token: data.token, rsvp: data.rsvp, name };
}

async function hashToken(token: string) {
  const bytes = new TextEncoder().encode(token.toLowerCase());
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

// Reading the guest and both counts in one query keeps all fields in the same snapshot.
function selectSnapshot(hash: string) {
  return env.DB.prepare(`
    SELECT guest.rsvp, guest.name, guest.vote, totals.cinnamon, totals.cote
    FROM (
      SELECT count(CASE WHEN vote = 'cinnamon' THEN 1 END) AS cinnamon,
             count(CASE WHEN vote = 'cote' THEN 1 END) AS cote
      FROM guests
    ) AS totals
    LEFT JOIN guests AS guest ON guest.token_hash = ?1
  `).bind(hash);
}

function guestView(row: Snapshot) {
  return json({
    rsvp: row.rsvp,
    name: row.name ?? "",
    vote: row.vote,
    counts: { cinnamon: row.cinnamon, cote: row.cote },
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

export async function POST(request: Request) {
  if (request.headers.get("Origin") !== new URL(request.url).origin) {
    return json({ error: "Please reply on the invitation page." }, 403);
  }
  if (request.headers.get("Content-Type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return json({ error: "Please send your reply as JSON." }, 415);
  }

  const action = parseAction(await request.json().catch(() => null));
  if (!action) return json({ error: "Check your reply and use a name of up to 40 characters." }, 400);

  try {
    const hash = await hashToken(action.token);
    const change = "vote" in action
      ? env.DB.prepare("UPDATE guests SET vote = ?2 WHERE token_hash = ?1 AND rsvp = 'yes'")
          .bind(hash, action.vote)
      : env.DB.prepare(`
          INSERT INTO guests (token_hash, name, rsvp) VALUES (?1, coalesce(?2, ''), ?3)
          ON CONFLICT(token_hash) DO UPDATE SET
            name = coalesce(?2, guests.name),
            rsvp = excluded.rsvp,
            vote = CASE WHEN excluded.rsvp = 'yes' THEN guests.vote ELSE NULL END
        `).bind(hash, action.name ?? null, action.rsvp);
    const [, snapshot] = await env.DB.batch<Snapshot>([change, selectSnapshot(hash)]);
    const row = snapshot.results[0];
    if (!row) return unavailable();
    if ("vote" in action && row.rsvp !== "yes") {
      return json({ error: "Accept your invitation before choosing a restaurant." }, 409);
    }
    return guestView(row);
  } catch {
    return unavailable();
  }
}

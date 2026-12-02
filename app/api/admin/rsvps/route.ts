import { env } from "cloudflare:workers";
import { preferencesCte } from "../../../../db/preferences";

export const dynamic = "force-dynamic";

function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" },
  });
}

export async function GET() {
  try {
    const { results } = await env.DB.prepare(
      `
        ${preferencesCte}
        SELECT g.name, g.rsvp, g.seat,
          (SELECT json_group_array(venue) FROM preferences
           WHERE token_hash = g.token_hash AND g.rsvp = 'yes') AS votes
        FROM guests AS g
        ORDER BY g.seat IS NULL, g.seat, g.name COLLATE NOCASE
      `,
    ).all<{ name: string; rsvp: string; seat: number | null; votes: string }>();
    return json(results.map(guest => ({ ...guest, votes: JSON.parse(guest.votes) })));
  } catch {
    return json(null, 503);
  }
}

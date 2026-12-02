import { env } from "cloudflare:workers";

export const dynamic = "force-dynamic";

function json(body: unknown, status = 200) {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" },
  });
}

export async function GET(request: Request) {
  // Sites authenticates the visitor and supplies these headers at its edge.
  if (!request.headers.get("oai-authenticated-user-id")) return json(null, 401);
  const owner = env.RSVP_ADMIN_EMAIL?.trim().toLowerCase();
  const email = request.headers.get("oai-authenticated-user-email")?.trim().toLowerCase();
  if (!owner || email !== owner) return json(null, 403);

  try {
    const { results } = await env.DB.prepare(
      "SELECT name, rsvp, seat FROM guests ORDER BY name COLLATE NOCASE, seat",
    ).all();
    return json(results);
  } catch {
    return json(null, 503);
  }
}

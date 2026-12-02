interface CloudflareBindings {
  DB: D1Database;
  RSVP_ADMIN_EMAIL?: string;
}

declare namespace Cloudflare {
  interface Env extends CloudflareBindings {}
}

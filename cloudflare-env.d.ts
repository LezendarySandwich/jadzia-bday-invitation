interface CloudflareBindings {
  DB: D1Database;
}

declare namespace Cloudflare {
  interface Env extends CloudflareBindings {}
}

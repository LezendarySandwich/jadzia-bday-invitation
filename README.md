# Jadzia’s 26th birthday dinner

An invitation from Jadzia for Saturday 12 December 2026, around 8 pm in East London. Opening the sculpted wax seal draws a single printed sheet out of the envelope. The text stays on that sheet as it settles, with reply controls beneath it. Each guest enters their name to accept or decline. The dinner table has eleven individually selectable settings. Selecting a chair previews the guest’s folded place card. Confirming the RSVP reserves the seat. Guests can reopen the invitation, change their reply or vote for a restaurant.

The opening uses a native HTML disclosure and the letter has its own opaque paper surface, so guests can read it while the 3D engine loads. The initial cover is a high-resolution render of the same scene, replaced by live Three.js as soon as the scene is ready. The renderer uses the display resolution up to a pixel ratio of two, with multisample antialiasing where supported. Animated highlights and particles have separate quality settings. Reduced motion skips the opening choreography. The guest controls work with WebGL disabled.

## Run locally

Use Node 22.13 or newer. Run `npm run install:ci` and `npm run build`. For a fresh local D1 database, apply the schema migrations in filename order. On an existing preview database, apply only pending migrations. Migration 0003 clears the test guest list and votes once when the table expands to eleven.

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_sloppy_sister_grimm.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0001_guest_seats_and_signatures.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0002_restaurant_votes.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0003_eleven_seat_reset.sql
```

Run `npm run dev` for development or `npm start` for a local check of the compiled Worker. ChatGPT Sites applies pending hosted migrations during publication.

## Guest records

The shared link remembers the browser using a random 32-byte identifier. Guests can copy a personal invitation link after responding to recover and edit the same response from another browser. The URL fragment stays client-side on navigation. The API stores only the SHA-256 hash of the identifier in D1.

An accepted guest can reserve one of eleven seats and vote for either, both or neither restaurant. A seat can belong to one guest at a time. A decline releases the seat and clears all of that guest’s votes. Anonymous occupied seat numbers and aggregate restaurant counts are visible. Only the bearer of the personal guest identifier can retrieve that guest’s name and drawing. Drawings consist of bounded, normalized pen strokes.

## Sources

The envelope, wax fragments, glass sculpture, candlesticks and table are geometry lit by a procedural studio environment. Flames and ember particles use GLSL shaders. The restaurant menus use official branch photography from [Cinnamon Kitchen City](https://www.cinnamon-kitchen.com/london-city/) and [Côte St Katharine Docks](https://www.cote.co.uk/restaurant/st-katharine-docks). Font licences are in `public/fonts`.

The walnut tabletop, upholstery and napkins use locally hosted albedo and normal maps derived from [American Walnut Veneer](https://polyhaven.com/a/american_walnut_veneer), [Leather Red 02](https://polyhaven.com/a/leather_red_02) and [Rough Linen](https://polyhaven.com/a/rough_linen). Poly Haven releases these textures under [CC0](https://polyhaven.com/license).

Three-course food prices are stored in pence in `app/restaurantMenus.ts`. Displayed totals add estimated 12.5% discretionary service before rounding each person’s share.

## Host guest list

Open `/admin` and sign in with the site owner's ChatGPT account to view current replies. The server checks the Sites-authenticated identity against the `RSVP_ADMIN_EMAIL` runtime secret before reading names, RSVP statuses, seat assignments and restaurant votes.

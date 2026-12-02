# Jadzia’s 26th birthday dinner

A Three.js birthday invitation from Sanskar Mani. The envelope floats in an obsidian studio alongside a refractive glass sculpture. Breaking the wax seal opens the letter. Its reverse accepts calligraphy or fountain-pen strokes. At the orbitable supper table, each of the ten tapers represents one seat. Choosing a candle saves the RSVP and places the guest’s folded card beside it. Guests can return to their card, change seats or vote for a restaurant.

The renderer caps pixel ratio at two. On software WebGL, it reuses stationary geometry and simplifies glass during motion. Reduced motion skips the camera flight and opening choreography. The guest controls, RSVP and signing also work when WebGL is unavailable.

## Run locally

Use Node 22.13 or newer. Run `npm run install:ci` and `npm run build`. For a fresh local D1 database, apply both schema migrations in filename order. On an existing preview database, apply only pending migrations.

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_sloppy_sister_grimm.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0001_guest_seats_and_signatures.sql
```

Run `npm run dev` for development or `npm start` for a local check of the compiled Worker. ChatGPT Sites applies pending hosted migrations during publication.

## Guest records

The shared link remembers the browser using a random 32-byte identifier. Guests can copy a personal invitation link after responding to recover and edit the same response from another browser. The URL fragment stays client-side on navigation. The API stores only the SHA-256 hash of the identifier in D1.

An accepted guest can reserve one of ten seats and vote for one restaurant. A seat can belong to one guest at a time. A decline releases the seat and clears the vote. Anonymous occupied seat numbers and aggregate restaurant counts are visible. Only the bearer of the personal guest identifier can retrieve that guest’s name and drawing. Drawings consist of bounded, normalized pen strokes. Existing replies from before seat selection are preserved.

## Sources

The envelope, wax fragments, glass sculpture, candlesticks and table are geometry lit by a procedural studio environment. Flames and ember particles use GLSL shaders. The pen records normalized strokes that can be drawn on both the letter and the table’s place card. Web Audio synthesizes the opt-in sound effects. The restaurant menus use official branch photography from [Cinnamon Kitchen City](https://www.cinnamon-kitchen.com/london-city/) and [Côte St Katharine Docks](https://www.cote.co.uk/restaurant/st-katharine-docks). Font licences are in `public/fonts`.

Three-course food prices are stored in pence in `app/restaurantMenus.ts`. Displayed totals add estimated 12.5% discretionary service before rounding each person’s share.

# Jadzia’s 26th birthday dinner

A dinner invitation from Sanskar Mani. A custom WebGL fragment shader lights the burgundy velvet behind a cotton-paper envelope. Breaking its wax seal opens the letter with a damped spring. Choosing a seat or personalising a place card brings a single editorial table into view. Selecting a seat saves the RSVP. Guests can write or draw on their place card, save it, and vote for a restaurant. Sound is opt-in.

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

The velvet, candlelight, gold embers and paper textures are procedural. The table uses vector artwork, the fountain pen uses Canvas, and the wax, paper and glass sounds are synthesized with Web Audio. The restaurant menus use official branch photography from [Cinnamon Kitchen City](https://www.cinnamon-kitchen.com/london-city/) and [Côte St Katharine Docks](https://www.cote.co.uk/restaurant/st-katharine-docks). Font licences are in `public/fonts`.

Three-course food prices are stored in pence in `app/restaurantMenus.ts`. Displayed totals add estimated 12.5% discretionary service before rounding each person’s share.

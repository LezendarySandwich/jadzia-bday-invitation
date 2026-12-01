# Jadzia’s 26th birthday dinner

A personal dinner invitation from Sanskar, with an RSVP and a restaurant vote. Built with Vinext, a Cloudflare Worker and the existing ChatGPT Site’s managed D1 database.

## Running the invitation

Use Node 22.13 or newer. Install the locked dependencies with `npm run install:ci` and run `npm run build`. In a fresh checkout, initialise local D1 before testing.

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_sloppy_sister_grimm.sql
```

Run `npm run dev` for development or `npm start` for a local test of the compiled Worker. The managed Sites workflow applies the schema migration to hosted D1 during deployment.

## Guest links

The shared invitation remembers each browser by a random 32-byte identifier. Once a guest replies, **Copy my personal link** creates a private link that can recover and edit the same response on another device. The fragment stays on the guest’s device when opening the link. Requests send the identifier to the guest API, and D1 stores only its SHA-256 hash. An accepted guest can select either restaurant. Declining atomically clears that guest’s vote.

## Menu and image sources

The branch photography comes from the official [Cinnamon Kitchen City](https://www.cinnamon-kitchen.com/london-city/) and [Côte St Katharine Docks](https://www.cote.co.uk/restaurant/st-katharine-docks) galleries. The landscape and portrait tablescapes and the draggable bentwood chair are original generated artwork. Guests can accept by pulling the chair towards the table, clicking it, or choosing the RSVP button. Font licences are in `public/fonts`.

The meal data in `app/restaurantMenus.ts` uses per-meal food totals in pence. The UI adds estimated 12.5% discretionary service before rounding the per-person total. Both restaurant menus link to their branch and menu.

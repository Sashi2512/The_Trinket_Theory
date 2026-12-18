<div align="center">

# The Trinket Theory

**Fresh from the stall — handmade finds, picked by you.**

A mobile-first online menu for The Trinket Theory. Browse the catalogue, build a cart, and send your order straight to WhatsApp.

</div>

---

## About

The Trinket Theory is a small handmade-goods stall: ceramic bowls and tumblers, crochet keychains, and other little treasures. This repository holds its digital menu, so customers can look through everything on their phone, see prices and colour options, and place an order without any app or sign-up.

The menu is currently branded for **SRUJAN 2026**.

## What Customers Can Do

- **Browse by category** — filter the menu by Bowls, Tumblers, Straws, and Crochet, or view everything at once.
- **See each item up close** — product photos, descriptions, prices in ₹, and colour/shade variants where available.
- **Grab a combo** — bundled offers (such as the Movie Combo) show how much you save compared with buying separately. A combo offer also pops up when you add an item that belongs to one.
- **Build a cart** — adjust quantities and see a running total.
- **Order their way** — send the order on WhatsApp, copy it to share anywhere, or just show the screen at the counter.
- **Spot what's sold out** — out-of-stock items are clearly marked, with an option to leave a number for a restock reminder.
- **Switch themes** — light and dark mode, following the device setting by default.

## What the Owner Can Do

The menu can be updated from the phone, without touching any code.

1. Tap the shop name **five times quickly** to open the admin gate.
2. Enter the admin password.
3. Edit anything: products, prices, descriptions, categories, combos, shade variants, stock status, the hero image, logo, and the WhatsApp number.
4. Upload photos straight from the device.
5. Tap **Save & Exit**. The changes go live for every visitor.

## How It Works

| Part | Details |
| --- | --- |
| Front end | Plain HTML, CSS, and JavaScript. No framework and no build step. |
| Hosting | [Vercel](https://vercel.com/), with serverless functions in `api/`. |
| Data | The whole catalogue lives in [`data/state.json`](data/state.json). Product images live in `images/`. |
| Publishing | When the owner saves from the admin panel, the serverless functions commit the updated `state.json` and any new images to this repository through the GitHub API. Vercel then redeploys the site automatically. |

## Run It Locally

You only need [Node.js](https://nodejs.org/) 18 or later. There are no dependencies to install.

```bash
git clone https://github.com/Sashi2512/The_Trinket_Theory.git
cd The_Trinket_Theory
npm run local
```

Then open [http://127.0.0.1:3000](http://127.0.0.1:3000). Set the `PORT` environment variable to use a different port.

The local server serves the site and mimics the API, so the admin panel saves edits directly to your local `data/` and `images/` folders instead of GitHub.

## Deploy on Vercel

1. Import this repository into [Vercel](https://vercel.com/new). No framework preset or build command is needed.
2. Add these environment variables so the admin panel can publish changes:

| Variable | Required | Description |
| --- | --- | --- |
| `GITHUB_TOKEN` | Yes | A GitHub [fine-grained token](https://github.com/settings/personal-access-tokens) with **Contents: Read and write** access to this repository. |
| `GITHUB_OWNER` | No | Repository owner. Defaults to `Sashi2512`. |
| `GITHUB_REPO` | No | Repository name. Defaults to `The_Trinket_Theory`. |
| `GITHUB_BRANCH` | No | Branch to publish to. Defaults to `main`. |

3. Deploy. Without `GITHUB_TOKEN` the menu still works for visitors; only saving from the admin panel is disabled.

## Customising

| I want to change… | Where |
| --- | --- |
| Products, prices, categories, combos | Admin panel, or [`data/state.json`](data/state.json) |
| WhatsApp number for orders | Admin panel, or `shop.whatsapp` in `data/state.json` (country code first, digits only, e.g. `91XXXXXXXXXX`) |
| Colours and theme | [`styles/tokens.css`](styles/tokens.css) |
| Page layout and components | [`styles/views.css`](styles/views.css) |
| Logo and hero image | Admin panel, or `images/brand/` and `images/landing/` |

## Project Structure

```text
The_Trinket_Theory/
├── index.html              # Single-page app shell (home, menu, item, cart)
├── api/                    # Vercel serverless functions
│   ├── state.js            #   Read and save the catalogue
│   ├── upload.js           #   Upload product images
│   ├── img.js              #   Serve images from the repository
│   ├── status.js           #   Check publishing setup
│   └── reminders.js        #   Restock reminders (local mode only)
├── lib/
│   └── github.js           # GitHub API helpers
├── scripts/
│   ├── state.js            # Catalogue state and persistence
│   ├── ui.js               # Menu, cart, combos, and theme logic
│   ├── admin.js            # Owner admin panel
│   └── artwork.js          # Fallback illustrations
├── styles/                 # tokens.css, views.css, admin.css
├── data/
│   ├── state.json          # The live catalogue
│   └── default-state.js    # Built-in fallback catalogue
├── images/                 # brand/, landing/, products/, combos/
├── tools/
│   └── local-server.js     # Local development server
└── vercel.json             # Caching headers
```

## Credits

The Trinket Theory is a stall run by Bhumi. The menu site was built and is maintained by [@Sashi2512](https://github.com/Sashi2512).

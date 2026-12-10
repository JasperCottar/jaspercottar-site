# jaspercottar.com

Static website for jaspercottar.com, hosted on Cloudflare Workers.

- Site files live in `public/` (`public/index.html` is the home page).
- Every push to `main` redeploys the site automatically through Cloudflare.
- `wrangler.jsonc` tells Cloudflare to serve `public/` as static files and use `404.html` for missing pages.

## Piece statuses and the admin console

- `public/pieces.json` lists every piece with its default status (`available`, `digital` or `sold`). It is built from the lists in `public/index.html`: after editing those lists by hand, run `python3 tools/build-pieces.py`.
- `worker/index.js` is a small Worker that only handles `/api/*` (all other files are served directly). `GET /api/pieces` returns the pieces with any changes made in the admin console merged in.
- The admin console is at `/admin/`. It has a single password, stored in `worker/index.js` only as a PBKDF2 hash. To change it, generate a new salt and hash and replace `PASS`.
- Changes from the console are kept in a SQLite-backed Durable Object (`Store`), which Cloudflare creates on deploy, so there is nothing to set up by hand. The home page (Available now, the book, the DHL list, the featured piece) and each art page read `/api/pieces` and update themselves; without it they fall back to the defaults in the HTML.
- The Collection of Works book has three parts: Ready to Collect (available originals), Prints in Waiting (digital works not yet printed) and Private Collections (sold).

# jaspercottar.com

Static website for jaspercottar.com, hosted on Cloudflare Workers.

- Site files live in `public/` (`public/index.html` is the home page).
- Every push to `main` redeploys the site automatically through Cloudflare.
- `wrangler.jsonc` tells Cloudflare to serve `public/` as static files and use `404.html` for missing pages.

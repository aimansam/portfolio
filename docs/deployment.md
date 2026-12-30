# Deployment

One repo builds **three sites**:

| Site | Address | Source | Hosted on |
|---|---|---|---|
| Link hub | `aimansam.my` | `card/` → `dist/card` | Cloudflare (static assets) |
| Portfolio | `portfolio.aimansam.my` | `portfolio-site/` → `dist/portfolio` | GitHub Pages |
| Blog (Pwn Diary) | `pwn.aimansam.my` | `content/blog/` → `dist/blog` | Cloudflare (static assets) |

The three addresses live in `content/site/sites.json`. `npm run build` produces all of them;
the host for each site just publishes its own folder.

## Portfolio: GitHub Pages

Pushing to `main` runs `.github/workflows/deploy.yml`:
`npm ci` → `npm run build` → `npm run check` → publish `dist/portfolio`.
That folder also contains `blog/`, which is only small redirect pages: `portfolio.aimansam.my/blog/...` sends visitors and search
engines to `pwn.aimansam.my/...` (GitHub Pages cannot do real 301s, so these use
`<meta refresh>` plus a canonical link).

## Blog and link hub: Cloudflare Workers static assets (one-time setup)

Cloudflare's "Create an app" flow (Workers & Pages → Create application → Import a repository)
builds a Worker that serves a folder of static files. Each site has a config file in the repo root
that says which folder to serve (`wrangler.blog.jsonc`, `wrangler.card.jsonc`). Create two apps from
this same GitHub repo:

| | Blog | Link hub |
|---|---|---|
| Project name | `pwn-diary` | `aimansam-card` |
| Build command | `npm run build` | `npm run build` |
| Deploy command | `npx wrangler deploy --config wrangler.blog.jsonc` | `npx wrangler deploy --config wrangler.card.jsonc` |
| Preview command | `npx wrangler versions upload --config wrangler.blog.jsonc` | `npx wrangler versions upload --config wrangler.card.jsonc` |
| Variable | `NODE_VERSION` = `22` | `NODE_VERSION` = `22` |
| Production branch | `main` | `main` |
| Custom domain | `pwn.aimansam.my` | `aimansam.my` (and `www.aimansam.my`) |

The project name must match `name` in its config file. Add the custom domain under the app's
Settings → Domains & Routes; because the DNS is on Cloudflare, the record and HTTPS certificate are created for you.
The production branch is under Settings → Builds → Branch control.

- **`www.aimansam.my`**: add it as a second custom domain on the link-hub app, or a Redirect Rule to `https://aimansam.my/`.
- **Old links**: the redirect pages above cover them. For real 301s, add a Redirect Rule on `portfolio.aimansam.my`: when the path starts with `/blog`, redirect to `https://pwn.aimansam.my/` + the rest of the path.
- **Headers and caching**: `dist/blog/_headers` and `dist/card/_headers` (sources: `blog-site/_headers`, `scripts/build-card.js`) are applied automatically, and `404-page` serves each site's own 404.html.

### Deploying from GitHub Actions (recommended)

Cloudflare's own Git integration can stop receiving pushes (it did during the first setup). The
`deploy-subdomains` job in `.github/workflows/deploy.yml` avoids that: on every push to `main`, on the
daily schedule and on manual runs it builds the site and runs `wrangler deploy` for both apps.
Scheduled posts go live through this daily run. To enable it:

1. Cloudflare dashboard → My Profile → API Tokens → Create Token → use the **Edit Cloudflare Workers** template
   (limit it to your account) and copy the token.
2. Copy your Account ID (Workers & Pages → Overview, right-hand side).
3. GitHub repo → Settings → Secrets and variables → Actions → add `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`.
4. In both Cloudflare apps, Settings → Builds → turn on **Disable builds**, so the same site is not built twice.

Until the secrets exist the job is skipped and the apps only update when you rebuild them in the dashboard.

### Invite-only posts

Invite-only posts stay out of this public repo. The deploy job checks out a private repo
(default `aimansam/blogs`, folder `posts`; override with the repository variables
`PREMIUM_BLOG_REPO` and `PREMIUM_BLOG_PATH`) into `premium-blog/`, using the
`PREMIUM_BLOG_TOKEN` secret (a fine-grained PAT with read-only Contents access to that repo).
The build renders them as a Jekyll collection at `https://pwn.aimansam.my/members/<slug>/` and
leaves them out of the home page, archive, categories, tags, search, feed, sitemap and
`content/blog/posts.json` / the portfolio's latest posts.

1. GitHub repo → Settings → Secrets and variables → Actions → add `PREMIUM_BLOG_TOKEN`.
   Use the same format as public posts in the private repo (header optional, images beside
   `index.md`), but do not commit them here.
2. Cloudflare dashboard → Zero Trust → Access → Applications → Add an application → Self-hosted.
   Application domain `pwn.aimansam.my`, path `/members/*`. Add a policy: Action Allow,
   Include → Emails → the invitee emails. Under Settings, make sure the One-time PIN login
   method is enabled (no IdP needed). Save.
3. To invite someone, add their email to the policy; remove it to revoke access. The Zero Trust
   free plan covers up to 50 users.
4. Turn on Access before the first premium post is deployed: before that, files under
   `/members/` are publicly reachable. The blog's `_headers` marks `/members/*` `noindex` and
   `private, no-store`, but Access is what enforces the gate.

Add `preview: true` to a premium post's header to also publish a public teaser at
`https://pwn.aimansam.my/posts/<slug>/` (listed on the blog like a normal post):

- `preview_text` sets the teaser text instead of deriving it from the post. Otherwise teaser text is
  everything before `<!--more-->`; without the marker, the first paragraph is used.
- `preview_image: shot.png` sets the teaser's cover image and is copied under `/posts/<slug>/`.
  Images used in the teaser text are copied there too; every other image stays under `/members/<slug>/`.
- The full text is never written to the public page; the teaser ends with a blurred
  "Members only" block linking to `/members/<slug>/`. Omit `preview` to keep a post hidden.

For a local check, put a test post in `content/blog/premium/` (git-ignored), run
`npm run preview`, and open `http://localhost:4000/members/<slug>/`. The production build only sees
the private source in CI.

### Search Console

Add `pwn.aimansam.my` and `aimansam.my` (or one Domain property for `aimansam.my`) and submit
`https://pwn.aimansam.my/sitemap.xml`. The portfolio's sitemap no longer lists blog posts.

## Headers on the portfolio

GitHub Pages cannot set custom response headers. If the domain is proxied through
Cloudflare, add them there (Rules → Transform Rules → Modify Response Header):

| Header | Value |
|---|---|
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `SAMEORIGIN` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Strict-Transport-Security` | `max-age=31536000` (only once HTTPS is final) |

Optionally add a cache rule for `/assets/*` (for example 7 days). Those files are not
content-hashed, so avoid `immutable`. Files under `/_astro/` are hashed and can be cached for a year.

## Docker / nginx (self-host)

```bash
docker compose up -d
# portfolio  http://localhost:5200
# blog       http://localhost:5201
# link hub   http://localhost:5202
```

The multi-stage `Dockerfile` runs the same build once, then has one nginx target per
site (`portfolio` is the default; `blog` and `card` are built with `--target`). The portfolio uses
`nginx.conf`, which also 301-redirects `/blog/...` to `pwn.aimansam.my`; the other two use
`nginx-static.conf`. All add the 404 page, gzip, the security headers above and a 7-day cache on assets.

## Contact email and visitor analytics

Both are switched on with a single value, and stay inert until then.

### A custom email address (for example hello@aimansam.my)

1. Cloudflare dashboard → `aimansam.my` → Email → Email Routing → enable it and add the address `hello` as a
   custom address that forwards to your inbox. Confirm the verification email Cloudflare sends.
2. Send yourself a test message to the new address.
3. Run `node scripts/set-email.js hello@aimansam.my` (add `--dry-run` first to see which files change),
   then `npm run build`, commit and push. It replaces the address in the menu, footer, home page
   contact block, link hub and search data.
4. Update the email inside `assets/resume/Resume.pdf` by hand, since that is a separate file.

### Cloudflare Web Analytics (free, no cookies, no banner)

1. Cloudflare dashboard → Analytics & Logs → Web Analytics → Add a site. Do it once for each of
   `portfolio.aimansam.my`, `pwn.aimansam.my` and `aimansam.my`, choosing the manual (JavaScript snippet) option.
2. Copy the token from each snippet (the long value after `"token":`).
3. Paste them into `content/site/sites.json` under `analytics.cloudflareWebAnalytics` as `portfolio`, `blog` and `card`.
4. Commit and push. The build adds the beacon to every page of that site (home, project pages, blog posts). Leaving a token empty adds nothing for that site.

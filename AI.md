# AI.md

Working notes for AI agents changing this repo. Read this first. Where it disagrees with the code, the code wins; fix this file in the same commit.

## What this is

One repo builds three static sites for Aiman Sam (handle `zx10r`), a penetration tester. It is a real portfolio with real claims, not a template.

| Site | Address | Source | Output | Host |
|---|---|---|---|---|
| Portfolio | portfolio.aimansam.my | root `*.html`, `content/site`, `content/projects`, `js/main.js` | repo root, in place | GitHub Pages |
| Blog (Pwn Diary) | pwn.aimansam.my | `content/blog/posts`, `js/blog.js`, shell in `scripts/build-blog.js` | `dist/blog` | Cloudflare Workers static assets |
| Link hub | aimansam.my | `card/` | `dist/card` | Cloudflare Workers static assets |

`cms-auth/` is a separate Cloudflare Worker: the GitHub OAuth proxy for Decap CMS at `/admin`. It is deployed by hand (`npm run cms:auth:deploy`), not by CI.

Stack: plain HTML, CSS and ES modules. No framework, bundler, TypeScript or unit tests. Build scripts are CommonJS Node 22; browser modules in `js/` are ESM. The only npm dependencies are `jsdom` and `yaml`.

## Rules

1. **Never run `npm run prerender` in the working copy.** It rewrites the tracked HTML pages in place. Run it in a scratch copy (see [Verify](#verify)).
2. **Never edit or commit generated files:** `dist/`, `blog/`, `projects/`, `sitemap.xml`, `css/site.css`, `content/blog/posts.json`, `content/site/blog-preview.json`. All are git-ignored.
3. **`index.html` is tracked but partly generated.** `npm run build` rewrites its SEO tags from `content/site/seo.json`. Change the JSON, build, and commit both.
4. **Pushing to `main` deploys all three sites.** Do not push work that fails the checks below.
5. **No AI attribution in commits or PRs:** no `Co-Authored-By`, no "Generated with". Use a plain message, such as `Gallery: fix three captions`.
6. **Do not invent facts.** Certificates, rankings, CTF results, CVEs, dates and severities come from the owner. Ask when one is missing.
7. **Assume everything committed is public.** The repo is public, and Pages also serves most of its root, including Markdown and draft posts under `/content/`. `draft: true` hides a post from the blog; it does not keep it secret.
8. **Never commit secrets.** `cms-auth/.dev.vars` holds real ones and is ignored.

## Commands

```bash
npm ci
npm run build      # all three sites; safe in the working copy
npm run check      # after build: JSON validity, asset references, generated routes
npm run preview    # blog only, with drafts, on :4000 (PORT=...), rebuilds on save
npm run new-post -- "Title" --category CTF    # Research | CTF | Labs
node scripts/set-email.js new@address --dry-run    # contact email is repeated in many files
```

Preview the portfolio with `npm run build && python3 -m http.server 8123` from the repo root. Pages must be served over HTTP; `file://` breaks the modules and fetches.

`docker compose up -d --build` serves the portfolio, blog and link hub on 5200, 5201 and 5202. The images copy the files in, so edits need `--build`.

`npm run preview` leaves drafts in `dist/blog` and `posts.json`. Run `npm run build` afterwards.

## How rendering works

The same render code runs twice: in the browser, and at build time under jsdom.

**Portfolio.** `js/main.js` → `loadPageContent()` in `content.js` picks JSON files by URL → `applyPortfolioContent()` in `apply.js` fills elements by `id`, using HTML string builders from `markup.js`. Then the motion and UI code starts. In CI, `scripts/prerender.js` runs the same two functions and saves the HTML. The browser still fetches the JSON and renders again on the live site.

**Blog.** `build-blog.js` writes an HTML shell per route and `posts.json`. `blog-render.js` turns a route into HTML with the renderer in `markdown.js`. Prerendered pages carry `data-prerendered`, so `js/blog.js` skips the fetch and only adds behaviour.

Consequences:

- Code in `apply.js`, `content.js`, `markup.js`, `utils.js`, `blog-render.js` and `markdown.js` must run in Node. Do not touch `window` or `document` when the module loads, and avoid APIs jsdom lacks, such as `matchMedia`, unless they sit inside an event handler.
- JSON overrides the HTML. Text in the `.html` files is a fallback, so edit the JSON, and keep the fallback in step.
- `apply*` functions look elements up by `id` and skip missing ones silently. Renaming an `id` breaks content without an error.
- Escape every content value with `escapeHtml()`. It returns `''` for non-strings in `utils.js`, so convert numbers first.

### `js/modules`

| File | Role |
|---|---|
| `content.js` | URL → which JSON files to load |
| `apply.js`, `markup.js` | Put content in the page; HTML string builders |
| `utils.js` | `escapeHtml`, `resolvePortfolioUrl` (paths from the site root at any depth), active nav |
| `ui.js` | Filters, lightbox, back-to-top, GA4 (off while `analyticsId` is empty) |
| `motion.js` | Scroll reveal, count-up, FLIP, contents-list highlight; shared with the blog |
| `fx.js` | Portfolio effects: decoding text, code rain, custom cursor, page wipe, ticker. Loads GSAP on demand |
| `boot.js` | Terminal intro on the home page |
| `blog-render.js`, `markdown.js` | Blog routes and Markdown |

## Where to change things

| To change | Edit |
|---|---|
| Name, tagline, intro, hero buttons and badges | `content/site/hero.json` (the About sidebar's name and tagline are hard-coded in `about.html`) |
| Home proof strip, featured research, chosen projects, contact block | `content/site/index.json` |
| About text, skills, "Receipts" | `content/site/about.json` |
| Certificates | `content/site/certificates.json`; it overrides the `certificates` block in `about.json` |
| Project cards and filters | `content/site/projects.json` |
| Case studies | `content/projects/<id>.json` |
| Gallery | `content/site/gallery.json` |
| Header and footer links | `navigation.json`, `footer.json` (blog: `BLOG_SHELL` in `scripts/build-blog.js`) |
| Site addresses, Cloudflare analytics tokens | `content/site/sites.json` |
| Link hub | `card/index.html`; list any new asset in `scripts/build-card.js` |
| CMS fields | `admin/config.yml`, whenever a JSON shape changes |

The latest posts on the home page come from the generated `blog-preview.json`. The `blogPreview` block in `index.json` is only a fallback.

### Add a project

1. Create `content/projects/<id>.json`. Copy `oxblood-drill.json` for the full shape: `title`, `category`, `focus`, `facts`, `description`, `headerImage`, `headerImageSize`, `sections` (each with `title`, `content`, optional `figure` and `bullets`), `gallery`, optional `githubUrl`.
2. Put images in `assets/images/projects/<id>/`, as WebP, or SVG for diagrams.
3. Add a card to `projects.items` in `content/site/projects.json` with the same `id` and `href: "./projects/<id>/"`. Its `category` must match a filter `id`.
4. To feature it on the home page, add the `id` to `featuredProjects.ids` in `content/site/index.json`.

The build creates the page from `project-pages/project.html`.

### Add a blog post

Use `npm run new-post`. A post is `content/blog/posts/<slug>/index.md` with its images beside it, referenced by file name. See [docs/blog-posting-guide.md](docs/blog-posting-guide.md) for front matter, callouts and spoilers.

- `title` is required, and always set `date` with an offset (`+08:00`). A future date schedules the post for the first build after it; CI also builds daily at 17:00 UTC.
- Link between posts with `/posts/<slug>/`. `/blog/posts/...` is the old address and returns 404 on the blog.
- `markdown.js` is a small custom renderer, not CommonMark. Raw HTML is escaped. Check unusual syntax in the preview.
- Match the existing posts: a scope note for lab or malware work, defanged IPs and domains, flags inside spoilers.

### Add a portfolio page

Copy the `<head>`, header and footer from an existing page; there is no shared layout file. Then register the page in `getPageContentFile()` in `content.js`, the page list in `scripts/prerender.js`, `scripts/build-sitemap.js`, both `COPY` lists in `Dockerfile`, and `.dockerignore`, which is an allow-list.

## CSS

The portfolio loads 12 stylesheets, and order matters:

`tokens` → `layout/base` → `layout/home` → `layout/about` → `layout/projects` → `layout/responsive` → `layout/certs-gallery` → `layout/about-story` → `typography` → `utilities` → `flat` → `editorial`

- **`editorial.css` is the current look.** It overrides everything before it, so older rules in `layout/*` and `flat.css` often have no effect. Start there and check which rule wins.
- It is also layered inside: later sections override earlier ones. Search the whole file for a selector before adding another block, and edit the last rule that applies.
- Its selectors start with `html body` to win on specificity. Follow that rather than adding `!important`.
- To add or remove a stylesheet, update the `<link>` list in every page, including `project-pages/project.html`, **and** `CSS_FILES` in `scripts/prerender.js`. If the links and `CSS_FILES` do not match exactly, that page silently skips the production bundle.
- The blog loads `typography`, `utilities`, `blog`, `blog-editorial`. `typography.css` and `utilities.css` are shared, so check both sites after changing them. Only the blog has a dark theme (`html[data-theme="dark"]`).
- Portfolio tokens are `--ed-*` in `editorial.css`; motion timings (`--ease-out`, `--dur-*`) are in `utilities.css`.

Current design: warm paper background, Inter, hairline rules, one red accent, squared buttons, no drop shadows. Buttons do not move and the portrait does not animate; the owner removed both effects.

## Motion

- Every effect must be off under `prefers-reduced-motion: reduce`, in both CSS and JS (`prefersReducedMotion()`).
- Content must be visible without JS, and elements already on screen are never hidden by the reveal code.
- Decoded headings contain a hidden readable copy (`.fx-sr`) and a visual copy (`.fx-visual`), so `innerText` returns the text twice.
- Inline `<head>` scripts set `fx-boot`, `fx-arrive` and `skip-loader` before first paint. They pair with `boot.js` and `fx.js`; change them together.

## Verify

Run this before every commit. CI has no visual check.

```bash
npm run build && npm run check
git status --short    # only the files you meant to change

# Production output, in a scratch copy
T=$(mktemp -d) && git ls-files -co --exclude-standard | tar -cT - | tar -xC "$T" \
  && ln -s "$PWD/node_modules" "$T/node_modules" \
  && (cd "$T" && npm run build && npm run check && npm run prerender)
```

For anything visible, open the affected pages in a headless browser (Python Playwright). `scripts/covers` and `scripts/logo` already use it.

- Check about 1280px and 390px wide, with no console errors and no sideways scroll.
- Use `reduced_motion='reduce'` for stable screenshots. Then run once with motion on, waiting about 5 seconds for the home intro.
- For the blog, serve `dist/blog` as its own root and check light and dark.

## Deploy

`.github/workflows/deploy.yml` runs on pushes to `main`, daily, and by hand. Each run does `npm ci` → build → check → prerender, then publishes the portfolio to Pages. A second job deploys the blog and link hub with `wrangler`. Setup and secrets are in [docs/deployment.md](docs/deployment.md).

The Pages step copies the repo root minus an exclude list. A new top-level file or folder is published unless you add it to that list.

## Known issues

Checked 2026-12-30. Delete each line once it is fixed.

- `docs/project-guide.md` is out of date: it describes copying a `project-template.html` that no longer exists. Use the steps above.
- `README.md` and `admin/config.yml` list `content/site/skills.json` and `stats.json`, which do not exist. That data is in `about.json`.
- The "Live Verification" commands in `docs/blog-posting-guide.md` use the old `/blog/` address.

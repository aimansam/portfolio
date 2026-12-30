# AI.md

Working notes for AI agents changing this repo. Read this first. To publish a post, go to [Publish a blog post](#publish-a-blog-post). Where it disagrees with the code, the code wins; fix this file in the same commit.

## What this is

One repo builds three static sites for Aiman Sam (handle `zx10r`), a penetration tester. It is a real portfolio with real claims, not a template.

| Site | Address | Source | Output | Host |
|---|---|---|---|---|
| Portfolio | portfolio.aimansam.my | root `*.html`, `content/site`, `content/projects`, `js/main.js` | repo root, in place | GitHub Pages |
| Blog (Pwn Diary) | pwn.aimansam.my | `content/blog/posts`, `blog-site/` (Jekyll, Chirpy theme) | `dist/blog` | Cloudflare Workers static assets |
| Link hub | aimansam.my | `card/` | `dist/card` | Cloudflare Workers static assets |

Stack: plain HTML, CSS and ES modules for the portfolio and link hub, Jekyll (Ruby) for the blog. No JS framework, bundler or unit tests. Build scripts are CommonJS Node 22; browser modules in `js/` are ESM. The only npm dependencies are `jsdom` and `yaml`.

## Rules

1. **Never run `npm run prerender` in the working copy.** It rewrites the tracked HTML pages in place. Run it in a scratch copy (see [Verify](#verify)).
2. **Never edit or commit generated files:** `dist/`, `blog/`, `projects/`, `sitemap.xml`, `css/site.css`, `content/blog/posts.json`, `content/site/blog-preview.json`. All are git-ignored.
3. **`index.html` is tracked but partly generated.** `npm run build` rewrites its SEO tags from `content/site/seo.json`. Change the JSON, build, and commit both.
4. **Pushing to `main` deploys all three sites.** Do not push work that fails the checks below.
5. **No AI attribution in commits or PRs:** no `Co-Authored-By`, no "Generated with". Use a plain message, such as `Gallery: fix three captions`.
6. **Do not invent facts.** Certificates, rankings, CTF results, CVEs, dates and severities come from the owner. Ask when one is missing.
7. **Assume everything committed is public.** The repo is public, and Pages also serves most of its root, including Markdown and draft posts under `/content/`. `draft: true` hides a post from the blog; it does not keep it secret.
8. **Never commit secrets.** The Cloudflare deploy credentials live in GitHub Actions secrets, not in the repo.
9. **One session per folder.** Start with `git status`. If there are changes you did not make, ask before touching them: another AI session may be working here. Use `git worktree` for parallel work.

## Publish a blog post

The owner gives you a `.md` file and wants it live. Being asked to publish it covers committing and pushing that post to `main`; do not ask again unless a check below says to stop.

**1. Read the whole file first.** Stop and ask before pushing if it contains:

- passwords, API keys, tokens, private keys, session cookies or VPN files (lab credentials that are part of a writeup are fine)
- names, emails, internal hosts or public IPs of a real client, employer or private person
- a vulnerability with no sign that it was fixed, disclosed or cleared for publication
- a solution to a CTF or lab machine that may still be active, since most platforms forbid that

Look at the images too. Pushing makes the text and images public for good, because git history keeps them.

**2. Put it in place.** `git pull --ff-only` first, then:

- no images: `content/blog/posts/<slug>.md`
- with images: `content/blog/posts/<slug>/index.md`, images beside it

`<slug>` is short, lowercase and hyphenated. It is the web address, so never rename a published post. Do not overwrite an existing post unless you were asked to update it.

**3. Add a header if it has none.** The build works without one, but a header gives a better page:

```yaml
---
title: "From the post, not invented"
date: 2026-12-30T14:00:00+08:00    # now, in Malaysia time; a future date schedules it
categories: [Research]             # one of Research | CTF | Labs
tags: [windows, privilege-escalation]    # 2 to 6; reuse existing tags where they fit
summary: "One factual sentence taken from the post."
---
```

`grep -h '^tags:' -r content/blog/posts` lists the tags in use. Keep any header values the owner already wrote.

There is no cover image unless the header sets `cover: shot.png`. Add one only when the owner asks: it is shown large, so anything under about 1000 px wide looks stretched.

**4. Fix the format, not the writing.** The words are the owner's. Do not rewrite, shorten, add claims or change technical details. Mention typos or likely mistakes in your reply instead. Do fix these:

- If the header has a `title`, delete a matching `# Title` line at the top of the text, or it shows twice.
- Obsidian images `![[shot.png]]` become `![what it shows](shot.png)`. Copy the image in. Rename files with spaces, and names that start with `.`, `_`, `#` or `~`, which stop the build.
- Obsidian links `[[Other note]]` become `[text](/posts/<slug>/)` if that post exists, otherwise plain text.
- Give code blocks a language (`bash`, `python`, `c`, `powershell`); leave raw tool output without one.
- Posts are read as GitHub/Obsidian Markdown. Callouts (`> [!WARNING]`) work, `{{ }}` and `{% %}` print as written, and HTML other than `<details>`, `<summary>`, `<kbd>`, `<mark>`, `<sub>`, `<sup>` and `<br>` shows as text.
- Defang live malicious IPs and domains (`1[.]2[.]3[.]4`, `http://evil[.]com`; the blog leaves these as plain text, not links) and put flags inside `<details><summary>Flag</summary>` ... `</details>`, with an empty line after the first tag and before the last. Tell the owner if you did either.

**5. Check it.**

```bash
npm run build && npm run check
ls dist/blog/posts/<slug>/index.html    # missing means it is a draft or dated in the future
```

Then look at the page: `npm run preview`, open `http://localhost:4000/posts/<slug>/`, and confirm that the images, code blocks and tables look right. Stop the preview afterwards.

**6. Publish only that post.**

```bash
git add content/blog/posts/<slug>*    # check with git status that nothing else is staged
git commit -m "Publish: <title>"
git push origin main
```

**7. Confirm it is live** in a minute or two: `gh run list -L 1` shows the deploy, and `https://pwn.aimansam.my/posts/<slug>/` should return 200. For a few minutes after a deploy, Cloudflare can still return an old page or a 404, even for the stylesheet, so check again before treating it as broken. Reply with the link and list anything you changed in the text.

Other requests:

- **Update:** edit the file, add `updated: <date>` to the header, keep `date` and the file name. Commit as `Update: <title>`.
- **Unpublish:** set `draft: true` or delete the file, then push. Remind the owner that it stays readable in git history.
- **Links between posts:** use `/posts/<slug>/`. `/blog/posts/...` is the old address and returns 404 on the blog.
- The home page's latest posts update by themselves. Change `featuredResearch` in `content/site/index.json` only when asked.

Keep this simple for the owner: they want to throw in a `.md` and get a post, so do not add required fields or steps to the build. The owner's own guide is [docs/blog-posting-guide.md](docs/blog-posting-guide.md).

## Commands

```bash
npm ci
npm run build      # all three sites; safe in the working copy
npm run check      # after build: JSON validity, asset references, generated routes
npm run preview    # blog only, with drafts, on :4000 (PORT=...; also uses the next port up), reloads on save
npm run new-post -- "Title" --category CTF    # Research | CTF | Labs
node scripts/set-email.js new@address --dry-run    # contact email is repeated in many files
```

Preview the portfolio with `npm run build && python3 -m http.server 8123` from the repo root. Pages must be served over HTTP; `file://` breaks the modules and fetches.

`docker compose up -d --build` serves the portfolio, blog and link hub on 5200, 5201 and 5202. The images copy the files in, so edits need `--build`.

The blog needs Ruby 3.2+ with Bundler. If they are missing, `scripts/lib/jekyll.js` runs Jekyll in the `ruby:3.4` Docker image instead. The first build installs the gems from `blog-site/Gemfile.lock` into `node_modules/.cache`, so `npm ci` means installing them again. The Ruby version is set in three places that must match: `scripts/lib/jekyll.js`, `Dockerfile` and `deploy.yml` (twice).

## How rendering works

The portfolio's render code runs twice: in the browser, and at build time under jsdom. The blog is static HTML from Jekyll.

**Portfolio.** `js/main.js` → `loadPageContent()` in `content.js` picks JSON files by URL → `applyPortfolioContent()` in `apply.js` fills elements by `id`, using HTML string builders from `markup.js`. Then the motion and UI code starts. In CI, `scripts/prerender.js` runs the same two functions and saves the HTML. The browser still fetches the JSON and renders again on the live site.

**Blog.** `scripts/lib/posts.js` reads `content/blog/posts`, fills in missing titles, dates and summaries, checks images, and writes them with a copy of `blog-site/` to `dist/blog-src`. `scripts/build-blog.js` runs Jekyll on that folder, and writes `posts.json` (for the home page's latest posts) and the old-address redirect pages in `blog/`.

Consequences:

- Code in `apply.js`, `content.js`, `markup.js` and `utils.js` must run in Node. Do not touch `window` or `document` when the module loads, and avoid APIs jsdom lacks, such as `matchMedia`, unless they sit inside an event handler.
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
| `motion.js` | Scroll reveal, count-up, FLIP |
| `fx.js` | Portfolio effects: decoding text, code rain, custom cursor, page wipe, ticker. Loads GSAP on demand |
| `boot.js` | Terminal intro on the home page |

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
| Header and footer links | `navigation.json`, `footer.json` (blog: `blog-site/_tabs/` and `_data/contact.yml`) |
| Site addresses, Cloudflare analytics tokens | `content/site/sites.json` |
| Link hub | `card/index.html`; list any new asset in `scripts/build-card.js` |

The latest posts on the home page come from the generated `blog-preview.json`. The `blogPreview` block in `index.json` is only a fallback.

### Add a project

1. Create `content/projects/<id>.json`. Copy `oxblood-drill.json` for the full shape: `title`, `category`, `focus`, `facts`, `description`, `headerImage`, `headerImageSize`, `sections` (each with `title`, `content`, optional `figure` and `bullets`), `gallery`, optional `githubUrl`.
2. Put images in `assets/images/projects/<id>/`, as WebP, or SVG for diagrams.
3. Add a card to `projects.items` in `content/site/projects.json` with the same `id` and `href: "./projects/<id>/"`. Its `category` must match a filter `id`.
4. To feature it on the home page, add the `id` to `featuredProjects.ids` in `content/site/index.json`.

The build creates the page from `project-pages/project.html`. Every field is explained in [docs/project-guide.md](docs/project-guide.md).

### Change the blog's design

The owner chose a ready-made theme over custom code. Prefer an option in `blog-site/_config.yml`. If the theme has none, override a single file by copying it from the theme gem to the same path under `blog-site/`. The theme itself is a gem (MIT), so there is no copy to edit; the version is fixed in `Gemfile.lock`, and `blog-site/Gemfile` says how to update it.

Three things there are deliberate:

- `_plugins/markdown.rb` replaces kramdown, which turns `a | b` into a table, restarts numbered lists after a code block and lets `<script>` in a post run. It must keep producing the exact markup that the theme's `_includes/refactor-content.html` searches for. After a theme update, check code blocks, task lists and callouts.
- `_data/locales/en.yml` removes the CC BY 4.0 licence that Chirpy prints under every post. The owner did not choose that licence.
- `_redirects` keeps the addresses from the earlier Hugo version of the blog working.

### Add a portfolio page

Copy the `<head>`, header and footer from an existing page; there is no shared layout file. Then register the page in `getPageContentFile()` in `content.js`, the page list in `scripts/prerender.js`, `scripts/build-sitemap.js`, both `COPY` lists in `Dockerfile`, and `.dockerignore`, which is an allow-list.

## CSS

The portfolio loads 12 stylesheets, and order matters:

`tokens` → `layout/base` → `layout/home` → `layout/about` → `layout/projects` → `layout/responsive` → `layout/certs-gallery` → `layout/about-story` → `typography` → `utilities` → `flat` → `editorial`

- **`editorial.css` is the current look.** It overrides everything before it, so older rules in `layout/*` and `flat.css` often have no effect. Start there and check which rule wins.
- It is also layered inside: later sections override earlier ones. Search the whole file for a selector before adding another block, and edit the last rule that applies.
- Its selectors start with `html body` to win on specificity. Follow that rather than adding `!important`.
- To add or remove a stylesheet, update the `<link>` list in every page, including `project-pages/project.html`, **and** `CSS_FILES` in `scripts/prerender.js`. If the links and `CSS_FILES` do not match exactly, that page silently skips the production bundle.
- These stylesheets are for the portfolio only. The blog's come from its theme.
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
- For the blog, serve `dist/blog` as its own root and check light and dark. The theme loads its fonts from Google, and Bootstrap, icons, search and image zoom from jsDelivr, so it looks broken without internet access.

## Deploy

`.github/workflows/deploy.yml` runs on pushes to `main`, daily, and by hand. Each run does `npm ci` → build → check → prerender, then publishes the portfolio to Pages. Checkout uses full history, because undated posts take their date from git. A second job deploys the blog and link hub with `wrangler`. Setup and secrets are in [docs/deployment.md](docs/deployment.md).

The Pages step copies the repo root minus an exclude list. A new top-level file or folder is published unless you add it to that list.

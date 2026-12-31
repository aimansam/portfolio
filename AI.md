# AI.md

Working notes for AI agents changing this repo. Read this first. To publish a post, go to [Publish a blog post](#publish-a-blog-post). Where it disagrees with the code, the code wins; fix this file in the same commit.

## What this is

One repo builds three static sites for Aiman Sam (handle `zx10r`), a penetration tester. It is a real portfolio with real claims, not a template.

| Site | Address | Source | Output | Host |
|---|---|---|---|---|
| Portfolio | portfolio.aimansam.my | `portfolio-site/` (Astro), `content/site`, `content/projects`, `assets/` | `dist/portfolio` | GitHub Pages |
| Blog (Pwn Diary) | pwn.aimansam.my | `content/blog/posts` (public), private `aimansam/blogs` (invite-only), `blog-site/` (Jekyll, Chirpy theme) | `dist/blog` | Cloudflare Workers static assets |
| Link hub | aimansam.my | `card/` | `dist/card` | Cloudflare Workers static assets |

Stack: Astro with React components, Tailwind CSS 4 and shadcn/ui for the portfolio, plain HTML for the link hub, Jekyll (Ruby) for the blog. There are no unit tests. The scripts in `scripts/` are CommonJS on Node 22. `portfolio-site` is an npm workspace, so run `npm ci` in the repo root only.

## Rules

1. **Never edit or commit generated files:** `dist/`, `portfolio-site/public/blog/`, `content/blog/posts.json`, `content/site/blog-preview.json`. All are git-ignored.
2. **Text lives in `content/`, design in `portfolio-site/`.** Change the JSON to change what the site says. A few things are fixed in the pages and components: page introductions, page descriptions, and the big photo with its caption (`home.tsx`, `about.tsx`).
3. **Keep the web addresses.** `about.html`, `projects.html`, `gallery.html`, `projects/<id>/` and `/assets/...` are linked from other sites and search engines.
4. **Pushing to `main` deploys all three sites.** Do not push work that fails the checks below.
5. **No AI attribution in commits or PRs:** no `Co-Authored-By`, no "Generated with". Use a plain message, such as `Gallery: fix three captions`.
6. **Do not invent facts.** Certificates, rankings, CTF results, CVEs, dates and severities come from the owner. Ask when one is missing.
7. **Assume everything committed is public.** The repo is public, including draft posts. `draft: true` hides a post from the blog; it does not keep it secret. Invite-only posts live in the private `aimansam/blogs` repo (see [Invite-only (premium) posts](#invite-only-premium-posts)).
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
- The home page's "Latest find" block (newest Research post) and latest posts update by themselves. The owner wants the block to follow the newest post, so do not pin one by hand. It shows a picture when the post has a `cover`, or `preview_image` for an invite-only post.
- **Invite-only posts:** not in this repo; see [Invite-only (premium) posts](#invite-only-premium-posts).

Keep this simple for the owner: they want to throw in a `.md` and get a post, so do not add required fields or steps to the build. The owner's own guide is [docs/blog-posting-guide.md](docs/blog-posting-guide.md).

## Invite-only (premium) posts

Premium posts stay out of this public repo. They live in the private repo `aimansam/blogs` under `posts/` (same layouts, header and image rules as public posts). Both build jobs check it out to `premium-blog/` with the `PREMIUM_BLOG_TOKEN` secret and sets `PREMIUM_POSTS_DIR=premium-blog/posts`. Override the repo or folder with the Actions repository variables `PREMIUM_BLOG_REPO` / `PREMIUM_BLOG_PATH`. Never put premium text or images in `content/blog/posts` or anywhere else in this repo: git history is public and kept.

- **Build output:** `scripts/lib/posts.js` writes them to `_premium/` (Jekyll collection `premium`), rendered at `/members/<slug>/` with `sitemap: false` and copied under `members/<slug>/`. Without a public preview (below) they never appear in `posts.json`, the portfolio, or the blog's home page, archive, categories, tags, search, feed or sitemap.
- **Access:** `/members/*` on `pwn.aimansam.my` is protected by a Cloudflare Zero Trust self-hosted app (destination type Public DNS, path `/members/*`) with an Allow policy on invitee emails and One-time PIN login. Add an email to invite; remove it to revoke. `blog-site/_headers` adds `X-Robots-Tag: noindex` and `Cache-Control: private, no-store` for `/members/*`; Access is what actually enforces the gate. Access must be configured before any premium post is deployed.
- **Public preview:** `preview: true` in a premium post's header also publishes a teaser at `/posts/<slug>/` as a normal post (home, archive, search, feed, sitemap, and the portfolio's latest posts), linking to the gated page. Its body is the text before `<!--more-->` or the first non-heading paragraph; its description is the post `summary`. `preview_image` sets the cover and is copied to `/posts/<slug>/`, along with any images in the teaser text; every other image stays under `/members/<slug>/`. `blog-site/_layouts/premium-teaser.html` appends the blurred "Members only" block. Because the first paragraph and `summary` become public, keep research-specific details out of them. Without `preview`, the post is completely hidden. See [docs/deployment.md](docs/deployment.md#invite-only-posts).
- **Local check:** copy or clone the private `posts/` into the git-ignored `content/blog/premium/` (or set `PREMIUM_POSTS_DIR=/absolute/path`), run `npm run build && npm run check` and `npm run preview`; check the gated page and, when preview is enabled, the public teaser. Confirm with grep that private text/images do not appear in public HTML, feed, search or sitemap. Delete the local copy before finishing; never commit it.
- **Publish/update:** edit and push the private repo, then trigger the deploy manually with `gh workflow run deploy.yml --repo aimansam/portfolio` (or push to `main` / wait for the daily run). Keep `date` and the file name on updates.
- **If premium content was ever committed here:** deleting it or rewriting history locally is not enough. Rewriting `main` and force-pushing makes it unreachable, but GitHub keeps old commits accessible by SHA until purged; ask GitHub Support to remove unreachable cached objects, and request removal from search engines/archives if indexed.

Setup details are in [docs/deployment.md](docs/deployment.md#invite-only-posts).

## Commands

```bash
npm ci
npm run build          # all three sites, into dist/
npm run check          # after build: JSON, missing images and pages, broken local links
npm run check:types    # after changing code in portfolio-site
npm run dev            # portfolio on :4321, reloads on save; run `npm run build` once first
npm run preview        # blog only, with drafts, on :4000 (PORT=...; also uses the next port up), reloads on save
npm run new-post -- "Title" --category CTF    # Research | CTF | Labs
node scripts/set-email.js new@address --dry-run    # contact email is repeated in many files
```

To see the built portfolio, run `npm run build && python3 -m http.server 8123 -d dist/portfolio`. If the port is taken, use another one, or you will be testing whatever already runs there. Stop the server when you are done.

`docker compose up -d --build` serves the portfolio, blog and link hub on 5200, 5201 and 5202. The images copy the files in, so edits need `--build`.

The blog needs Ruby 3.2+ with Bundler. If they are missing, `scripts/lib/jekyll.js` runs Jekyll in the `ruby:3.4` Docker image instead. The first build installs the gems from `blog-site/Gemfile.lock` into `node_modules/.cache`, so `npm ci` means installing them again. `astro` is pinned to 7.4.1, the last version that runs on Node 22.22. Newer ones need Node 22.23.4 or later on the owner's machine, in CI and in Docker.

The Ruby version is set in three places that must match: `scripts/lib/jekyll.js`, `Dockerfile` and `deploy.yml` (twice).

## How rendering works

**Portfolio.** Astro renders every page to plain HTML at build time. The React components (`.tsx`) are only templates: they never run in the browser, so `useState`, `useEffect` and `onClick` do nothing. Behaviour goes in the small scripts in `src/scripts/`. Astro builds the pages in `portfolio-site/src/pages`, which read the JSON through `src/lib/content.ts`.

**Blog.** `scripts/lib/posts.js` reads `content/blog/posts`, fills in missing titles, dates and summaries, checks images, and writes them with a copy of `blog-site/` to `dist/blog-src`. `scripts/build-blog.js` runs Jekyll on that folder, and writes `posts.json` (for the home page's latest posts) and the old-address redirect pages in `portfolio-site/public/blog/`. Premium posts from `PREMIUM_POSTS_DIR`/`content/blog/premium` are written alongside as `_premium/` (collection `premium`, see `blog-site/_config.yml`) plus, when preview is enabled, a teaser `_posts/` entry and public assets; `posts.json` lists every post with a public page: public posts and those teasers, never a premium post without one.

The order in `npm run build` matters: the blog comes first because the portfolio shows its latest posts and copies the redirect pages, and the sitemap comes after the portfolio because Astro empties `dist/portfolio`.

### `portfolio-site`

| Path | Role |
|---|---|
| `src/pages/` | One file per page; `projects/[id]/` makes one page per file in `content/projects` |
| `src/layouts/Base.astro` | `<head>`: title, share tags, structured data, saved theme, analytics |
| `src/layouts/Page.astro` | Base plus header, menu and footer |
| `src/components/home.tsx`, `about.tsx`, `case-study.tsx` | Page contents |
| `src/components/parts.tsx` | Shared pieces: headings, project card, project numbers (`Proof`), filters, header, footer |
| `src/components/Lightbox.astro` | Full-screen viewer for links marked `data-lightbox` |
| `src/components/ui/` | shadcn/ui button and badge |
| `src/lib/` | Content imports, link helpers, case study order |
| `src/scripts/` | `site.ts` (scroll reveal, menu, theme, filters), `lightbox.ts`, `intro.js` (terminal intro on the home page) |
| `src/styles/` | `global.css` (theme colours, motion), `intro.css` |
| `public/` | Copied as is: `CNAME`, `robots.txt`, and `assets`, a symlink to the repo's `assets/` |

## Where to change things

| To change | Edit |
|---|---|
| Name, tagline, intro, hero buttons, badges, social links (menu and footer) | `content/site/hero.json` |
| "Open to graduate roles." | `availability` in `hero.json` (top of the home page) **and** `copy` in `footer.json` |
| Home proof strip, chosen projects, contact block, labels of the "Latest find" block | `content/site/index.json` |
| About text, skills, "Receipts" | `content/site/about.json` |
| Certificates | `content/site/certificates.json` |
| Project cards, their numbers (`proof`) and filters | `content/site/projects.json` |
| Case studies | `content/projects/<id>.json` |
| Gallery | `content/site/gallery.json` |
| Titles and descriptions for search and sharing | `content/site/seo.json` (home), the page file in `portfolio-site/src/pages` (other pages) |
| Colours | `:root` and `.dark` in `portfolio-site/src/styles/global.css` |
| Menu and footer page links | `content/site/navigation.json` (blog: `blog-site/_tabs/` and `_data/contact.yml`) |
| Site addresses, Cloudflare analytics tokens | `content/site/sites.json` |
| Link hub | `card/index.html`; list any new asset in `scripts/build-card.js` |

The "Latest find" block and the latest posts on the home page come from the generated `blog-preview.json`. From the `blogPreview` block in `index.json`, only the link address is used.

Some fields are left over from the old design and show nowhere, so editing them changes nothing: `stats.items` and `contact.actions` in `index.json`, `story` and `certificates` in `about.json`, `links` in `footer.json`, `cta` in `navigation.json` (`set-email.js` still reads it), and the images in `certificates.json`.

### Projects

The site has six projects, each from one of the owner's GitHub repos: Captain (`captain`), OxBlood (`oxblood-drill`), huss, ciss, 404 Tunes (`404tunes`) and Bad USB (`bad-usb-lab`). Every case study is listed on the projects page; there are no hidden ones. The cards follow the order of `projects.items`, so keep cards with pictures next to each other: Captain and OxBlood, then huss and ciss (no pictures), then 404 Tunes and Bad USB. The home page shows `featuredProjects.ids`: Captain, OxBlood, huss and ciss (two rows).

Projects need not be security work. 404 Tunes, a Flutter music player, has its own Apps filter; give a new kind of project its own filter rather than forcing it into a security one.

The owner wants each project to show numbers as proof: `proof` on its card in `projects.json`, a list of `{ value, label }` shown large on the card and at the top of the case study. Show only the numbers the owner asked for (a release count was added to 404 Tunes and removed), and only real ones from the owner or a public counter, rounded down, never estimated. Counters do not update by themselves; refresh them when the owner asks:

- Captain, "7.5K+ image downloads": the "Total downloads" on its container package page (7.59K on 2026-12-31). `curl -sL https://github.com/aimansam/captain/pkgs/container/captain | grep -A3 'Total downloads'`
- 404 Tunes, "160+ app downloads": the release asset downloads without `update.json` and `update.json.sig`, which the app's updater fetches (166 on 2026-12-31). `gh api repos/aimansam/404tunes/releases --paginate --jq '[.[].assets[]|select(.name|startswith("update.json")|not)|.download_count]|add'` (with `--paginate` this prints one sum per page; add them up)
- huss, "1 stored XSS found", and ciss, "150+ binaries analysed" and "6 confirmed exploitable chains": the owner's figures (ciss's from its README). Never name the targets or vendors.
- OxBlood and Bad USB: none until the owner gives real figures.

Write a case study from the project's own README and docs, at the level of what the tool does. Leave out target, client and vendor names, bug bounty programmes and the details of findings (how a chain works, what it reached). A count of findings or of systems tested goes in `proof` only when the owner asks for it. If the repo has changed, update the case study to match (OxBlood's architecture was rewritten this way).

### Add a project

1. Create `content/projects/<id>.json`. Copy `oxblood-drill.json` for the full shape: `title`, `category`, `focus`, `facts`, `description`, `sections` (each with `title`, `content`, optional `figure` and `bullets`), and optional `headerImage` with `headerImageSize`, `gallery`, `githubUrl` ("View source on GitHub") and `websiteUrl` ("Visit website").
2. Put images in `assets/images/projects/<id>/`, as WebP: screenshots, photos or diagrams from the project's repo or site, and look at each one first (demo data only). With none, leave out the card's `image` and the case study's `headerImage`; the card and page then show no picture.
3. Add a card to `projects.items` in `content/site/projects.json` with the same `id` and `href: "./projects/<id>/"`. Its `category` must match a filter `id`; filters with no cards are hidden. Add `proof` when the owner gives numbers.
4. To feature it on the home page, add the `id` to `featuredProjects.ids` in `content/site/index.json`.
5. Update the intro and description in `portfolio-site/src/pages/projects.astro` and the `content/projects/` list in `README.md`.

The build creates the page and its sitemap entry. Every field is explained in [docs/project-guide.md](docs/project-guide.md).

### Remove a project

Delete `content/projects/<id>.json`, `assets/images/projects/<id>/`, its card in `projects.json`, its id in `featuredProjects.ids` and its line in `README.md`, then fix the intro and description in `projects.astro`. Check that nothing else uses its images: the projects page's share image is set in `projects.astro` (now Captain's screenshot). Its `projects/<id>/` address then returns 404; the owner has accepted that for every project removed so far.

### Change the blog's design

The owner chose a ready-made theme over custom code. Prefer an option in `blog-site/_config.yml`. If the theme has none, override a single file by copying it from the theme gem to the same path under `blog-site/`. The theme itself is a gem (MIT), so there is no copy to edit; the version is fixed in `Gemfile.lock`, and `blog-site/Gemfile` says how to update it.

Three things there are deliberate:

- `_plugins/markdown.rb` replaces kramdown, which turns `a | b` into a table, restarts numbered lists after a code block and lets `<script>` in a post run. It must keep producing the exact markup that the theme's `_includes/refactor-content.html` searches for. After a theme update, check code blocks, task lists and callouts.
- `_data/locales/en.yml` removes the CC BY 4.0 licence that Chirpy prints under every post. The owner did not choose that licence.
- `_redirects` keeps the addresses from the earlier Hugo version of the blog working.

### Add a portfolio page

1. Add `portfolio-site/src/pages/<name>.astro`. Copy `gallery.astro`, and set `path`, `title` and `description`.
2. Add it to `scripts/build-sitemap.js`, and to the page list in `scripts/check-site.js`.
3. To show it in the menu and footer, add it to `content/site/navigation.json`.

## Design

The owner chose this look: very large text in Bricolage Grotesque, white or near-black background, one bold red. It is based on [shadcn-portfolio](https://github.com/techwithanirudh/shadcn-portfolio) (MIT, see `portfolio-site/LICENSE-shadcn-portfolio`).

The owner also decided these, so do not change them unless asked:

- The page links stay behind the "Menu" button on every screen size. Links in the top bar on desktop were tried and undone.
- Both profile badges, TryHackMe and Hack The Box, stay on the home page.
- Projects use only real images from their own repository or website, never generated title cards, covers or diagrams (the generator scripts were deleted). A project without one shows no picture. Project cards are two per row on every page.

When changing the design:

- Style with Tailwind classes and the theme colours (`bg-primary`, `text-brand`, `text-muted-foreground`), not fixed colours.
- `--primary` (`#e10600`) fills areas and buttons. `--brand` colours text and is lighter in dark mode so that it stays readable.
- Check every change in light and dark. The page follows the device until the visitor uses the toggle.
- Reuse `parts.tsx` before writing something new.

## Motion

- Every effect must be off under `prefers-reduced-motion: reduce`, in both CSS and JS.
- Content must be visible without JavaScript, and elements already on screen are never hidden by the reveal code. The `js` and `reveal-ready` classes on `<html>` control this.
- Add `rise` to a block, or use `<Words>` for text, to reveal it on scroll.
- The home intro runs once per visit. An inline script in `index.astro` covers the page before first paint and pairs with `intro.js`; change them together.

## Verify

Run this before every commit. CI has no visual check.

```bash
npm run build && npm run check && npm run check:types
git status --short    # only the files you meant to change
```

For anything visible, open the affected pages in a headless browser (Python Playwright). `scripts/logo` already uses it.

- Check about 1280px and 390px wide, with no console errors and no sideways scroll.
- Use `reduced_motion='reduce'` for stable screenshots. Then run once with motion on, waiting about 5 seconds for the home intro.
- For the portfolio, check light and dark (`color_scheme` in Playwright).
- For the blog, serve `dist/blog` as its own root and check light and dark. The theme loads its fonts from Google, and Bootstrap, icons, search and image zoom from jsDelivr, so it looks broken without internet access.

## Deploy

`.github/workflows/deploy.yml` runs on pushes to `main`, daily, and by hand. Each run does `npm ci` → build → check, then publishes `dist/portfolio` to Pages. Only that folder is published. Checkout uses full history, because undated posts take their date from git. A second job deploys the blog and link hub with `wrangler`; both jobs also check out the private premium posts repo when `PREMIUM_BLOG_TOKEN` is set (`PREMIUM_POSTS_DIR=premium-blog/posts`). Setup and secrets are in [docs/deployment.md](docs/deployment.md).

After the run succeeds, GitHub Pages can serve the old version for another minute, and browsers keep pages for 10 minutes. Check the live page for the actual change before saying it is live. The owner's own Docker containers do not update by themselves.

The `Dockerfile` runs the same build, so a new top-level folder that the build needs must be added there and to `.dockerignore`, which is an allow-list.

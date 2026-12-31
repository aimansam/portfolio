# Project Guide

How to add and maintain the projects on the portfolio.

A project has two parts:

| Part | File | Shows up on |
|---|---|---|
| Card | an entry in `content/site/projects.json` | the Projects page, and the home page if you feature it |
| Case study | `content/projects/<id>.json` | its own page at `/projects/<id>/` |

You only write JSON. `npm run build` creates each case-study page, so there is no HTML to copy. The page and its sitemap entry follow from the JSON file name.

## Quick Path

1. Pick an `id`: lowercase words with hyphens, such as `my-security-lab`. It becomes the web address.
2. Put the images in `assets/images/projects/my-security-lab/`.
3. Create `content/projects/my-security-lab.json` (the case study).
4. Add a card to `content/site/projects.json`.
5. Build, preview, commit and push.

## The Case Study

`content/projects/my-security-lab.json`:

```json
{
  "title": "My Security Lab",
  "category": "Infrastructure / Security",
  "focus": ["Network Segmentation", "Detection"],
  "facts": [
    { "label": "Platform", "value": "Proxmox VE" },
    { "label": "Scope", "value": "Authorized lab only" }
  ],
  "githubUrl": "https://github.com/aimansam/my-security-lab",
  "description": "One or two sentences. Also used as the search and social description.",
  "headerImage": "../assets/images/projects/my-security-lab/cover.webp",
  "headerImageSize": [1200, 742],
  "sections": [
    {
      "title": "What I Built",
      "content": ["First paragraph.", "Second paragraph."]
    },
    {
      "title": "Architecture",
      "content": ["How the parts fit together."],
      "figure": {
        "image": "../assets/images/projects/my-security-lab/architecture.svg",
        "alt": "What the diagram shows, for people who cannot see it.",
        "caption": "A short caption.",
        "width": 1000,
        "height": 520
      },
      "bullets": ["A key detail.", "Another one."]
    }
  ],
  "gallery": []
}
```

- `category`: free text above the title. It is not the filter category on the card.
- `focus`: short tags under the description.
- `facts`: label and value pairs in the sidebar.
- `githubUrl`: optional. Adds a "View source on GitHub" button.
- `websiteUrl`: optional. Adds a "Visit website" button, for a project with its own site or demo.
- `headerImage` and `headerImageSize`: optional. The picture at the top and its real width and height, so the page does not jump while it loads. Leave both out when the project has no real image.
- `sections`: `figure` and `bullets` are optional. Text is plain text; Markdown and HTML are not rendered.
- `gallery`: optional extra images, each `{ "image": "...", "caption": "...", "width": "half" }`. Leave out `width` for full width. The section is hidden when there are no images besides the header.

`content/projects/oxblood-drill.json` is a complete example.

## The Card

Add an object to `projects.items` in `content/site/projects.json`. Cards appear in the order they are listed.

```json
{
  "id": "my-security-lab",
  "category": "infrastructure",
  "image": "./assets/images/projects/my-security-lab/cover.webp",
  "tags": ["Infrastructure", "Security"],
  "title": "My Security Lab",
  "summary": "One short line for the card.",
  "tools": ["Proxmox", "Docker"],
  "githubUrl": "https://github.com/aimansam/my-security-lab",
  "href": "./projects/my-security-lab/"
}
```

- `id`: the same as the case-study file name.
- `proof`: optional numbers, each `{ "value": "7.5K+", "label": "image downloads" }`, shown large on the card and at the top of the case study. Only real numbers from the owner or a public counter.
- `category`: must match the `id` of a filter (see below), or the card only shows under "All". A filter with no cards is not shown.
- `summary`: required. It is the text on the card.
- `tags`: required, even if it is an empty list. Shown above the title on the Projects page.
- `tools`: required, even if it is an empty list. Shown as labels at the bottom of the card.
- `imageBackground`: optional colour, such as `"#080c12"`. Use it for a logo or any image that must not be cropped; the colour fills the space around it.
- `href`: the case-study page, or a full `https://` address to send visitors to another site.

Asset paths start with `./assets/` here and `../assets/` in the case study.

### Filters

The filter buttons come from `projects.filters` in the same file. Current ids: `infrastructure`, `hardware`, `wireless`, `web`, `defensive`, `research` (plus `all`). To add one:

```json
{ "id": "active-directory", "label": "Active Directory" }
```

### Feature It On The Home Page

Add the `id` to `featuredProjects.ids` in `content/site/index.json`. The home page shows them in that order. The `featured` field on existing cards has no effect.

## Images

- Use only real images: screenshots, photos and diagrams from the project's own repository or website. Do not make title cards or diagrams for a project. A project without a real image has no `image` on its card and no `headerImage`; both then show without a picture.
- Use WebP for photos and screenshots.

## Preview

```sh
npm run build && npm run check
python3 -m http.server 8123 -d dist/portfolio
```

Open `http://localhost:8123/projects.html` and `http://localhost:8123/projects/my-security-lab/`. While you are still writing, `npm run dev` shows changes as you save, on port 4321.

`npm run check` fails if an image is missing or the JSON is not valid.

## Publish

```sh
git add content/projects/my-security-lab.json content/site/projects.json assets/images/projects/my-security-lab
git commit -m "Add My Security Lab project"
git push origin main
```

If you featured it, add `content/site/index.json` too. The site updates a minute or two after the push.

## Suggested Structure

1. **What I built**: what it is and why it exists.
2. **Architecture**: components and how they connect, ideally with a diagram.
3. **How it works**: key build steps or design decisions.
4. **Security value**: what it proves or practices.
5. **Lessons learned**: what you would repeat or change.

## Quality Checklist

- The title, summary and description are specific.
- The card shows under the right filter, and its link opens the case study.
- Images load and have useful alt text or captions.
- The page works at phone width.
- Nothing private is visible in screenshots: addresses, keys, client names.

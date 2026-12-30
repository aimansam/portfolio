# Blog Posting Guide

How to write, preview and publish posts for Pwn Diary (`pwn.aimansam.my`).

## Quick Path

1. Put a Markdown file in `content/blog/posts/`, for example `my-post.md`.
2. Commit and push to `main`.

That's all. The post goes live at `https://pwn.aimansam.my/posts/my-post/` a minute or two later.

```sh
git add content && git commit -m "Publish: My post" && git push origin main
```

The file can be plain text with no header. These are filled in for you:

| | Comes from |
|---|---|
| Title | the first line if it is a `# Heading`, otherwise the file name |
| Date | the day the file was first committed |
| Web address | the file name |
| Summary | the first paragraph |
| Cover image | none, unless you set `cover:` in the header |
| Category | Research |

**Everything you push is public.** The repo is public, so even a draft can be read on GitHub.

## Adding A Header (Optional)

Put this at the very top to set things yourself. Every line is optional.

```yaml
---
title: "My Post Title"
date: 2026-12-30              # a future date schedules the post
categories: [CTF]             # Research | CTF | Labs
tags: [web, privilege-escalation]
summary: "One sentence for the post list and search results."
cover: login.png              # shown large at the top; use an image at least 1000 px wide
updated: 2027-01-05
draft: true                   # not published until you remove this
---
```

Dates without a timezone are Malaysia time. A scheduled post goes live on the first build after its date; the site also rebuilds every day at 01:00 Malaysia time.

`npm run new-post -- "My Post Title" --category CTF` creates a draft with a header for you.

## Images

Use a folder instead of a single file, with the text in `index.md`:

```text
content/blog/posts/my-post/
  index.md
  login.png
```

Refer to an image by its file name: `![Login page](login.png)`. Give it a real description. Readers can click to zoom.

## Preview

```sh
npm run preview        # http://localhost:4000/
```

It shows drafts and scheduled posts too, and reloads when you save.

## Writing

Posts use standard Markdown: headings, lists, tables, links, quotes, footnotes. Start sections with `##`; they become the table of contents.

**Code**: name the language after the backticks (`bash`, `python`, `c`, `powershell`, and so on) for colours. Leave it out for raw tool output.

**Callouts**: `NOTE`, `TIP`, `IMPORTANT`, `WARNING` or `CAUTION`:

```md
> [!WARNING]
> Only run this against systems you are authorised to test.
```

**Hidden text** for flags and solutions:

```md
{{< details summary="Root flag" >}}
HTB{example}
{{< /details >}}
```

**Links to other posts**: `[text](/posts/the-other-post/)`.

Raw HTML is not shown. If a post needs to print `{{<` or `{{%` literally, write `{{</*` ... `*/>}}`, because Hugo reads those as commands even inside code blocks.

## If The Build Fails

The message names the file. The usual causes are an image that is not next to the post, a typo in the header, or two posts with the same name. The live blog stays as it was until the build passes.

## Changing The Blog Itself

The blog uses [Hugo](https://gohugo.io) with the [Stack](https://stack.cai.im) theme.

- Menu, sidebar text, links and widgets: `blog-site/hugo.toml`
- About page: `blog-site/content/about.md`
- Photo: the `avatar.webp` entry in `blog-site/hugo.toml`

Do not edit `blog-site/themes/stack/`; updating the theme would overwrite it.

## Checklist

- The title is clear and the first paragraph works as a summary.
- Images load and have useful descriptions.
- Flags and solutions are hidden; IPs and domains in malware posts are defanged.
- Nothing private is visible in screenshots.

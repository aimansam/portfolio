/**
 * Loads blog posts from content/blog/posts and prepares them, with blog-site/, for Jekyll.
 *
 * Supported layouts (mix freely):
 *   <slug>.md            one Markdown file
 *   <slug>/index.md      the same, with images and other files beside it
 *
 * The header (--- ... ---) is optional. Without one, the title comes from the first "# Heading" or the
 * file name, and the date from when the file was first committed.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const YAML = require('yaml');

const ROOT = path.join(__dirname, '../..');
const POSTS_DIR = path.join(ROOT, 'content/blog/posts');
// Invite-only posts are not in this public repo; CI checks the private source out here.
const PREMIUM_DIR = process.env.PREMIUM_POSTS_DIR
  ? path.resolve(ROOT, process.env.PREMIUM_POSTS_DIR)
  : path.join(ROOT, 'content/blog/premium');
const SITE_DIR = path.join(ROOT, 'blog-site');
// What Jekyll reads: blog-site/ plus the prepared posts.
const JEKYLL_DIR = path.join(ROOT, 'dist/blog-src');
// Files the blog shares with the portfolio.
const SHARED = { 'assets/img/avatar.webp': 'assets/images/me/aimansamwinner-720.webp' };

const slugify = (value) => String(value || '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '');

const isRemote = (url) => /^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(url);

// The Markdown without its fenced code blocks. A block ends at a fence at least as long as the one that opened it.
const withoutCode = (markdown) => {
  let open = '';
  return markdown.split('\n').filter((line) => {
    const fence = /^[\s>]*(?:(?:[-*+]|\d+[.)])\s+)?(`{3,}|~{3,})(.*)$/.exec(line);
    if (open) {
      if (fence && fence[1].startsWith(open) && !fence[2].trim()) open = '';
      return false;
    }
    if (fence && !fence[2].includes('`')) [, open] = fence;
    return !open;
  }).join('\n');
};

// The Hugo version of the blog hid text with a shortcode.
const hiddenText = (markdown) => markdown
  .replace(/^\{\{< details summary="([^"\n]*)" >\}\}$/gm, '<details><summary>$1</summary>\n')
  .replace(/^\{\{< \/details >\}\}$/gm, '\n</details>');

const images = (markdown) => [...withoutCode(markdown).replace(/`[^`\n]*`/g, '').matchAll(/!\[([^\]]*)\]\(<?([^)\s>]+)/g)]
  .map((match) => ({ alt: match[1], image: match[2] }));

// First real paragraph as plain text, trimmed to a sentence-ish length.
const deriveSummary = (markdown) => {
  const paragraph = [];
  for (const raw of withoutCode(markdown).split('\n')) {
    const line = raw.trim();
    if (!line || /^(#|>|!\[|[-*]\s|\d+\.\s|\||\{\{)/.test(line)) {
      if (paragraph.length) break;
      continue;
    }
    paragraph.push(line);
  }
  const text = paragraph.join(' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[`*_~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= 170) return text;
  const cut = text.slice(0, 170);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[.,;:\s]+$/, '')}…`;
};

// Public preview for a members post: everything before <!--more-->, or the first paragraph.
const teaserBody = (markdown) => {
  const marker = /(?:^|\n)[ \t]*<!--\s*more\s*-->[ \t]*(?:\n|$)/i.exec(markdown);
  if (marker) {
    const before = markdown.slice(0, marker.index).trim();
    if (before) return before;
  }
  return markdown.trim().split(/\n{2,}/).map((block) => block.trim())
    .find((block) => block && !/^#{1,6}\s/.test(block) && !/^<!--/.test(block)) || '';
};

// The same moment written in Malaysia time, so the post shows the right calendar day.
const malaysiaTime = (value) => new Date(new Date(value).getTime() + 8 * 3600 * 1000).toISOString().replace(/\.\d+Z$/, '+08:00');

// When the file was first committed, or its modified time if it has not been committed yet.
const firstSeen = (file) => {
  try {
    const dates = execFileSync('git', ['log', '--follow', '--format=%aI', '--', file], { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim().split('\n');
    if (dates[dates.length - 1]) return malaysiaTime(dates[dates.length - 1]);
  } catch { /* not a git checkout (the Docker build) */ }
  return malaysiaTime(fs.statSync(file).mtime);
};

// Dates without a timezone are Malaysia time.
const toIso = (value) => {
  const text = value instanceof Date ? value.toISOString() : String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return `${text}T00:00:00+08:00`;
  if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?$/.test(text)) {
    const [day, time] = text.split(/[T ]/);
    return `${day}T${time.length === 5 ? `${time}:00` : time}+08:00`;
  }
  return text;
};

const list = (value) => (Array.isArray(value) ? value : String(value ?? '').split(',')).map((item) => String(item).trim()).filter(Boolean);

function readPost({ file, name, dir }) {
  const rel = path.relative(ROOT, file);
  const source = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const header = /^---\n([\s\S]*?)\n---(?:\n|$)([\s\S]*)$/.exec(source);
  if (!header && source.startsWith('---\n') && /^---\n\s*\w+:/.test(source)) throw new Error(`${rel}: the header is not closed with ---`);
  let data = {};
  if (header) {
    try {
      // The core schema leaves dates as the text that was written.
      data = YAML.parse(header[1]) || {};
    } catch (error) {
      throw new Error(`${rel}: ${error.message}`);
    }
  }
  let body = (header ? header[2] : source).replace(/^\n+/, '');

  if (!data.title) {
    const heading = /^# +(.+?) *#*\n*(?:\n|$)/.exec(body);
    if (heading) {
      data.title = heading[1].replace(/[`*_]/g, '');
      body = body.slice(heading[0].length).replace(/^\n+/, '');
    } else {
      const words = name.replace(/[-_]+/g, ' ').trim();
      data.title = words.charAt(0).toUpperCase() + words.slice(1);
    }
  }

  const slug = slugify(data.slug || name);
  if (!slug) throw new Error(`${rel}: the file name needs at least one letter or number`);
  const date = toIso(data.date || firstSeen(file));
  if (Number.isNaN(new Date(date).getTime())) throw new Error(`${rel}: invalid date "${date}"`);

  // Local images must exist; for a single .md they are looked up in the posts folder.
  const from = dir || path.dirname(file);
  const local = images(body).filter(({ image }) => !isRemote(image)).map(({ image }) => decodeURI(image).replace(/^\.\//, ''));
  const cover = (data.cover && typeof data.cover === 'object' ? data.cover.image : data.cover) || data.image || '';
  const rawPreview = data.preview_image ? String(data.preview_image) : '';
  const previewImage = rawPreview && !isRemote(rawPreview) ? decodeURI(rawPreview).replace(/^\.\//, '') : rawPreview;
  const previewText = data.preview_text ? String(data.preview_text).trim() : '';
  const files = [...new Set([
    ...local,
    ...(cover && !isRemote(cover) ? [cover] : []),
    ...(previewImage && !isRemote(previewImage) ? [previewImage] : [])
  ])];
  files.forEach((image) => {
    if (!path.resolve(from, image).startsWith(from + path.sep)) throw new Error(`${rel}: image "${image}" is outside the post's folder`);
    if (!fs.existsSync(path.join(from, image))) throw new Error(`${rel}: image "${image}" not found next to the post`);
    if (/(^|\/)[._#~]/.test(image)) throw new Error(`${rel}: rename image "${image}"; names cannot start with . _ # or ~`);
  });

  return {
    dir,
    from,
    files,
    body,
    rel,
    post: {
      slug,
      title: String(data.title),
      date,
      ...(data.updated ? { updated: toIso(data.updated) } : {}),
      summary: data.summary || data.description || deriveSummary(body),
      tags: [...new Set(list(data.tags).map(slugify).filter(Boolean))],
      categories: list(data.categories || data.category).length ? list(data.categories || data.category) : ['Research'],
      cover,
      ...(data.preview === true ? { preview: true } : {}),
      ...(previewImage ? { previewImage } : {}),
      ...(previewText ? { previewText } : {}),
      draft: data.draft === true
    }
  };
}

const listFiles = (dir) => (fs.existsSync(dir)
  ? fs.readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(dir, path.join(entry.parentPath, entry.name)))
  : []);

/** The files Jekyll needs for one post: _posts/<date>-<slug>.md, and posts/<slug>/ for what sits beside it. */
function postFiles({ dir, from, files, body, post }) {
  const beside = dir ? listFiles(dir).filter((name) => name !== 'index.md') : files;
  const header = {
    title: post.title,
    date: post.date,
    ...(post.updated ? { last_modified_at: post.updated } : {}),
    description: post.summary,
    tags: post.tags,
    categories: post.categories,
    media_subpath: `/posts/${post.slug}/`,
    ...(post.cover ? { image: post.cover } : {}),
    ...(/^\s*(?:`{3,}|~{3,})\s*mermaid\b/m.test(body) ? { mermaid: true } : {})
  };
  return [
    // JSON is valid YAML, and leaves no value open to interpretation.
    [`_posts/${malaysiaTime(post.date).slice(0, 10)}-${post.slug}.md`, Buffer.from(`---\n${JSON.stringify(header, null, 2)}\n---\n\n${hiddenText(body)}\n`)],
    ...beside.map((name) => [path.join('posts', post.slug, name), fs.readFileSync(path.join(from, name))])
  ];
}

/** Members posts are a Jekyll collection at /members/<slug>/ and stay out of public listings. */
function premiumPostFiles({ dir, from, files, body, post }) {
  const beside = dir ? listFiles(dir).filter((name) => name !== 'index.md') : files;
  const header = {
    title: post.title,
    date: post.date,
    ...(post.updated ? { last_modified_at: post.updated } : {}),
    description: post.summary,
    tags: post.tags,
    categories: post.categories,
    media_subpath: `/members/${post.slug}/`,
    permalink: `/members/${post.slug}/`,
    sitemap: false,
    ...(post.cover ? { image: post.cover } : {}),
    ...(/^\s*(?:`{3,}|~{3,})\s*mermaid\b/m.test(body) ? { mermaid: true } : {})
  };
  const outputs = [
    [`_premium/${post.slug}.md`, Buffer.from(`---\n${JSON.stringify(header, null, 2)}\n---\n\n${hiddenText(body)}\n`)],
    ...beside.map((name) => [path.join('members', post.slug, name), fs.readFileSync(path.join(from, name))])
  ];
  if (post.preview) {
    const teaser = (post.previewText || teaserBody(body)).trim();
    if (!teaser) throw new Error(`${post.rel}: preview is true but the post has no teaser text`);
    const teaserDescription = teaser.replace(/`([^`]+)`/g, '$1').replace(/[*_~]/g, '').replace(/\s+/g, ' ').trim();
    const teaserImages = new Set([
      ...(post.previewImage && !isRemote(post.previewImage) ? [post.previewImage] : []),
      ...images(teaser).filter(({ image }) => !isRemote(image)).map(({ image }) => decodeURI(image).replace(/^\.\//, ''))
    ]);
    const teaserHeader = {
      title: post.title,
      date: post.date,
      ...(post.updated ? { last_modified_at: post.updated } : {}),
      description: teaserDescription || post.summary,
      tags: post.tags,
      categories: post.categories,
      media_subpath: `/posts/${post.slug}/`,
      permalink: `/posts/${post.slug}/`,
      layout: 'premium-teaser',
      ...(post.previewImage ? { image: post.previewImage } : {}),
      ...(/^\s*(?:`{3,}|~{3,})\s*mermaid\b/m.test(teaser) ? { mermaid: true } : {})
    };
    outputs.push(
      [`_posts/${malaysiaTime(post.date).slice(0, 10)}-${post.slug}.md`, Buffer.from(`---\n${JSON.stringify(teaserHeader, null, 2)}\n---\n\n${hiddenText(teaser)}\n`)],
      ...[...teaserImages].map((name) => [path.join('posts', post.slug, name), fs.readFileSync(path.join(from, name))])
    );
  }
  return outputs;
}

// Only touches files that differ: the preview server is watching the folder.
function writeSource(wanted) {
  wanted.forEach((bytes, name) => {
    const file = path.join(JEKYLL_DIR, name);
    if (fs.existsSync(file) && fs.readFileSync(file).equals(bytes)) return;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, bytes);
  });
  listFiles(JEKYLL_DIR).filter((name) => !wanted.has(name) && !name.startsWith('.')).forEach((name) => fs.rmSync(path.join(JEKYLL_DIR, name)));
}

/**
 * @param {{ drafts?: boolean }} options  drafts: also include drafts and scheduled posts (preview)
 * @returns {object[]} posts (without their text), newest first
 */
function preparePosts({ drafts = false, now = new Date() } = {}) {
  const problems = [];
  const seen = new Map();
  const entriesIn = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isFile() && entry.name.endsWith('.md')) return [{ file: full, name: entry.name.replace(/\.md$/, ''), dir: null }];
    if (entry.isDirectory() && fs.existsSync(path.join(full, 'index.md'))) return [{ file: path.join(full, 'index.md'), name: entry.name, dir: full }];
    return [];
  }) : []);

  const load = (dir, premium) => entriesIn(dir).flatMap((entry) => {
    try {
      const item = readPost(entry);
      if (seen.has(item.post.slug)) throw new Error(`Duplicate slug "${item.post.slug}" (${seen.get(item.post.slug)} and ${item.rel})`);
      seen.set(item.post.slug, item.rel);
      if (!(drafts || (!item.post.draft && new Date(item.post.date) <= now))) return [];
      if (premium) item.post.premium = true;
      return [item];
    } catch (error) {
      problems.push(error.message);
      return [];
    }
  });

  const loaded = load(POSTS_DIR, false);
  const premium = load(PREMIUM_DIR, true);
  if (problems.length) throw new Error(`Blog build failed:\n${problems.map((problem) => `  - ${problem}`).join('\n')}`);

  const isSource = (name) => !/^(?:Gemfile|\.bundle|vendor)/.test(name);
  writeSource(new Map([
    ...listFiles(SITE_DIR).filter(isSource).map((name) => [name, fs.readFileSync(path.join(SITE_DIR, name))]),
    ...Object.entries(SHARED).map(([name, file]) => [name, fs.readFileSync(path.join(ROOT, file))]),
    ...loaded.flatMap(postFiles),
    ...premium.flatMap(premiumPostFiles)
  ]));
  return loaded.map(({ post }) => post).sort((a, b) => new Date(b.date) - new Date(a.date));
}

module.exports = { preparePosts, slugify, POSTS_DIR, PREMIUM_DIR, SITE_DIR, JEKYLL_DIR };

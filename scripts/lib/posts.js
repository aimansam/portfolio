/**
 * Loads blog posts from content/blog/posts and prepares them for Hugo.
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
const HUGO_POSTS_DIR = path.join(ROOT, 'dist/blog-src/posts');

const slugify = (value) => String(value || '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '');

const isRemote = (url) => /^(?:[a-z][a-z0-9+.-]*:|\/|#)/i.test(url);

// The Markdown without its fenced code blocks.
const withoutCode = (markdown) => {
  let inFence = false;
  return markdown.split('\n').filter((line) => {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      return false;
    }
    return !inFence;
  }).join('\n');
};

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
  const cover = (data.cover && typeof data.cover === 'object' ? data.cover.image : data.cover) || data.image || local[0] || '';
  const files = [...new Set([...local, ...(cover && !isRemote(cover) ? [cover] : [])])];
  files.forEach((image) => {
    if (!path.resolve(from, image).startsWith(from + path.sep)) throw new Error(`${rel}: image "${image}" is outside the post's folder`);
    if (!fs.existsSync(path.join(from, image))) throw new Error(`${rel}: image "${image}" not found next to the post`);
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
      draft: data.draft === true
    }
  };
}

// Only touches files that differ, and never the posts folder itself: the preview server is watching it.
const writeIfChanged = (file, bytes) => {
  if (fs.existsSync(file) && fs.readFileSync(file).equals(bytes)) return;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, bytes);
};

const listFiles = (dir) => (fs.existsSync(dir)
  ? fs.readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(dir, path.join(entry.parentPath, entry.name)))
  : []);

/** Writes one post for Hugo: dist/blog-src/posts/<slug>/index.md plus the files beside it. */
function writeForHugo({ dir, from, files, body, post }) {
  const target = path.join(HUGO_POSTS_DIR, post.slug);
  const assets = dir ? listFiles(dir).filter((name) => name !== 'index.md') : files;
  assets.forEach((name) => writeIfChanged(path.join(target, name), fs.readFileSync(path.join(from, name))));
  const keep = new Set(['index.md', ...assets.map((name) => path.normalize(name))]);
  listFiles(target).filter((name) => !keep.has(name)).forEach((name) => fs.rmSync(path.join(target, name)));
  const header = {
    title: post.title,
    date: post.date,
    ...(post.updated ? { lastmod: post.updated } : {}),
    description: post.summary,
    tags: post.tags,
    categories: post.categories,
    ...(post.cover ? { image: post.cover } : {}),
    draft: post.draft
  };
  writeIfChanged(path.join(target, 'index.md'), Buffer.from(`---\n${YAML.stringify(header)}---\n\n${body}`));
}

/**
 * @param {{ drafts?: boolean }} options  drafts: also include drafts and scheduled posts (preview)
 * @returns {object[]} posts (without their text), newest first
 */
function preparePosts({ drafts = false, now = new Date() } = {}) {
  const problems = [];
  const seen = new Map();
  const entries = fs.readdirSync(POSTS_DIR, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(POSTS_DIR, entry.name);
    if (entry.isFile() && entry.name.endsWith('.md')) return [{ file: full, name: entry.name.replace(/\.md$/, ''), dir: null }];
    if (entry.isDirectory() && fs.existsSync(path.join(full, 'index.md'))) return [{ file: path.join(full, 'index.md'), name: entry.name, dir: full }];
    return [];
  });

  const loaded = [];
  entries.forEach((entry) => {
    try {
      const item = readPost(entry);
      if (seen.has(item.post.slug)) throw new Error(`Duplicate slug "${item.post.slug}" (${seen.get(item.post.slug)} and ${item.rel})`);
      seen.set(item.post.slug, item.rel);
      if (drafts || (!item.post.draft && new Date(item.post.date) <= now)) loaded.push(item);
    } catch (error) {
      problems.push(error.message);
    }
  });
  if (problems.length) throw new Error(`Blog build failed:\n${problems.map((problem) => `  - ${problem}`).join('\n')}`);

  fs.mkdirSync(HUGO_POSTS_DIR, { recursive: true });
  const slugs = new Set(loaded.map(({ post }) => post.slug));
  fs.readdirSync(HUGO_POSTS_DIR).filter((name) => !slugs.has(name)).forEach((name) => fs.rmSync(path.join(HUGO_POSTS_DIR, name), { recursive: true }));
  loaded.forEach(writeForHugo);
  return loaded.map(({ post }) => post).sort((a, b) => new Date(b.date) - new Date(a.date));
}

module.exports = { preparePosts, slugify, POSTS_DIR };

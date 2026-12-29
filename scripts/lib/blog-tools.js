/**
 * Hugo and Dart Sass for the blog, at fixed versions. On 64-bit Linux they are downloaded once into
 * node_modules/.cache/blog-tools and checked against the SHA-256 below. Elsewhere, install both yourself
 * (`hugo` and `sass` on the PATH).
 * To update: change the version and checksum (each release page lists them), then run `npm run build`.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const CACHE = path.join(__dirname, '../../node_modules/.cache/blog-tools');
const HUGO = '0.173.2';
const SASS = '2.3.0';

// Alpine (the Docker build) uses musl instead of glibc.
const musl = process.platform === 'linux' && !process.report.getReport().header.glibcVersionRuntime;

const TOOLS = [
  {
    name: `hugo-${HUGO}`,
    url: `https://github.com/gohugoio/hugo/releases/download/v${HUGO}/hugo_${HUGO}_linux-amd64.tar.gz`,
    sha256: '39c0e752107a8c38249cc44d5202c702b449a691619f977c4d011bec052c8d02',
    bin: '.'
  },
  {
    name: `sass-${SASS}${musl ? '-musl' : ''}`,
    url: `https://github.com/sass/dart-sass/releases/download/${SASS}/dart-sass-${SASS}-linux-x64${musl ? '-musl' : ''}.tar.gz`,
    sha256: musl
      ? '8d9a4a6bce7af468bd65f9c2198e6e410d531018883aa38d2ba44999d9054afe'
      : '984ea3cd59de90485452afba0676abcce7e7bc218c37257c81271fa7e34cd268',
    bin: 'dart-sass'
  }
];

async function install({ name, url, sha256 }) {
  const dir = path.join(CACHE, name);
  if (fs.existsSync(dir)) return dir;
  console.log(`Downloading ${name}...`);
  const response = await fetch(url, { signal: AbortSignal.timeout(120000) });
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const actual = crypto.createHash('sha256').update(bytes).digest('hex');
  if (actual !== sha256) throw new Error(`${name}: checksum mismatch (expected ${sha256}, got ${actual})`);
  const temp = `${dir}.${process.pid}.tmp`;
  fs.mkdirSync(temp, { recursive: true });
  fs.writeFileSync(path.join(temp, 'download.tar.gz'), bytes);
  execFileSync('tar', ['-xzf', 'download.tar.gz'], { cwd: temp });
  fs.rmSync(path.join(temp, 'download.tar.gz'));
  fs.renameSync(temp, dir);
  return dir;
}

/** Returns an environment whose PATH has both tools. */
async function toolsEnv() {
  if (process.platform !== 'linux' || process.arch !== 'x64') return { ...process.env };
  const dirs = [];
  for (const tool of TOOLS) dirs.push(path.join(await install(tool), tool.bin));
  return { ...process.env, PATH: [...dirs, process.env.PATH].join(path.delimiter) };
}

module.exports = { toolsEnv };

// `node scripts/lib/blog-tools.js` only downloads them (used by the Dockerfile to cache the step).
if (require.main === module) {
  toolsEnv().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}

/**
 * Runs Jekyll (the Chirpy theme) for the blog. It uses Ruby 3.2+ with Bundler if they are installed,
 * and otherwise runs them in Docker. The gems, at the versions in blog-site/Gemfile.lock, are installed
 * the first time into node_modules/.cache.
 */
const fs = require('fs');
const path = require('path');
const { spawn, spawnSync } = require('child_process');
const { ROOT } = require('./sites');

const IMAGE = 'ruby:3.4'; // keep in step with the Dockerfile and deploy.yml
const works = (command, args) => spawnSync(command, args, { stdio: 'ignore' }).status === 0;

/**
 * @param {string[]} args  arguments for jekyll; paths are relative to the repo root
 * @param {{ env?: object, ports?: string[], stdio?: any }} options  ports: published on localhost when Docker is used
 * @returns {import('child_process').ChildProcess}
 */
function jekyll(args, { env = {}, ports = [], stdio = 'inherit' } = {}) {
  const native = works('ruby', ['-e', 'exit Gem::Version.new(RUBY_VERSION) >= Gem::Version.new("3.2")']) && works('bundle', ['--version']);
  if (!native && !works('docker', ['info'])) {
    throw new Error('The blog needs Ruby 3.2 or newer with Bundler (https://www.ruby-lang.org), or Docker running.');
  }
  const cache = path.join(ROOT, 'node_modules/.cache');
  fs.mkdirSync(cache, { recursive: true });
  // Compiled gems only work with the Ruby they were built for.
  const gems = path.join(fs.realpathSync(cache), native ? 'blog-gems' : 'blog-gems-docker');
  fs.mkdirSync(gems, { recursive: true });

  const vars = { LANG: 'C.UTF-8', BUNDLE_GEMFILE: path.join(ROOT, 'blog-site/Gemfile'), BUNDLE_PATH: gems, BUNDLE_FROZEN: 'true', ...env };
  const script = ['-c', '(bundle check >/dev/null 2>&1 || { echo "Installing the blog\'s gems..."; bundle install --quiet --jobs 4; }) && exec bundle exec jekyll "$@"', 'sh', ...args];
  if (native) return spawn('sh', script, { cwd: ROOT, env: { ...process.env, ...vars }, stdio });

  return spawn('docker', [
    'run', '--rm', '--init',
    ...(process.getuid ? ['--user', `${process.getuid()}:${process.getgid()}`] : []),
    '--volume', `${ROOT}:${ROOT}`, '--volume', `${gems}:${gems}`, '--workdir', ROOT,
    ...ports.flatMap((port) => ['--publish', `127.0.0.1:${port}:${port}`]),
    ...Object.entries({ HOME: '/tmp', ...vars }).flatMap(([name, value]) => ['--env', `${name}=${value}`]),
    IMAGE, 'sh', ...script
  ], { stdio });
}

module.exports = { jekyll };

// `node scripts/lib/jekyll.js` only installs the gems (the Dockerfile caches that step).
if (require.main === module) jekyll(['--version']).on('exit', (code) => process.exit(code ?? 1));

// Publish the committed medieval branch at jose-zumbado.com/medieval, from a worktree of main:
//   node tools/publish.cjs ../software-portfolio-main
// then push main, and Vercel deploys it.
//
// Each publish lives in its own folder, medieval/b-<commit>, which vercel.json on main lets
// browsers keep for a year. medieval/index.html is checked on every visit and names the current
// folder in <base>, so a deploy reaches every reader at once and nothing old is fetched. The
// previous folder stays for one more deploy, for readers who had the book open when it went out.
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')

const main = process.argv[2] && path.resolve(process.argv[2])
const branch = main && execFileSync('git', ['-C', main, 'branch', '--show-current'], { encoding: 'utf8' }).trim()
if (branch !== 'main') throw Error('usage: node tools/publish.cjs <worktree of main>')
const repo = path.resolve(__dirname, '..')
const build = 'b-' + execFileSync('git', ['-C', repo, 'rev-parse', '--short=10', 'medieval'], { encoding: 'utf8' }).trim()
const site = path.join(main, 'medieval')
const page = path.join(site, 'index.html')
fs.mkdirSync(site, { recursive: true })
const previous = fs.existsSync(page) && fs.readFileSync(page, 'utf8').match(/<base href="\/medieval\/(b-[0-9a-f]+)\/"/)?.[1]
for (const name of fs.readdirSync(site)) {
  // The sealed songbook (tools/seal.cjs) belongs to no build and stays.
  if (name !== 'sealed' && (name !== previous || name === build)) fs.rmSync(path.join(site, name), { recursive: true, force: true })
}
const dest = path.join(site, build)
fs.mkdirSync(dest)
const files = ['index.html', 'sources.html', 'codex.css', 'hours.css', ':(glob)*.js', 'art', 'fonts']
const tar = execFileSync('git', ['-C', repo, 'archive', '--format=tar', 'medieval', '--', ...files], { maxBuffer: 1 << 30 })
// Unpacked from inside the folder: Git Bash's tar cannot read a Windows path given to -C.
execFileSync('tar', ['-x', '-f', '-'], { cwd: dest, input: tar, maxBuffer: 1 << 30 })

// The modules reader.js imports at once, asked for together rather than one level at a time.
const modules = new Set()
const follow = (name) => {
  if (modules.has(name)) return
  modules.add(name)
  for (const [, dep] of fs.readFileSync(path.join(dest, name), 'utf8').matchAll(/from ['"]\.\/([\w.-]+\.js)['"]/g)) follow(dep)
}
follow('reader.js')
const html = fs.readFileSync(path.join(dest, 'index.html'), 'utf8')
fs.rmSync(path.join(dest, 'index.html'))
// The first engraving, and everything needed to present it, travel in the first
// response. A cold connection must not wait for a stylesheet behind the scans.
const head = html.replace('<meta charset="utf-8" />', `$&<base href="/medieval/${build}/" />`)
  .replace(/<link rel="stylesheet" href="(codex|hours)\.css" \/>/g, (_, name) =>
    `<style id="${name}-sheet">${fs.readFileSync(path.join(dest,name+'.css'),'utf8')}</style>`)
  .replace('</title>', '$&' + [...modules].map((m) => `\n    <link rel="modulepreload" fetchpriority="low" href="${m}" />`).join(''))
if (!head.includes(`/medieval/${build}/`) || !head.includes('modulepreload')) throw Error('index.html no longer has the expected <meta charset> and <title>')
fs.writeFileSync(page, head)

execFileSync('git', ['-C', main, 'add', '-A', 'medieval'])
const staged = execFileSync('git', ['-C', main, 'diff', '--cached', '--name-only'], { encoding: 'utf8' }).trim()
if (staged) execFileSync('git', ['-C', main, 'commit', '-q', '-m', `Publish the medieval codex (${build})`])
console.log(`${staged ? 'Published' : 'Already published'} ${build}${previous && previous !== build ? `, keeping ${previous} for pages still open` : ''}. Push main to deploy.`)

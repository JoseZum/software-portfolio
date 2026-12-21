// Seal the private songbook for the published book, into main's medieval/sealed beside the builds:
//   CODEX_WORD=… node tools/seal.cjs ../Medieval-Assets/Musica/playlist.json ../software-portfolio-main/medieval/sealed
// then commit it on main. Every file is AES-GCM under a key drawn from the word with PBKDF2, the
// way music.js opens it. The word is written nowhere, and without it the files are noise.
const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')

const [manifest, out] = process.argv.slice(2).map((p) => p && path.resolve(p))
const word = process.env.CODEX_WORD?.trim()
if (!manifest || !out || !word) throw Error('usage: CODEX_WORD=… node tools/seal.cjs <playlist.json> <folder>')
const root = path.resolve(__dirname, '..')
if (out === root || out.startsWith(root + path.sep)) throw Error('Seal the music outside the repository.')

const salt = crypto.randomBytes(16)
const key = crypto.pbkdf2Sync(word, salt, 600000, 32, 'sha256')
const seal = (bytes) => {
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)
  return Buffer.concat([iv, cipher.update(bytes), cipher.final(), cipher.getAuthTag()])
}
fs.mkdirSync(out, { recursive: true })
const songs = JSON.parse(fs.readFileSync(manifest, 'utf8')).map(({ file, title, game }, i) => {
  const bytes = fs.readFileSync(path.join(path.dirname(manifest), file))
  if (!bytes.length || !file.endsWith('.mp3')) throw Error('Invalid audio file: ' + file)
  const sealed = i + 1 + '.bin'
  fs.writeFileSync(path.join(out, sealed), seal(bytes))
  return { title, game, sealed }
})
fs.writeFileSync(path.join(out, 'score.bin'), Buffer.concat([salt, seal(Buffer.from(JSON.stringify(songs)))]))
console.log(`Sealed ${songs.length} songs in ${out}.`)

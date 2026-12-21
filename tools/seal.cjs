// Seal the private songbook for the published book, into main's medieval/sealed beside the builds:
//   node tools/seal.cjs ../Medieval-Assets/Musica/playlist.json ../software-portfolio-main/medieval/sealed <key file>
// then commit it on main. Every file is AES-GCM under a fresh random key, the way music.js opens it.
// The key goes only to <key file>, outside both repositories, and from there into MUSIC_KEY on
// Vercel, where main's api/music.js hands it out. Without it the files are noise.
const crypto = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')

const [manifest, out, keyFile] = process.argv.slice(2).map((p) => p && path.resolve(p))
if (!manifest || !out || !keyFile) throw Error('usage: node tools/seal.cjs <playlist.json> <folder> <key file>')
const root = path.resolve(__dirname, '..')
if (out === root || out.startsWith(root + path.sep)) throw Error('Seal the music outside the repository.')
if (keyFile.startsWith(root + path.sep) || keyFile.startsWith(path.dirname(out) + path.sep)) throw Error('Keep the key outside both repositories.')

const key = crypto.randomBytes(32)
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
fs.writeFileSync(path.join(out, 'score.bin'), seal(Buffer.from(JSON.stringify(songs))))
fs.writeFileSync(keyFile, key.toString('hex'))
console.log(`Sealed ${songs.length} songs in ${out}.`)

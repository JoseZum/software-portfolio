// The codex's private songbook (medieval/music.js). The songs are sealed beside the builds in
// medieval/sealed; this hands their key to readers in Costa Rica while the owner keeps the music on,
// and to the owner, whose word also sets the order, which songs play and whether any do.
// Environment: MUSIC_KEY (hex AES key from tools/seal.cjs), ADMIN_HASH ("salt:hash", PBKDF2-SHA256,
// 600000 rounds, both hex) and the Upstash Redis REST pair the Vercel integration adds.
const crypto = require('node:crypto')

const store = async (command) => {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN
  const response = await fetch(url, { method: 'POST', headers: { authorization: 'Bearer ' + token }, body: JSON.stringify(command) })
  if (!response.ok) throw Error('store ' + response.status)
  return (await response.json()).result
}

function owner(word) {
  const [salt, hash] = (process.env.ADMIN_HASH || '').split(':')
  if (typeof word !== 'string' || !word || !salt || !hash) return false
  const given = crypto.pbkdf2Sync(word, Buffer.from(salt, 'hex'), 600000, 32, 'sha256')
  return crypto.timingSafeEqual(given, Buffer.from(hash, 'hex'))
}

// Only whole song numbers, each once; anything else from a request is dropped.
const numbers = (list) => Array.isArray(list) ? [...new Set(list.filter((n) => Number.isInteger(n) && n >= 0 && n < 100))] : []
const clean = (rule) => ({ on: rule?.on !== false, order: numbers(rule?.order), off: numbers(rule?.off) })

module.exports = async (req, res) => {
  res.setHeader('cache-control', 'no-store')
  const body = req.method === 'POST' && req.body && typeof req.body === 'object' ? req.body : {}
  const admin = owner(body.word)
  if (req.method === 'POST' && !admin) return res.status(403).json({})
  let rule
  try {
    if (admin && body.rule) await store(['SET', 'music', JSON.stringify(rule = clean(body.rule))])
    else rule = clean(JSON.parse((await store(['GET', 'music'])) || '{}'))
  } catch (error) {
    if (admin && body.rule) return res.status(502).json({})
    rule = { on: false, order: [], off: [] } // An unreadable rule keeps the music off.
  }
  const heard = admin || (rule.on && req.headers['x-vercel-ip-country'] === 'CR')
  res.json({ ...rule, key: heard ? process.env.MUSIC_KEY : undefined })
}

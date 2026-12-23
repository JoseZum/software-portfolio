import { asset } from './assets.js'
import { lateBy } from './paint.js'

// A short, open courtyard. A few strong stone reflections arrive first,
// then diffuse sound dies away. The source remains off to the left.
function courtyard(ctx) {
  const rate = ctx.sampleRate
  const ir = ctx.createBuffer(2,Math.round(rate*1.32),rate)
  for (let c=0;c<2;c++) {
    const samples = ir.getChannelData(c)
    for (const [delay,gain] of [[.036,.6],[.077,.36],[.126,.22],[.184,.12]]) {
      samples[Math.round((delay+c*.007)*rate)] = gain
    }
    for (let i=Math.round(rate*.052);i<samples.length;i++) {
      samples[i] += (Math.random()*2-1)*.022*Math.exp(-4.8*i/rate)
    }
  }
  return ir
}
function acoustics(audio) {
  const ctx = new AudioContext()
  const sound = ctx.createMediaElementSource(audio)
  const filter = ctx.createBiquadFilter(), pan = ctx.createStereoPanner()
  const level = ctx.createGain(), wet = ctx.createGain(), walls = ctx.createConvolver()
  filter.type = 'lowpass'
  filter.Q.value = -.8
  walls.buffer = courtyard(ctx)
  sound.connect(filter).connect(pan).connect(level).connect(ctx.destination)
  filter.connect(walls).connect(wet).connect(level)
  level.gain.value = 0
  wet.gain.value = 0
  return {
    resume:()=>ctx.resume(),
    mix(volume,distance) {
      const slide = (value,n)=>value.setTargetAtTime(n,ctx.currentTime,.06)
      slide(filter.frequency,19000 * Math.pow(.095,distance))
      slide(pan.pan,-.39*distance)
      slide(wet.gain,.52*distance)
      slide(level.gain,volume*(1-.42*distance))
    },
  }
}

// The published book carries the songbook sealed by tools/seal.cjs, beside its build folders.
// main's /api/music hands its key to visitors from Costa Rica while the owner keeps the music on,
// and to the owner, whose word also lets them order the songs and switch them off for everyone.
async function steward(body) {
  const response = await fetch('/api/music', body ? {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {})
  if (response.status === 403) throw Error('word')
  if (!response.ok) throw Error(response.status)
  return response.json()
}
const unseal = (key, bytes) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.subarray(0, 12) }, key, bytes.subarray(12))
// A twentieth of a second of silence. iOS lets an element play only inside a touch, so it plays
// this there while the song it waits for is fetched and opened, and may then play that song.
const silence = 'data:audio/wav;base64,UklGRrQBAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YZABAACA' + 'gICA'.repeat(133)
// Safari grants sound only to what a gesture itself creates and starts. Elsewhere a page may prepare
// its sound beforehand, and should: opening it holds a Windows desktop for up to a second.
export const apple = !!navigator.audioSession || /iP(hone|ad|od)/.test(navigator.userAgent)
// The events an iPhone accepts as asking for sound: a finger lifting off the glass, a click or a
// key, and a mouse button as it goes down. pointerup is not among them there.
export function onGesture(listener) {
  for (const type of ['touchend', 'click', 'keydown']) addEventListener(type, listener, true)
  addEventListener('pointerdown', e => e.pointerType === 'mouse' && listener(e), true)
}
async function sealedFile(name) {
  const response = await fetch(new URL('../sealed/' + name, document.baseURI))
  if (!response.ok) throw Error(response.status)
  return new Uint8Array(await response.arrayBuffer())
}

// Whether a click lands on an o of the author's name on the first leaf. iOS reads text that opens
// with a ::first-letter late, and only on the flat page can paint.js tell by how much, so the o's
// are found there and carried through the lit book's projection by a probe placed over each.
const letter = document.createRange()
function onO(e) {
  const name = e.target.closest?.('#spread h1'), book = name?.closest('#book')
  if (!book) return false
  const projection = book.style.transform
  book.style.transform = 'none'
  const origin = book.getBoundingClientRect(), boxes = []
  for (const line of name.children) {
    const node = [...line.childNodes].find(n => n.nodeType === 3)
    const late = node ? lateBy(node) : 0
    for (const { index } of node?.data.matchAll(/o/g) || []) {
      if (index < late) continue
      letter.setStart(node, index - late)
      letter.setEnd(node, index - late + 1)
      boxes.push(letter.getBoundingClientRect())
    }
  }
  book.style.transform = projection
  const probe = book.appendChild(document.createElement('i'))
  const hit = boxes.some(r => {
    const pad = r.width * .4
    probe.style.cssText = `position:absolute;left:${r.left-origin.left-pad}px;top:${r.top-origin.top}px;width:${r.width+2*pad}px;height:${r.height}px`
    const b = probe.getBoundingClientRect()
    return e.clientX > b.left && e.clientX < b.right && e.clientY > b.top && e.clientY < b.bottom
  })
  probe.remove()
  return hit
}

export function createMusic(t) {
  const data = document.getElementById('codex-score')
  const readScore = document.querySelector('#codex-edition[data-studio]') && window.frameElement?.readScore
  const sealed = !data && !readScore
  const audio = new Audio()
  const menu = document.createElement('dialog')
  menu.id = 'songbook'
  menu.setAttribute('aria-labelledby','songs-title')
  document.body.append(menu)
  menu.addEventListener('pointerdown',event=>event.stopPropagation())
  const get = id=>menu.querySelector('#'+id)
  // all: every sealed song; songs: those this reader hears, in the owner's order.
  let all, songs, mix, word, rule, current = 0, volume = 100, distance = 74, failed = false, hushed = false
  try {
    const prefs = JSON.parse(localStorage.getItem('codexMusic'))
    if (prefs) {
      if (Number.isFinite(prefs.volume)) volume = prefs.volume
      if (Number.isFinite(prefs.distance)) distance = prefs.distance
      hushed = prefs.hushed === true
    }
  } catch {}
  const icons = {
    back:'M5 4h2v16H5zm15 0L8 12l12 8z',forward:'M17 4h2v16h-2zM4 4l12 8-12 8z',
    play:'M6 3l15 9-15 9z',pause:'M5 4h5v16H5zm9 0h5v16h-5z',
    notes:'M8 4l13-3v15c0 4-8 6-8 2 0-2 3-4 6-3V6L10 8v10c0 4-8 6-8 2 0-2 3-4 6-3z',
  }
  const icon = key=>'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="'+icons[key]+'"/></svg>'
  const stamp = s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
  function progress() {
    const bar = get('songPosition')
    if (!menu.open || !bar) return
    const duration = Number.isFinite(audio.duration) ? audio.duration : 0
    bar.max = duration || 1
    bar.value = audio.currentTime
    bar.setAttribute('aria-valuetext',stamp(audio.currentTime)+' / '+stamp(duration))
    get('songClock').textContent = stamp(audio.currentTime)+' / '+stamp(duration)
  }
  function update() {
    if (!songs) return
    const playing = !audio.paused && !failed
    const button = document.getElementById('music')
    if (button) {
      button.title = t('Music','Música')+' · '+songs[current].title
      button.classList.toggle('playing',playing)
    }
    if (!menu.open) return
    const play = get('songPlay')
    play.innerHTML = icon(playing?'pause':'play')
    play.setAttribute('aria-label',playing?t('Pause','Pausar'):t('Play','Reproducir'))
    menu.querySelectorAll('[data-song]').forEach((el,i)=>el.setAttribute('aria-current',String(i===current)))
    get('songNow').textContent = failed ? t('Playback failed. Try again.','No se pudo reproducir. Volvé a intentarlo.') : songs[current].title
    progress()
  }
  const remember = () => { try {localStorage.setItem('codexMusic',JSON.stringify({volume,distance,hushed}))} catch {} }
  // Readers who may hear the songbook hear it from their first touch, click or key: browsers allow sound
  // no sooner. The first song is opened beforehand, so that touch can start it at once, as iOS asks.
  // Readers see nothing of the songbook; the Sound button silences the music with the pages.
  function greet() {
    if (!songs || word) return
    if (!apple) hear()
    return Promise.all(songs.slice(0, 2).map(openSong)).then(() => { if (granted && !hushed && !word && idle()) play() }).catch(()=>{})
  }
  // Browsers grant sound at the first gesture and no sooner, and readers open the book with one,
  // often before the songbook has arrived. That gesture starts the element on silence, so the
  // music may begin the moment its first song is open; a later gesture retries a failed start.
  let granted = false
  const idle = () => audio.paused || audio.src === silence
  function listen() {
    onGesture(e => {
      if (e.target.closest?.('#sound, #songbook')) return
      if (!granted) {
        granted = true
        if (apple || songs) hear()
        mix?.resume()
        if (!audio.src) { audio.src = silence; audio.play().catch(()=>{}) }
      }
      if (songs && !word && !hushed && idle()) play()
    })
  }
  function blend() {
    if (mix) mix.mix(volume/100,distance/100)
    else audio.volume = volume/100
  }
  function hear() {
    // On an iPhone, sound drawn through Web Audio obeys the silent switch unless the page plays
    // as a music player. Where it cannot say so, the element plays plainly, without the courtyard.
    if (navigator.audioSession) navigator.audioSession.type = 'playback'
    else if (/iP(hone|ad|od)/.test(navigator.userAgent)) return
    if (!mix && typeof AudioContext!=='undefined' && typeof StereoPannerNode!=='undefined') {
      try { mix = acoustics(audio) } catch {}
    }
  }
  async function play(index) {
    hear()
    failed = false
    if (index != null || !audio.src || audio.src === silence) {
      current = ((index ?? current) + songs.length) % songs.length
      const song = songs[current]
      if (!song.url && song.key) {
        const chosen = current
        audio.src = silence
        audio.play().catch(()=>{})
        update()
        try { await openSong(song) } catch { failed = true; return update() }
        if (chosen !== current) return
      }
      // The Windows WebKit media backend can read MP3 files but not blobs.
      if (!song.url && !mix && song.fallback && document.baseURI.startsWith('file:')) {
        song.url = new URL(song.fallback,document.baseURI).href
      }
      if (!song.url) {
        const bytes = Uint8Array.fromBase64 ? Uint8Array.fromBase64(song.mp3) :
          Uint8Array.from(atob(song.mp3),c=>c.charCodeAt(0))
        song.url = URL.createObjectURL(new Blob([bytes],{type:'audio/mpeg'}))
        delete song.mp3
      }
      audio.src = song.url
      // Keep only this song and the next one opened: an iPhone reloads a page that holds too much.
      for (const [i, other] of songs.entries()) {
        if (other.key && other.url && i !== current && i !== (current + 1) % songs.length) {
          URL.revokeObjectURL(other.url)
          delete other.url
        }
      }
    }
    blend()
    try {
      await Promise.all([mix?.resume(),audio.play()])
    } catch (e) { if (e.name!=='AbortError') failed = true }
    update()
  }
  audio.onended = ()=>{ if (audio.src !== silence) play(current+1) }
  // The next song is opened while this one plays, so one follows the other without a pause.
  audio.onplaying = ()=>{ if (songs && audio.src !== silence) openSong(songs[(current+1)%songs.length]).catch(()=>{}) }
  const openSong = async song => {
    song.url ||= URL.createObjectURL(new Blob([await unseal(song.key, await sealedFile(song.sealed))], {type:'audio/mpeg'}))
  }
  audio.onplay = audio.onpause = update
  audio.ontimeupdate = audio.ondurationchange = progress
  audio.onerror = ()=>{failed=true;update()}
  // Open the score with the key /api/music gave, and follow the owner's rule.
  async function admit(answer) {
    if (!answer.key) return false
    rule = { on: answer.on !== false, order: answer.order || [], off: answer.off || [] }
    if (!all) {
      const key = await crypto.subtle.importKey('raw', Uint8Array.from(answer.key.match(/../g), h => parseInt(h, 16)), 'AES-GCM', false, ['decrypt'])
      all = JSON.parse(new TextDecoder().decode(await unseal(key, await sealedFile('score.bin'))))
      for (const song of all) song.key = key
    }
    arrange()
    return true
  }
  function arrange() {
    const playing = songs?.[current]
    const order = [...new Set(rule.order)].filter(i => all[i])
    for (const i of all.keys()) if (!order.includes(i)) order.push(i)
    songs = order.filter(i => word || !rule.off.includes(i)).map(i => all[i])
    current = Math.max(0, songs.indexOf(playing))
    if (!songs.length) songs = null
  }
  // The owner's changes count for every reader from their next visit.
  async function keep(change) {
    Object.assign(rule, change)
    arrange()
    open()
    const status = get('songRule')
    try { await steward({ word, rule }); status.textContent = t('Saved for every reader.','Guardado para todos.') }
    catch { status.textContent = t('Not saved. Try again.','No se guardó. Volvé a intentarlo.') }
  }
  function ask(note = t('Say the word.','Decí la palabra.')) {
    menu.innerHTML = `
      <button id="closeSongs" aria-label="${t('Close','Cerrar')}">×</button>
      <div class="song-heading">
        <img src="${asset('art/piper.webp')}" alt="">
        <div><h2 id="songs-title">${t('Music of the realm','Música del reino')}</h2><p role="status">${note}</p></div>
      </div>
      <form><label>${t('Word','Palabra')}<input id="songWord" type="password" autocomplete="current-password"
        autocapitalize="none" spellcheck="false" required autofocus></label></form>
    `
    get('closeSongs').onclick = ()=>menu.close()
    menu.querySelector('form').onsubmit = e=>{ e.preventDefault(); unlock(get('songWord').value) }
    if (menu.open) get('songWord').focus()
    else menu.showModal()
  }
  async function unlock(given) {
    // Still inside the tap or key that gave the word, so the songbook may start playing once it opens.
    hear()
    mix?.resume()
    if (!audio.src) { audio.src = silence; audio.play().catch(()=>{}) }
    try {
      if (!crypto.subtle) throw Error('insecure')
      const answer = await steward({ word: given.trim() })
      word = given.trim()
      await admit(answer)
    } catch (e) {
      word = null
      return ask(e.message === 'word' ? t('That is not the word.','Esa no es la palabra.') : t('This copy has no music.','Esta copia no trae la música.'))
    }
    open()
  }
  function open() {
    if (!songs) {
      if (sealed) return ask()
      songs = data ? JSON.parse(data.textContent) : readScore()
      if (data) data.textContent = ''
    }
    const label = t('Music','Música')
    menu.innerHTML = `
      <button id="closeSongs" aria-label="${t('Close','Cerrar')}" autofocus>×</button>
      <div class="song-heading">
        <img src="${asset('art/piper.webp')}" alt="">
        <div><h2 id="songs-title">${t('Music of the realm','Música del reino')}</h2>
        <p>Jan Valta &amp; Adam Sporka</p></div>
      </div>
      ${word ? `<label class="song-rule"><input id="songOn" type="checkbox" ${rule.on ? 'checked' : ''}>
        ${t('Music for readers in Costa Rica','Música para lectores en Costa Rica')}</label><p id="songRule" role="status"></p>` : ''}
      <div id="songList" role="group" aria-label="${label}"></div>
      <div class="song-transport">
        <button id="songBack" aria-label="${t('Previous track','Pista anterior')}">${icon('back')}</button>
        <button id="songPlay"></button>
        <button id="songNext" aria-label="${t('Next track','Pista siguiente')}">${icon('forward')}</button>
        <div><strong id="songNow" role="status"></strong><span id="songClock"></span></div>
      </div>
      <input id="songPosition" type="range" aria-label="${t('Position','Posición')}" min="0" step=".1">
      <label>${t('Volume','Volumen')}<input id="songVolume" type="range" value="${volume}"></label>
      <label>${t('Distance','Distancia')}<input id="songDistance" type="range" value="${distance}"></label>
      <div class="song-caption"><span>${t('At the desk','En la mesa')}</span><span>${t('Out in the courtyard','En el patio')}</span></div>
    `
    for (const [index,song] of songs.entries()) {
      const row = document.createElement('button')
      row.dataset.song = index
      row.innerHTML = '<span></span><span></span><small></small>'
      row.children[0].textContent = String(index+1).padStart(2,'0')
      row.children[1].textContent = song.title
      row.children[2].textContent = 'KCD '+song.game
      row.onclick = ()=>play(index)
      get('songList').append(row)
      if (word) {
        const at = all.indexOf(song), order = songs.map(s => all.indexOf(s))
        const move = by => { order.splice(index, 1); order.splice(index + by, 0, at); keep({ order }) }
        const tools = document.createElement('div')
        tools.className = 'song-admin'
        tools.innerHTML = `<label><input type="checkbox" ${rule.off.includes(at) ? '' : 'checked'}>${t('Plays','Suena')}</label>
          <button ${index ? '' : 'disabled'} aria-label="${t('Earlier','Antes')}">↑</button>
          <button ${index < songs.length - 1 ? '' : 'disabled'} aria-label="${t('Later','Después')}">↓</button>`
        const [check, up, down] = tools.querySelectorAll('input, button')
        check.onchange = () => keep({ off: check.checked ? rule.off.filter(i => i !== at) : [...rule.off, at] })
        up.onclick = () => move(-1)
        down.onclick = () => move(1)
        get('songList').append(tools)
      }
    }
    if (word) get('songOn').onchange = e => keep({ on: e.target.checked })
    get('closeSongs').onclick = ()=>menu.close()
    get('songPlay').onclick = ()=>audio.paused ? play() : audio.pause()
    get('songBack').onclick = ()=>play(current-1)
    get('songNext').onclick = ()=>play(current+1)
    get('songPosition').oninput = e=>{ if (Number.isFinite(audio.duration)) audio.currentTime=e.target.valueAsNumber }
    get('songDistance').oninput = get('songVolume').oninput = ()=>{
      volume = get('songVolume').valueAsNumber
      distance = get('songDistance').valueAsNumber
      blend()
      remember()
    }
    if (!menu.open) menu.showModal()
    if (!audio.src) play()
    get('songDistance').disabled = !mix
    if (!mix) {
      get('songDistance').parentElement.style.display = 'none'
      menu.querySelector('.song-caption').style.display = 'none'
    }
    update()
  }
  menu.addEventListener('click', event=>{
    const r = menu.getBoundingClientRect()
    if (event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) menu.close()
  })
  // Outside Costa Rica, or while the owner keeps it off, the sealed songbook has no button.
  // An o of the author's name always asks for the owner's word.
  if (sealed) {
    document.addEventListener('click', e=>{
      if (document.documentElement.hasAttribute('data-design') || !onO(e)) return
      if (word) open()
      else ask()
    })
    if (crypto.subtle) {
      listen()
      // The cover waits for the first two songs too (binding.js), so nothing is left to fetch as it opens.
      document.documentElement.songbook = steward().then(admit).then(heard => heard && greet()).catch(() => {})
    }
  }
  return {
    open,
    get active() {return menu.open},
    get hushed() {return hushed},
    // The reader's Sound button: off silences the music too, and is remembered.
    quiet(off) {
      hushed = off
      remember()
      if (off) audio.pause()
      else if (songs && audio.src) play()
    },
    button: musicButton,
  }
  function musicButton() {
    if (sealed) return ''
    const title = t('Music','Música')
    return `<button id="music" aria-haspopup="dialog" aria-label="${title}" class="${audio.paused?'':'playing'}">${icon('notes')}<span>${title}</span></button>`
  }
}

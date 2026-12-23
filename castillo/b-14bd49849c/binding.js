// A single rigid board. The clock, clasps and leaves are real layers of the same object.
// The reader paints behind it, so following a link never has to repeat the entrance.
// room: { ready, enter(raise) }, what the window line keeps behind the paper stage instead of the board. A phone's comes
// with the cover (ventana/bolsillo.js); a desktop's is hung on it by the lit book (ventana/mirada.js).
export function bindCover(book, prepareEdition, room) {
  const root = document.documentElement
  const cover = document.getElementById('front-cover')
  if (!cover || cover.hidden || !root.hasAttribute('data-bound')) return
  const find = selector => cover.querySelector(selector)
  const seat = find('.hours-seat')
  const button = find('button')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const controller = new AbortController()
  const { signal } = controller
  const act = part => Promise.race([
    part,
    new Promise(resolve => signal.addEventListener('abort', resolve, {once:true})),
  ])
  const dawn = act(cover.dawn), nightfall = act(cover.nightfall)
  const measure = find('#hours-measure')
  if (root.lang === 'es') measure.setAttribute('aria-label','Preparando el libro')
  let last = -1
  function advance(part) {
    const amount = Math.floor(part * 100)
    if (amount <= last || signal.aborted) return
    last = amount
    measure.setAttribute('aria-valuenow', amount)
    measure.style.setProperty('--part', part)
    find('.hours-amount').textContent = amount + '%'
  }
  const edition = prepareEdition(signal, advance)
    .catch(error => {
      console.warn('Could not preload the edition', error)
      return []
    })
  let settle, opening = false, requested = false
  book.inert = true
  const painted = new Promise(resolve => { settle = resolve })
  async function loaded() {
    if (signal.aborted) return
    if (!root.hasAttribute('data-lit')) {
      // WebGL is unavailable, or the user chose ?flat. Prepare that edition
      // behind the board too, so it never appears with missing illustrations.
      root.dataset.flowing = ''
      const pictures = [...book.querySelectorAll('img')]
      for (const name of ['wood','leather','vellum-verso','vellum-recto','grain']) {
        const img = new Image()
        img.src = 'art/' + name + '.webp'
        pictures.push(img)
      }
      await Promise.allSettled([document.fonts.ready, ...pictures.map(img => img.decode())])
    }
    settle()
  }
  async function finishDay() {
    const wheel = find('.hours-wheel')
    const turn = () => wheel.getAnimations().find(a => a.animationName === 'hours-wheel')
    const phase = turn()?.effect.getComputedTiming()
    if (!phase) return
    // The clock docks at noon, with the sun upright over the brass one. Keep the exact angle
    // while fitting the remaining arc into at most 4.5 seconds. Every paper layer shares this clock.
    const day = Math.min(phase.duration, 4500 / (1 - phase.progress))
    cover.style.setProperty('--day', day + 'ms')
    cover.style.setProperty('--offset', (phase.localTime - phase.progress * day) + 'ms')
    cover.style.setProperty('--turns', '1')
    const last = turn()
    if (last?.effect.getTiming().iterations === 1) await last.finished.catch(() => {})
  }
  // A reader who may hear the songbook waits for its first songs too, unless the network is stuck.
  const songbook = Promise.race([root.songbook, new Promise(resolve => setTimeout(resolve, 60000))])
  // Keep cycling until every leaf is ready, even if that takes several days.
  const ready = Promise.all([root.binding, nightfall, painted, edition, songbook]).then(async ([binding]) => {
    const furnished = root.hasAttribute('data-lit') && await hold.room?.ready
    if (signal.aborted) return
    advance(1)
    cover.dataset.morning = ''
    await finishDay()
    if (signal.aborted) return
    if (furnished) return hold.room.enter(raise)
    if (binding[0]) root.dataset.tooled = binding[0].src.includes('/phone/') ? 'small' : 'full'
    root.dataset.bound = 'board'
    const dock = find('.hours-clock').getAnimations().filter(a => a.animationName === 'hours-dock')
    await Promise.allSettled(dock.map(a => a.finished))
    if (signal.aborted) return
    cover.dataset.ready = ''
  })
  // The stage goes up like a theatre curtain on the room behind it. `still` only fades it.
  async function raise(still) {
    if (signal.aborted) return
    root.dataset.bound = 'ventana'
    await cover.animate(still ? { opacity: [1, 0] } : { transform: ['none', 'translateY(-104%)'] },
      { duration: still ? 420 : 1800, easing: 'cubic-bezier(.55,0,.68,.9)', fill: 'forwards' }).finished.catch(() => {})
    finish(true)
  }
  function finish(skip) {
    if (signal.aborted) return
    controller.abort()
    settle()
    const keyboard = button === document.activeElement && button.matches(':focus-visible')
    delete root.dataset.bound
    delete root.dataset.tooled
    delete root.dataset.signet
    delete root.dataset.flowing
    delete root.sky
    delete root.binding
    delete root.songbook
    book.inert = false
    for (const canvas of cover.querySelectorAll('canvas')) canvas.width = 0
    cover.remove()
    if (keyboard && !skip) book.querySelector('h1')?.focus({ preventScroll: true })
    if (!skip) document.dispatchEvent(new Event('codex:opened'))
  }
  // A small impression of each live leaf before its working canvas is reused. No GPU readback.
  function imprint(side, source) {
    if (signal.aborted || opening) return
    const canvas = find('.' + side + '-proof')
    const w = Math.min(source.width, 1024, Math.ceil(seat.offsetWidth * 1.6))
    canvas.width = w
    canvas.height = Math.round(w * source.height / source.width)
    canvas.getContext('2d').drawImage(source, 0, 0, w, canvas.height)
  }
  function landing() {
    // Project the centre of the gutter and the fore-edge in the reader's camera.
    // On a phone the gutter travels almost to the right edge instead of stopping at the centre.
    const m = new DOMMatrix(book.style.transform)
    const seam = m.transformPoint({x: book.offsetWidth / 2, y: book.offsetHeight / 2})
    const scale = m.m11 / seam.w
    const width = book.offsetWidth * scale / 2 / .97
    const height = book.offsetHeight * scale / .96
    const dx = seam.x / seam.w + (width - innerWidth) / 2
    const dy = seam.y / seam.w - innerHeight / 2
    return `translate(${dx}px, ${dy}px) scale3d(${width / seat.offsetWidth}, ${height / seat.offsetHeight}, ${height / seat.offsetHeight}) rotateX(21deg)`
  }
  async function unfasten() {
    if (requested || signal.aborted) return
    requested = true
    cover.dataset.requested = ''
    await ready
    if (signal.aborted) return
    opening = true
    const animate = (el, frames, duration, delay = 0, easing = 'cubic-bezier(.4,0,.2,1)') =>
      el.animate(frames, { duration, delay, fill: 'forwards', easing })
    if (!root.hasAttribute('data-lit')) {
      // The flowing reader has no pair of painted leaves. Lift the board straight
      // off the live HTML rather than showing an empty reverse.
      animate(seat, [{transform: getComputedStyle(seat).transform}, {transform:'translate(-45%,0) rotateY(-70deg)'}], 440)
      await animate(cover, [{opacity:1}, {opacity:0}], 330, 105).finished.catch(()=>{})
      return finish()
    }
    for (const [i, clasp] of [...cover.querySelectorAll('.hours-clasp')].entries()) {
      animate(clasp, [{transform:'rotateY(0)'},{transform:'rotateY(120deg)', opacity:0}], 230, i * 48)
    }
    animate(find('.hours-pile'), [{transform:'translateZ(-2px)'}], 570, 100)
    animate(seat, [{transform:getComputedStyle(seat).transform}, {transform:landing()}], 793, 60)
    // Some WebKit compositors flatten a preserve-3d subtree and paint the pastedown
    // through its leather. Switch visibility at the exact edge-on point as well.
    const swing = (part, frames) => animate(find(part),frames,750,145,'cubic-bezier(.36,.06,.16,1)')
    swing('.hours-hinge', [{transform:'rotateY(0)'},{transform:'rotateY(-180deg)'}])
    swing('.hours-front', [{visibility:'visible'}, {visibility:'hidden', offset:.5}, {visibility:'hidden'}])
    swing('.hours-lining', [{visibility:'hidden'}, {visibility:'hidden', offset:.5}, {visibility:'visible'}])
    animate(find('.hours-lining'), [{filter:'brightness(.45)'},{filter:'brightness(1)'}], 485, 370)
    animate(find('.hours-pile canvas'), [{opacity:1}], 180)
    const end = animate(cover, [{opacity:1}, {opacity:0}], 245, 794, 'ease-in-out')
    await end.finished.catch(()=>{})
    finish()
  }
  const open = () => unfasten().catch(error => {
    console.warn('Opening without the binding', error)
    finish()
  })
  cover.addEventListener('click', open, {signal})
  cover.addEventListener('pointermove', e => {
    if (requested || motion.matches || root.dataset.bound !== 'board' || e.pointerType !== 'mouse') return
    const x = e.clientX / innerWidth - .5
    const y = e.clientY / innerHeight - .5
    seat.style.setProperty('--lean', x * 5 + 'deg')
    seat.style.setProperty('--tip', 10 - y * 5 + 'deg')
  }, {signal, passive: true})
  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || !['ArrowLeft','ArrowRight','Enter',' ','Home','End','Escape'].includes(e.key)) return
    e.preventDefault()
    e.stopImmediatePropagation()
    if (e.key !== 'ArrowLeft') open()
  }, {capture:true, signal})
  window.addEventListener('hashchange', () => finish(true), {signal})
  if (cover.hasAttribute('data-requested')) open()
  function progress(count, total) {
    advance(.64 + .35 * count / total)
    cover.dataset.printed = count
    cover.dataset.total = total
  }
  const hold = { loaded, imprint, edition, signal, progress, dawn, nightfall, room }
  return hold
}

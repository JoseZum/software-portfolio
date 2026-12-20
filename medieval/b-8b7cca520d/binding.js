// A single rigid board. The clock, clasps and leaves are real layers of the same object.
// The reader paints behind it, so following a link never has to repeat the entrance.
export function bindCover(book) {
  const root = document.documentElement
  const cover = document.getElementById('front-cover')
  if (!cover || cover.hidden || !root.hasAttribute('data-bound')) return
  const find = selector => cover.querySelector(selector)
  const seat = find('.hours-seat')
  const button = find('button')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const controller = new AbortController()
  const { signal } = controller
  let settle, opening = false, requested = false, pointer
  book.inert = true
  const ready = new Promise(resolve => { settle = resolve })
  const loaded = () => {
    if (signal.aborted) return
    cover.dataset.ready = ''
    settle()
  }
  // A failed material must not trap the visitor behind the board.
  const safety = setTimeout(loaded, 9000)
  function finish(skip) {
    if (signal.aborted) return
    clearTimeout(safety)
    controller.abort()
    settle()
    const keyboard = button === document.activeElement && button.matches(':focus-visible')
    delete root.dataset.bound
    delete root.dataset.tooled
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
    if (!motion.matches) {
      // On an early tap, tuck the dial into place without holding up the opening.
      const active = cover.getAnimations({ subtree: true }).filter(a => a.playState === 'running' && a.animationName === 'hours-dock')
      for (const a of cover.getAnimations({ subtree: true })) {
        if (a.animationName?.startsWith('hours-') && a.playState === 'running') a.updatePlaybackRate(10)
      }
      if (active.length) await Promise.allSettled(active.map(a=>a.finished))
    }
    await ready
    if (signal.aborted) return
    opening = true
    if (motion.matches) return finish()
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
    const end = animate(cover, [{opacity:1}, {opacity:0}], 135, 875)
    await end.finished.catch(()=>{})
    finish()
  }
  const open = () => unfasten().catch(error => {
    console.warn('Opening without the binding', error)
    finish()
  })
  cover.addEventListener('click', open, {signal})
  cover.addEventListener('pointermove', e => {
    if (requested || motion.matches || e.pointerType !== 'mouse') return
    const x = e.clientX / innerWidth - .5
    const y = e.clientY / innerHeight - .5
    seat.style.setProperty('--lean', x * 5 + 'deg')
    seat.style.setProperty('--tip', 10 - y * 5 + 'deg')
    seat.style.setProperty('--lamp', 50 - x * 77 + y * 10 + '%')
  }, {signal, passive: true})
  cover.addEventListener('pointerdown', e => {
    pointer = e.isPrimary ? [e.clientX, e.clientY] : null
  }, {signal})
  cover.addEventListener('pointerup', e => {
    if (pointer && pointer[0]-e.clientX > Math.max(innerWidth*.07, Math.abs(e.clientY-pointer[1])*1.25)) open()
    pointer = null
  }, {signal})
  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || !['ArrowLeft','ArrowRight','Enter',' ','Home','End','Escape'].includes(e.key)) return
    e.preventDefault()
    e.stopImmediatePropagation()
    if (e.key !== 'ArrowLeft') open()
  }, {capture:true, signal})
  window.addEventListener('hashchange', () => finish(true), {signal})
  if (cover.hasAttribute('data-requested')) open()
  return { loaded, imprint }
}

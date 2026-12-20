// Reading directions live on the desk, outside the leaves and their hit testing.
// The first real gesture dismisses the teaching layer and still reaches the book.
export function readingGuide(t, arrow) {
  const root = document.documentElement
  if (window.top !== window || root.hasAttribute('data-packed')) return
  const help = document.createElement('aside')
  help.id = 'reading-guide'
  help.innerHTML = `
    <div id="instructions" hidden aria-live="polite"></div>
    <div class="guide-steps">
      <button type="button" data-leaf="-1">${arrow}</button>
      <button type="button" id="guide-toggle" aria-controls="instructions" aria-expanded="false">?</button>
      <button type="button" data-leaf="1">${arrow}</button>
    </div>`
  document.body.append(help)
  const panel = help.querySelector('#instructions')
  const toggle = help.querySelector('#guide-toggle')
  const [prev,next] = help.querySelectorAll('[data-leaf]')
  const touch = matchMedia('(pointer: coarse)')
  const seen = 'codexGuideSeen'
  const opened = () => !panel.hidden
  const icon = path => `<svg viewBox="0 0 54 38" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`
  const tap = icon('<circle cx="18" cy="16" r="11"/><circle cx="18" cy="16" r="4" fill="currentColor"/><circle cx="36" cy="23" r="10"/><circle cx="36" cy="23" r="4" fill="currentColor"/>')
  const zoom = icon('<circle cx="20" cy="23" r="4"/><circle cx="33" cy="15" r="4"/><path d="M37 10 47 3H37M47 3v9M15 27 5 34v-9M5 34h10"/>')
  const hint = (icon,title,detail) => `<div>${icon}<strong>${title}</strong>${detail}</div>`
  function describe() {
    const phone = root.hasAttribute('data-phone')
    const vertical = innerHeight > innerWidth
    const flat = !phone && (innerWidth<=930 || !root.hasAttribute('data-lit'))
    const swiping = phone || (flat && touch.matches && innerWidth<=930)
    const room = phone && (innerHeight - innerWidth*1.16) * (visualViewport?.scale || 1)
    help.toggleAttribute('data-room',room >= 184)
    help.toggleAttribute('data-short',room < 264)
    help.toggleAttribute('data-strip',room >= 115)
    help.toggleAttribute('data-touch',phone)
    help.setAttribute('aria-label',t('Reading controls','Controles de lectura'))
    prev.setAttribute('aria-label',t('Previous page','Página anterior'))
    next.setAttribute('aria-label',t('Next page','Página siguiente'))
    const close = t('Got it','Entendido')
    const label = opened() ? t('Close instructions','Cerrar instrucciones') : t('How to read the book','Cómo leer el libro')
    toggle.textContent = opened() ? close : '?'
    toggle.setAttribute('aria-label', opened() ? close : label)
    toggle.title = label
    toggle.setAttribute('aria-expanded',String(opened()))
    if (!opened()) return
    const turn = swiping ? (flat ? t('Swipe to change chapters','Deslizá para cambiar de capítulo') :
      t('Swipe to turn the page','Deslizá para pasar de página')) :
      flat ? t('Use the arrow keys to turn the page','Pasá de página con las flechas') :
        t('Drag a corner or use the arrow keys','Arrastrá una esquina o usá las flechas')
    const caption = swiping ? (flat ? t('Scroll down to read both pages.','Bajá para leer las dos páginas.') :
      t('Left to go forward, right to go back.','A la izquierda avanzás, a la derecha volvés.')) :
      flat ? t('Press Esc for the contents.','Esc abre el índice.') : t('Zoom with the wheel. Press Esc for the contents.','Usá la rueda para ampliar y Esc para ir al índice.')
    panel.innerHTML = `
      <div class="guide-turn">
        <span class="guide-hand" aria-hidden="true">${arrow}<i></i></span>
        <strong>${turn}</strong><span>${caption}</span>
      </div>
      ${phone ? `<div class="guide-zoom">
        ${hint(tap,t('Double tap','Doble toque'), vertical ? t('One page or both','Una o dos páginas') : t('Reset the zoom','Restablecer zoom'))}
        ${hint(zoom,t('Pinch','Pellizcá'),t('Zoom in or out','Acercar o alejar'))}
      </div>` : ''}`
  }
  function show(visible) {
    if (visible === opened()) return
    panel.hidden = !visible
    help.toggleAttribute('data-show', visible)
    if (!visible) {
      try { localStorage.setItem(seen,'1') } catch {}
      panel.replaceChildren()
    }
    describe()
  }
  function dismiss(e) {
    if (opened() && !help.contains(e.target)) show(false)
  }
  document.addEventListener('codex:opened', () => {
    try { if (localStorage.getItem(seen)) return } catch {}
    show(true)
  }, {once:true})
  document.addEventListener('codex:render', () => { if (opened()) show(false); else describe() })
  document.addEventListener('pointerdown', dismiss, {capture:true, passive:true})
  document.addEventListener('wheel', dismiss, {passive:true})
  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,textarea,select,dialog') ||
        root.hasAttribute('data-bound') || document.querySelector('dialog[open]')) return
    if (e.key === '?' || (opened() && e.key === 'Escape')) {
      e.preventDefault()
      e.stopImmediatePropagation()
      show(!opened())
    } else if (['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) show(false)
  }, true)
  window.addEventListener('resize', describe)
  new MutationObserver(describe).observe(root,{attributes:true,attributeFilter:['data-lit','data-phone']})
  // A touch on a control must not be interpreted again as a tap on the leaf.
  help.addEventListener('pointerdown',e=>e.stopPropagation())
  toggle.addEventListener('click',()=>show(!opened()))
  describe()
  return {
    connect(turn) {
      for (const btn of [prev,next]) {
        const step = () => {
          show(false)
          turn(Number(btn.dataset.leaf))
        }
        // A touch immediately after a swipe can have pointerup but no synthetic
        // click. Handle it here, leaving mouse, keyboard and assistive clicks intact.
        let start, touched = -Infinity
        btn.addEventListener('pointerdown', e => {
          start = e.pointerType === 'touch' && e.isPrimary ? e : null
        })
        btn.addEventListener('pointercancel', () => { start = null })
        btn.addEventListener('pointerup', e => {
          const down = start
          start = null
          if (!down || e.pointerId !== down.pointerId || btn.disabled) return
          touched = performance.now()
          if (Math.hypot(e.clientX-down.clientX, e.clientY-down.clientY) * (visualViewport?.scale || 1) < 18) step()
        })
        btn.addEventListener('click', e => {
          if (e.detail && performance.now()-touched < 700) return
          step()
        })
      }
    },
    edges(first,last,waiting) {
      if (prev.disabled!==first) prev.disabled=first
      if (next.disabled!==last) next.disabled=last
      if (waiting) {
        if (help.dataset.waiting !== String(waiting)) help.dataset.waiting = waiting
      } else if (help.hasAttribute('data-waiting')) delete help.dataset.waiting
    }
  }
}

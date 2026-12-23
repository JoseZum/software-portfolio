// La mirada del lector: de la página a la ventana y de la ventana al valle.
// Une el cuarto (ventana.js) con el motor del códice (book3d.js), que sólo conoce los ganchos que devuelve crearMirada.
import { ZI, ZW, OUT, INN, Y0, BISAGRA } from './luz.js'
import { crearSonido, callado } from './sonido.js'

const LIBRO = 0, MESA = 1, VALLE = 2, NOMBRE = ['libro', 'mesa', 'valle']
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const ojiva = (x, y, [w, s, k]) => Math.max((x = Math.abs(x), y < s ? x - w : Math.hypot(x + k, y - s) - (w + k)), Y0 - y)

// Pedir una extensión o el nombre de la tarjeta espera a todo sombreador ya encolado (1.2 s en la Iris): se pregunta antes del primero.
export function preguntar(gl) {
  for (const x of ['EXT_color_buffer_float', 'EXT_color_buffer_half_float', 'EXT_disjoint_timer_query_webgl2']) gl.getExtension(x)
  const i = gl.getExtension('WEBGL_debug_renderer_info'); return i ? gl.getParameter(i.UNMASKED_RENDERER_WEBGL) : ''
}

export function crearMirada({ gl, M, L, wake, view, book, tarjeta, portada, ocupado, soltar }) {
  const root = document.documentElement, q = new URLSearchParams(location.search), t = (en, es) => root.lang === 'es' ? es : en
  let V = null, e = { m: 0, meta: 0, lista: false }, vista = null, umbral = root.dataset.mirada === 'reloj', cuadros = 0, costo = 0, muestras = 0, lento = 1, fina = 1, intentos = 3
  const reloj = gl.getExtension('EXT_disjoint_timer_query_webgl2'), medidas = []
  // Los sombreadores del libro ya declaran la ventana: cada unidad necesita una textura del tipo correcto aunque el cuarto no haya llegado.
  const nada = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, nada); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
  const nadie = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, nadie); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 1, 1)
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)

  async function cargar() {
    const { crearVentana } = await import('./ventana.js')
    V = crearVentana({ gl, M, wake, L, hora: q.get('hora') || 'prima' }); e = V.estado
    if (umbral || q.has('m')) { e.m = e.meta = +q.get('m'); e.asoma = 1; nombrar() }
    if (q.has('abierta')) { e.abierta = +q.get('abierta'); for (const h of e.hojas) h.a = e.abierta }
    // Una tarjeta integrada empieza con menos pasos en la niebla; las demás bajan sólo si hace falta.
    if (/Intel|Iris|UHD|Radeon\(TM\) Graphics/i.test(tarjeta)) V.valle.calidad(fina = 0)
    await V.lista; wake()
    // Detrás del reloj se espera también la placa fina, y el cuarto se dibuja un instante: ahí la tarjeta termina de preparar sus sombreadores.
    if (umbral) await V.fina
    if (umbral) await alzar(3)
    if (umbral) { e.m = e.meta = LIBRO; nombrar(); wake(); llego(true) }
  }
  async function alzar(n) { e.m = e.meta = MESA; nombrar(); for (const hasta = cuadros + n; umbral && cuadros < hasta;) { wake(); await new Promise(requestAnimationFrame) } }
  function fallar(error) { console.warn('La ventana no se pudo abrir', error); V = null; e = { m: 0, meta: 0, lista: false }; umbral = false; nombrar(); nav.remove(); llego?.(false); wake() }

  // La entrada: el cuarto espera detrás del reloj de papel mientras se imprime el libro (binding.js). A mediodía el decorado sube como un telón
  // y la ventana se abre sola. Si no llegó, queda la tapa de siempre.
  let llego
  const luego = () => (window.requestIdleCallback || setTimeout)(() => cargar().catch(fallar), { timeout: 4000 })
  if (umbral) {
    portada.room = { ready: new Promise((r) => { llego = r }), async enter(telon) { await alzar(2); umbral = false; if (!q.has('abierta')) e.espera = 1.2; await telon() } }
    portada.signal.addEventListener('abort', () => { if (umbral) { umbral = false; e.m = e.meta = LIBRO; nombrar(); wake() } })      // pidieron un capítulo antes de tiempo
    setTimeout(() => umbral && !e.lista && fallar('tardó demasiado'), 60000)
  }
  if (umbral || q.has('m')) cargar().catch(fallar)
  // Al entrar por un capítulo el cuarto espera a que se levante la tapa y la página ya se lea.
  else if (portada && !portada.signal.aborted) portada.signal.addEventListener('abort', luego, { once: true })
  else luego()

  // Rótulos: botones de verdad, legibles por teclado y lector de pantalla, escritos sobre la escena.
  const nav = Object.assign(document.createElement('nav'), { id: 'mirada' }); document.body.append(nav)
  const ARCO = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M5 21V11C5 6.500 8.600 3.800 12 2c3.400 1.800 7 4.500 7 9v10Z"/><path d="M12 2v19M5 12.500h14"/></svg>'
  function nombrar() {
    const n = e.meta; root.dataset.mirada = NOMBRE[n]; document.body.style.cursor = ''
    nav.setAttribute('aria-label', t('View', 'Vista'))
    nav.innerHTML = n === LIBRO ? `<button data-ir="1" class="alzar" title="${t('Look up at the window', 'Alzar la vista a la ventana')}" aria-label="${t('Look up at the window', 'Alzar la vista a la ventana')}">${ARCO}</button>`
      : n === MESA ? `<button data-ir="0">${t('Read the book', 'Leer el libro')}</button><span aria-hidden="true">✦</span><button data-ir="2">${t('Look out', 'Asomarse')}</button>`
        : `<button data-ir="1">${t('Back to the desk', 'Volver a la mesa')}</button><span aria-hidden="true">✦</span><button data-hojas>${e.abierta ? t('Close the window', 'Cerrar la ventana') : t('Open the window', 'Abrir la ventana')}</button>`
    if (n && V) { const c = CASTILLO[V.castillo]; nav.insertAdjacentHTML('beforeend', `<span aria-hidden="true">✦</span><button data-castillo title="${t('Next castle (C)', 'Otro castillo (C)')}">${t(...c)}</button>`) }
    if (n && V) { const [en, es] = V.horas[e.nombreHora].nombre; nav.insertAdjacentHTML('beforeend', `<span aria-hidden="true">✦</span><button data-hora title="${t('Let the hours pass', 'Dejar pasar las horas')}" aria-label="${t(`Hour: ${en}. Go to the next hour`, `Hora: ${es}. Pasar a la siguiente`)}">${t(en, es)}</button>`) }
  }
  nombrar(); document.addEventListener('codex:render', nombrar)
  const CASTILLO = { corvin: ['Corvin, Romania', 'Corvin, Rumania'], khotyn: ['Khotyn, Ukraine', 'Jotín, Ucrania'], tarasp: ['Tarasp, Switzerland', 'Tarasp, Suiza'], vianden: ['Vianden, Luxembourg', 'Vianden, Luxemburgo'], fenis: ['Fénis, Italy', 'Fénis, Italia'], pernstejn: ['Pernštejn, Czechia', 'Pernštejn, Chequia'], calascio: ['Rocca Calascio, Italy', 'Rocca Calascio, Italia'], haut: ['Haut-Kœnigsbourg, France', 'Haut-Kœnigsbourg, Francia'], '': ['the previous one', 'el anterior'] }
  const mostrar = () => { nav.dataset.vivo = ''; clearTimeout(olvido); olvido = setTimeout(() => delete nav.dataset.vivo, 3500) }
  const otroCastillo = (paso) => V.otroCastillo(paso).then(() => { nombrar(); mostrar() }, (x) => console.info('castillo sin placas', x.message))
  nav.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; ev.stopPropagation(); const cual = Object.keys(b.dataset)[0]; if (cual === 'hojas') hojas(); else if (cual === 'hora') otraHora(); else if (cual === 'castillo') otroCastillo(1); else ir(+b.dataset.ir); nav.querySelector(`[data-${cual}]`)?.focus({ preventScroll: true }) })

  function ir(n) {
    if (!e.lista || n === e.meta || ocupado()) return false
    soltar(); view.tzoom = 1; view.tfocus = [0, 0]; e.meta = n; baja = n === LIBRO; quieto = performance.now() + 750; impulso = 0
    if (n && !e.abierta && !(e.espera > 0) && !cerrada) e.espera = .9
    nombrar(); wake(); return true
  }
  let cerrada = false, rotulada = 0, impulso = 0, quieto = 0, olvido = 0, baja = false
  function hojas() { e.espera = 0; e.abierta = e.abierta ? 0 : 1; cerrada = !e.abierta; nombrar(); wake() }

  // Las horas canónicas en su orden; sólo las que ya tienen sus placas.
  function otraHora(paso = 1) { const o = V.ORDEN, i = o.indexOf(e.nombreHora), n = o[(i + paso + o.length) % o.length]; V.cambiarHora(n).then((si) => { if (si) { nombrar(); mostrar(); sonido.campana() } }, (x) => console.info('hora sin placas', x.message)) }
  // Qué hay bajo la mano, en metros del cuarto.
  function bajo(cx, cy) {
    if (!vista) return ''
    const s = V.S(), nx = cx / innerWidth * 2 - 1, ny = 1 - cy / innerHeight * 2, f = M.apply(vista.inv, [nx, ny, 1]).map((v, i, a) => v / a[3] / s), o = vista.eye.map((v) => v / s), d = o.map((v, i) => f[i] - v)
    const en = (eje, v) => { const k = (v - o[eje]) / d[eje]; return k > 0 ? o.map((a, i) => a + d[i] * k) : null }
    const p = en(1, .04), ll = V.g.llama, al = (ll[2] - o[2]) / d[2]
    if (al > 0 && Math.hypot(o[0] + d[0] * al - ll[0], o[1] + d[1] * al - ll[1] + .05) < .075) return 'vela'
    if (p && Math.abs(p[0]) < .31 && p[2] > -.23 && p[2] < .26) return 'libro'
    for (const i of [0, 1]) {
      const [c, sn] = V.giro(i), l = i ? 1 : -1, D = [-l * c, sn], N = [D[1], -D[0]], H = [l * BISAGRA, ZW], den = d[0] * N[0] + d[2] * N[1], k = ((H[0] - o[0]) * N[0] + (H[1] - o[2]) * N[1]) / den
      if (!(k > 0)) continue; const x = o[0] + d[0] * k - H[0], z = o[2] + d[2] * k - H[1], a = x * D[0] + z * D[1]
      if (a > 0 && a < BISAGRA && ojiva(a - BISAGRA, o[1] + d[1] * k, OUT) < 0) return 'hoja'
    }
    const w = en(2, ZW), i = o[2] > ZI ? en(2, ZI) : null
    return w && ojiva(w[0], w[1], OUT) < 0 && (!i || ojiva(i[0], i[1], INN) < 0) ? 'vano' : ''
  }

  // El sonido obedece al mismo interruptor que las páginas del códice, y sólo despierta con un gesto.
  const sonido = crearSonido(callado)
  for (const g of ['pointerdown', 'keydown']) addEventListener(g, () => e.meta && sonido.abrir(), { capture: true })
  let abajo = null
  addEventListener('pointerdown', (ev) => { abajo = e.meta && !ev.target.closest?.('button,a,dialog,input') && !ocupado() && ev.button === 0 ? [ev.clientX, ev.clientY] : null })
  addEventListener('pointerup', (ev) => {
    if (!abajo || !e.meta || Math.hypot(ev.clientX - abajo[0], ev.clientY - abajo[1]) > 8) return; abajo = null
    const c = bajo(ev.clientX, ev.clientY)
    if (c === 'vela') { e.vela0 = e.vela0 ? 0 : 1; wake() } else if (c === 'hoja') hojas(); else if (c === 'libro') ir(LIBRO); else if (c === 'vano' && e.meta === MESA) ir(VALLE)
  })
  addEventListener('pointermove', (ev) => { if (e.meta && e.lista && !ocupado()) { document.body.style.cursor = bajo(ev.clientX, ev.clientY) ? 'pointer' : ''; mostrar() } }, { passive: true })
  addEventListener('keydown', (ev) => {
    if (!e.lista || ocupado() || ev.ctrlKey || ev.altKey || ev.metaKey || ev.shiftKey || ev.target.closest?.('input,textarea,select,dialog')) return
    const n = e.meta, k = ev.key
    if (k === 'ArrowUp' && n < VALLE) ir(n + 1); else if (k === 'ArrowDown' && n) ir(n - 1); else if (k === 'Escape' && n) ir(n - 1); else if (n && (k === 'h' || k === 'H')) otraHora(); else if (n && (k === 'c' || k === 'C')) otroCastillo(1); else if (k === 'Enter' && n && !ev.target.closest?.('button,a')) ir(LIBRO); else return
    ev.preventDefault(); ev.stopImmediatePropagation()
  }, { capture: true })
  // Quien llega con el tabulador a un enlace del libro quiere leerlo.
  book.addEventListener('focusin', (ev) => { if (e.meta && ev.target.matches(':focus-visible')) ir(LIBRO) })

  return {
    get activa() { return e.lista && (e.m > .02 || e.meta > 0) },
    get estado() { return e }, get cuarto() { return V }, ir, hojas,
    // Todo lo del cuarto que cambia la luz de la mesa mientras se lee: con otro sello, el libro se vuelve a iluminar entero.
    get sello() { return V && e.lista ? V.sello : '' },
    camara(c) { return V && e.lista ? V.camara(c) : null },
    lampara(...luz) { return V && e.lista ? V.lampara(...luz) : null },
    paso(dt, puntero) {
      if (!V || !e.lista) return false
      const vivo = V.paso(dt, puntero); if (e.abierta !== rotulada) { rotulada = e.abierta; nombrar() } sonido.aire(e.m < .02 ? 0 : (.012 + .085 * (e.hojas[0].a + e.hojas[1].a) / 2 * (.45 + .55 * clamp(e.m - 1, 0, 1))) * Math.min(1, e.m)); if (e.m < .03 && !e.meta && baja) { baja = false; document.dispatchEvent(new Event('codex:opened')) }   // al llegar al libro por primera vez, su guía
      return vivo
    },
    dibujar(VP, inv, eye, W, H) { if (V && e.lista) { vista = { VP, inv, eye, W, H }; const c = reloj && medidas.length < 3 && gl.createQuery(); if (c) gl.beginQuery(reloj.TIME_ELAPSED_EXT, c); V.dibujar(VP, inv, eye, W, H); if (c) { gl.endQuery(reloj.TIME_ELAPSED_EXT); medidas.push(c) } if (++cuadros > 12 && !umbral) window.listo = true } else window.listo = !umbral && !q.has('m') },
    iluminar(u, piso) {
      if (!u.uSombra) return
      if (V && e.lista) return V.iluminar(u, piso)
      gl.uniform1f(u.uVent, 0); gl.uniform1f(u.uPiso, 0); gl.uniform1f(u.uVidrio, 0); gl.uniform1f(u.uEscala, L.W / .56)
      for (const [i, n, x] of [[14, 'uLuzC', nada], [15, 'uHog', nada], [6, 'uSombra', nadie]]) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(u[n], i) }
    },
    // Sólo para medir: milisegundos de GPU por cuadro del cuarto entero, esperando a que termine de verdad.
    medir(n = 20) { const px = new Uint8Array(4), f = () => { V.dibujar(vista.VP, vista.inv, vista.eye, vista.W, vista.H); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px) }; f(); const t0 = performance.now(); for (let i = 0; i < n; i++) f(); return +((performance.now() - t0) / n).toFixed(2) },
    // La rueda es acercarse o alejarse: alejarse de la página alza la vista; acercarse baja a lo que se señala.
    rueda(ev) {
      if (!e.lista || ocupado()) return false
      const n = e.meta, d = clamp(ev.deltaY * (ev.deltaMode ? 30 : 1), -140, 140)
      if (n === LIBRO && !(d > 0 && view.tzoom > .999)) { impulso = 0; return false }
      ev.preventDefault(); const ahora = performance.now(); if (ahora < quieto) { quieto = Math.max(quieto, ahora + 120); return true }
      if (n === VALLE && d < 0) { impulso = 0; return true }      // ya no hay más adelante: sin zoom
      if (Math.sign(d) !== Math.sign(impulso)) impulso = 0; impulso += d
      if (Math.abs(impulso) > 180) { if (n === LIBRO) ir(MESA); else if (n === VALLE) ir(MESA); else ir(d > 0 || bajo(ev.clientX, ev.clientY) === 'libro' ? LIBRO : VALLE) }
      return true
    },
    // Con la escena quieta basta con 72 cuadros por segundo; el resto del tiempo la tarjeta descansa.
    saltar(dt) { return e.lista && e.m > .99 && Math.abs(e.m - e.meta) < .001 && dt < 12.5 },
    // Si dibujar el cuarto cuesta más de 19 ms baja la densidad del lienzo antes que la fluidez, y la recupera cuando vuelve a sobrar. La página siempre va entera.
    // Manda el reloj de la tarjeta: el intervalo entre cuadros mezcla la carga, el refresco de la pantalla y el ahorro de batería, y dejaba la Iris borrosa sin motivo.
    densidad(dt) {
      let ms = reloj ? 0 : dt * 1000      // Firefox y Safari no prestan ese reloj: queda el intervalo
      for (; medidas.length && gl.getQueryParameter(medidas[0], gl.QUERY_RESULT_AVAILABLE); gl.deleteQuery(medidas.shift())) if (!gl.getParameter(reloj.GPU_DISJOINT_EXT)) ms = gl.getQueryParameter(medidas[0], gl.QUERY_RESULT) / 1e6
      if (!e.lista || e.m < .05) { costo = muestras = 0; return e.m < .03 ? 1 : lento }
      if (ms) costo += (Math.min(ms, 30) - costo) / Math.min(++muestras, 40)
      if (muestras > 40 && (costo > 19 ? lento > .5 : costo < 12 && lento < 1 && intentos-- > 0)) {
        if (costo < 12) lento = Math.min(1, lento / .84); else if (fina) V.valle.calidad(fina = 0); else lento = Math.max(.5, lento * .84)
        costo = muestras = 0
      }
      return lento
    },
    get ritmo() { return { ms: +costo.toFixed(1), densidad: +lento.toFixed(2), niebla: fina, reloj: !!reloj } },
  }
}

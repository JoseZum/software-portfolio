// La ventana en el teléfono. El cuarto de verdad pesa 800 MB de texturas y un teléfono no puede con él: acá llega ya dibujado en
// tres planos (el valle, en el infinito; la mesa; el muro) y una cámara los mueve con la misma proyección con que se dibujaron.
// Hace de tapa del códice: ofrece lo mismo que bindCover (binding.js). Al bajar al libro, el motor (book3d.js) dibuja desde esta cámara.
// Las capas salen de la demo con Ventana-Taller/movil: un cuadro de 1600 x 2800 px visto con el ojo a 68 cm de alto.
import { crearSonido, callado } from './sonido.js'
import { horas, ORDEN } from './horas.js'
import { onGesture } from '../music.js'

const CARPETA = 'art/ventana/telefono/', FOCAL = 1954, CENTRO = [800, 1400], OJO = [0, .68, 1.46], CABEZA = 3.4 * Math.PI / 180
const TABLA = .04, MURO = -.47, HASTA_MURO = 1.93, COSTURA = 1932      // metros: el alto de la mesa y dónde está el muro; px: la línea en que se tocan
const CASTILLOS = { vianden: { nombre: ['Vianden, Luxembourg', 'Vianden, Luxemburgo'], fino: [850, 1160, 460, 260] }, khotyn: { nombre: ['Khotyn, Ukraine', 'Jotín, Ucrania'], fino: [800, 1190, 520, 260] } }
const ARCO = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M5 21V11C5 6.500 8.600 3.800 12 2c3.400 1.800 7 4.500 7 9v10Z"/><path d="M12 2v19M5 12.500h14"/></svg>'
const HEVC = !!document.createElement('video').canPlayType('video/mp4; codecs="hvc1.1.6.L150.90"')

const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mezcla = (a, b, k) => a + (b - a) * k, espera = (ms) => new Promise((r) => setTimeout(r, ms))
const suave = (k) => (k = clamp(k, 0, 1), k * k * k * (k * (k * 6 - 15) + 10))
const por = (a, b) => a.map((f) => [0, 1, 2].map((j) => f[0] * b[0][j] + f[1] * b[1][j] + f[2] * b[2][j]))
const inversa = ([[a, b, c], [d, e, f], [g, h, i]]) => { const A = e * i - f * h, B = f * g - d * i, C = d * h - e * g, D = a * A + b * B + c * C; return [[A, c * h - b * i, b * f - c * e], [B, a * i - c * g, c * d - a * f], [C, b * g - a * h, a * e - b * d]].map((r) => r.map((v) => v / D)) }

// Una cámara es { ojo (metros), baja (cuánto inclina la cabeza), f (focal) y c (centro), en px de pantalla }. Sus tres filas llevan un punto del cuarto a la pantalla.
const filas = ({ ojo, baja, f, c }) => { const s = Math.sin(baja), k = Math.cos(baja); return [[f, -s * c[0], -k * c[0]], [0, -f * k - s * c[1], f * s - k * c[1]], [0, -s, -k]].map((m) => [...m, -(m[0] * ojo[0] + m[1] * ojo[1] + m[2] * ojo[2])]) }
const PLANO = { valle: (m) => [m[0], m[1], m[2]], mesa: (m) => [m[0], m[2], m[1] * TABLA + m[3]], muro: (m) => [m[0], m[1], m[2] * MURO + m[3]] }
const CERO = Object.fromEntries(Object.entries(PLANO).map(([n, p]) => [n, inversa(filas({ ojo: OJO, baja: CABEZA, f: FOCAL, c: CENTRO }).map(p))]))
export function lamina(cam, n) { const h = por(filas(cam).map(PLANO[n]), CERO[n]), v = (i, j) => h[i][j] / h[2][2]; return [v(0, 0), v(1, 0), 0, v(2, 0), v(0, 1), v(1, 1), 0, v(2, 1), 0, 0, 1, 0, v(0, 2), v(1, 2), 0, 1] }

// De la mesa al libro: el ojo sube girando alrededor de la página mientras la cabeza baja, y al final se acerca.
export function entre(A, B, u) {
  const g = suave(u / .88), z = suave((u - .1) / .9), polar = ({ ojo }) => [Math.hypot(ojo[1], ojo[2]), Math.atan2(ojo[1], ojo[2])], [ra, qa] = polar(A), [rb, qb] = polar(B), r = mezcla(ra, rb, g), a = mezcla(qa, qb, g)
  return { ojo: [mezcla(A.ojo[0], B.ojo[0], z), r * Math.sin(a), r * Math.cos(a)], baja: mezcla(A.baja, B.baja, g), f: A.f ** (1 - z) * B.f ** z, c: A.c.map((v, i) => mezcla(v, B.c[i], z)) }
}
// La misma cámara en la matriz que usa el motor, cuyas unidades son S por metro.
function matriz({ ojo, baja, f, c }, S) {
  const w = innerWidth, h = innerHeight, s = Math.sin(baja), k = Math.cos(baja), e = ojo.map((v) => v * S), n = .06 * S, l = 9 * S
  const X = [1, 0, 0, -e[0]], Y = [0, k, -s, s * e[2] - k * e[1]], Z = [0, -s, -k, s * e[1] + k * e[2]]
  return [[0, 1, 2, 3].flatMap((j) => [2 * f / w * X[j] + (2 * c[0] / w - 1) * Z[j], 2 * f / h * Y[j] + (1 - 2 * c[1] / h) * Z[j], (l + n) / (l - n) * Z[j] - (j === 3 ? 2 * l * n / (l - n) : 0), Z[j]]), e]
}
// Mover la cabeza con el muro quieto: el valle corre detrás del arco y la mesa por delante.
const mover = (c, [x, y]) => ({ ...c, ojo: [c.ojo[0] + x, c.ojo[1] + y, c.ojo[2]], c: [c.c[0] + c.f * x / HASTA_MURO, c.c[1] - c.f * y / HASTA_MURO] })

export function bolsillo(book, prepareEdition) {
  const root = document.documentElement, q = new URLSearchParams(location.search), t = (en, es) => root.lang === 'es' ? es : en
  const calma = matchMedia('(prefers-reduced-motion: reduce)'), control = new AbortController(), { signal } = control
  const crear = (tag, clase, padre, mas) => { const e = Object.assign(document.createElement(tag), { className: clase }, mas); padre?.append(e); return e }
  const zoom = () => root.style.setProperty('--phone-zoom', 1 / (visualViewport?.scale || 1)); zoom()
  document.getElementById('front-cover')?.remove(); book.inert = true
  const caja = crear('div', '', document.body, { id: 'bolsillo' }), corte = crear('div', 'corte', caja), planos = {}
  for (const n of ['valle', 'mesa', 'muro']) planos[n] = crear('div', 'plano ' + n, n === 'valle' ? corte : caja)
  const velo = crear('div', 'velo', caja), nav = crear('nav', '', caja)
  const boton = (clase, padre, hacer) => { const b = crear('button', clase, padre, { type: 'button' }); b.addEventListener('click', hacer); return b }
  const bLibro = boton('lleva', nav, () => abrir()), bMesa = boton('lleva', nav, () => ir('mesa')), renglon = crear('div', '', nav)
  const bValle = boton('', renglon, () => ir('valle')), bCastillo = boton('', renglon, () => otroCastillo()); crear('span', '', renglon, { textContent: '✦', ariaHidden: 'true' }); const bHora = boton('', renglon, () => otraHora())
  const alzar = boton('', document.body, () => subir()); alzar.id = 'alzar'

  let hora = horas[q.get('hora')] ? q.get('hora') : 'prima', castillo = CASTILLOS[q.get('castillo')] ? q.get('castillo') : 'vianden'
  let aqui = 'mesa', viaje = null, cam, destino = null, motor = null, escena = null, listo = false, pedido = false, entro = false, parte = 0, dormido = null, olvido = 0

  // Rótulos -------------------------------------------------------------------------------------
  function rotular() {
    const mesa = aqui === 'mesa'; root.dataset.bolsillo = aqui
    bLibro.hidden = bValle.hidden = !mesa; bMesa.hidden = bCastillo.hidden = mesa; bLibro.toggleAttribute('data-listo', listo)
    bLibro.textContent = listo ? t('Open the book', 'Abrir el libro') : (pedido ? t('Opening as soon as it is ready', 'Se abre apenas esté listo') : t('Preparing the book', 'Preparando el libro')) + ` ${Math.floor(parte * 100)}\u202f%`
    bMesa.textContent = t('Back to the desk', 'Volver a la mesa'); bValle.textContent = t('Look out', 'Asomarse'); bCastillo.textContent = t(...CASTILLOS[castillo].nombre)
    const [en, es] = horas[hora].nombre; bHora.textContent = t(en, es); bHora.setAttribute('aria-label', t(`Hour: ${en}. Go to the next hour`, `Hora: ${es}. Pasar a la siguiente`))
    alzar.innerHTML = ARCO + `<span>${t('The window', 'La ventana')}</span>`; asomar()
  }
  // Asomado, los rótulos se apartan solos para dejar ver el valle; un toque los trae.
  const asomar = () => { nav.dataset.vivo = ''; clearTimeout(olvido); if (aqui === 'valle') olvido = setTimeout(() => delete nav.dataset.vivo, 4200) }
  document.addEventListener('codex:render', rotular)
  const avance = (p) => { if (p > parte) { parte = p; if (!listo) rotular() } }

  // Lo que se ve --------------------------------------------------------------------------------
  const dibujo = (n) => { const i = new Image(); i.alt = ''; i.draggable = false; i.fetchPriority = 'high'; i.src = CARPETA + n + '.webp'; return i.decode().then(() => i) }
  // El clip entero en la mano antes de rodar: da la vuelta sin volver a la red, y un iPhone no lo pide a pedazos.
  async function clip(n, mas, pedido) {
    const trae = async (cola, pide = fetch(CARPETA + n + cola + '.mp4')) => { const r = await pide; if (!r.ok) throw Error(r.status); return URL.createObjectURL(await r.blob()) }
    const v = Object.assign(document.createElement('video'), { muted: true, playsInline: true, disableRemotePlayback: true, ...mas }); v.src = await trae(HEVC ? '' : '_a', pedido)
    if (HEVC) v.addEventListener('error', async () => { v.src = await trae('_a'); rodar(v) }, { once: true })
    return v
  }
  // Con ahorro de batería un iPhone no deja rodar nada hasta que lo tocan: mientras tanto queda el valle quieto.
  const rodar = (v) => v?.play().catch(() => { dormido = v }), tirar = (e) => { for (const v of e.matches('video') ? [e] : e.querySelectorAll('video')) { v.pause(); URL.revokeObjectURL(v.src); v.removeAttribute('src'); v.load() } e.remove() }
  async function traer(c, h) {
    const [muro, mesa, lejos] = await Promise.all(['muro_' + h, 'mesa_' + h, c + '_' + h].map(dibujo)), valle = crear('div', 'paraje'), hondo = lejos.cloneNode(); hondo.className = 'hondo'; valle.append(hondo, lejos)
    const video = clip(c + '_' + h, { loop: true }).then((v) => { lejos.after(v); return v }, () => null)
    dibujo(c + '_' + h + '_fino').then((f) => { const [x, y, w, a] = CASTILLOS[c].fino; Object.assign(f.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: a + 'px' }); valle.append(f) }, () => {})
    return { h, valle, mesa, muro, video }
  }
  // Pasar de una luz a otra sobre la misma piedra: lo nuevo aparece encima y sólo entonces se va lo de abajo.
  function poner(e, dura) {
    const antes = escena; escena = e
    for (const n of ['valle', 'mesa', 'muro']) {
      if (antes && n !== 'valle' && antes.h === e.h) { e[n] = antes[n]; continue }
      planos[n].append(e[n]); if (!antes) continue
      e[n].animate({ opacity: [0, 1] }, { duration: dura * .65, easing: 'ease-in-out', fill: 'backwards' })
      antes[n].animate({ opacity: [1, 0] }, { delay: dura * .65, duration: dura * .35, fill: 'both' }).finished.then(() => tirar(antes[n]))
    }
  }
  let turno = 0
  async function cambiar(c, h, dura) {
    const mio = ++turno; castillo = c; hora = h; rotular()
    try { const e = await traer(c, h); if (mio !== turno || aqui === 'libro') return tirar(e.valle); poner(e, calma.matches ? 300 : dura); rodar(await e.video) } catch (x) { console.warn('Esa hora no llegó', x) }
  }
  const otraHora = () => { cambiar(castillo, ORDEN[(ORDEN.indexOf(hora) + 1) % ORDEN.length], 4200); sonido.campana() }
  const otroCastillo = () => cambiar(castillo === 'vianden' ? 'khotyn' : 'vianden', hora, 1800)

  // El sonido obedece al mismo interruptor que las páginas, y sólo despierta con un toque.
  const sonido = crearSonido(callado), brisa = () => sonido.aire({ mesa: .05, valle: .1, libro: 0 }[aqui])
  onGesture(() => { if (aqui === 'libro') return; sonido.abrir(); brisa(); if (dormido) { const v = dormido; dormido = null; rodar(v) } })
  document.addEventListener('visibilitychange', () => { if (!document.hidden && aqui !== 'libro') for (const v of caja.querySelectorAll('video')) if (v.loop || !v.ended) rodar(v) })

  // La cámara -----------------------------------------------------------------------------------
  let cabeza = [0, 0], quiere = [0, 0], mira = [0, 0], busca = [0, 0], ultimo = 0, raf = 0, desde = 0
  // El arco entero y el libro, con sitio para los rótulos; acostado, sólo cabe la ventana.
  function encuadre() {
    const w = innerWidth, h = innerHeight, k = Math.max(h / 2800, w / 1560, Math.min(w / 1238, h / 1960)), alto = h / k, y = clamp(w > h ? 1290 - alto / 2 : 444 - (alto - 2108) * .62, 0, 2800 - alto)
    return { ojo: OJO, baja: CABEZA, f: k * FOCAL, c: [w / 2, (CENTRO[1] - y) * k], y, k }
  }
  const cerca = () => Math.max(innerHeight / 1500, innerWidth / 720), ceñir = ([x, y]) => { const k = cerca(), a = innerWidth / k / 2, b = innerHeight / k / 2; return [clamp(x, a + 26, 1574 - a), clamp(y, 16 + b, 1950 - b)] }      // el margen es del vaivén
  const asomado = () => { const k = cerca(), [x, y] = ceñir(mira); return { ojo: [0, .74, -.3], baja: CABEZA, f: k * FOCAL, c: [(CENTRO[0] - x) * k + innerWidth / 2, (CENTRO[1] - y) * k + innerHeight / 2] } }
  const parada = () => { const [x, y] = respira(); return aqui === 'valle' ? mover(asomado(), [x, y]) : mover(encuadre(), [cabeza[0] + x, cabeza[1] + y]) }
  function pintar(opaca = 1, mesa = 1) {
    // Más abajo de la línea en que el muro toca la mesa ya no hay valle: ahí está el libro.
    const [, a, b] = filas(cam), y = (a[1] * TABLA + a[2] * MURO + a[3]) / (b[1] * TABLA + b[2] * MURO + b[3]), cerquita = clamp((cam.ojo[2] - MURO - .2) / .25, 0, 1)
    corte.style.height = clamp(y + 2, 0, innerHeight * 2) + 'px'
    for (const n in planos) { const o = n === 'mesa' ? mesa * cerquita : n === 'muro' ? opaca * cerquita : opaca, s = planos[n].style; s.visibility = o ? '' : 'hidden'; if (o) { s.opacity = o; s.transform = `matrix3d(${lamina(cam, n)})` } }
    velo.style.opacity = opaca
  }
  // El vaivén de quien está de pie y respira: arranca quieto cada vez que se llega a un sitio. Va tan despacio que un tropiezo del lector no se le nota.
  // (Con animate() Chrome dejaba a veces de pintar las láminas al volver del libro.)
  const respira = () => { if (calma.matches || !desde) return [0, 0]; const a = 2 * Math.PI * (performance.now() - desde) / 27000; return [.017 * (Math.sin(a) - .5 * Math.sin(2 * a)), .006 * (1 - Math.cos(2 * a))] }
  const mecer = () => { desde = performance.now(); pedir() }
  function paso() {
    const ahora = performance.now(), dt = Math.min(.05, (ahora - ultimo) / 1000); ultimo = ahora
    if (viaje) {
      if (viaje.libro && !destino && ahora - viaje.nace < 700) return true      // el motor dice adónde llegar en su primer cuadro
      viaje.t0 ??= ahora; const u = Math.min(1, (ahora - viaje.t0) / viaje.dura); viaje.en(u)
      if (u === 1) { const { fin } = viaje; viaje = null; fin() }
      return true
    }
    if (aqui === 'libro') return false
    const v = aqui === 'valle' ? mira : cabeza, m = aqui === 'valle' ? busca : quiere, k = 1 - Math.exp(-dt * (dedo || aqui === 'valle' ? 11 : 3)); let vivo = false
    for (const i of [0, 1]) { const d = m[i] - v[i]; if (Math.abs(d) > (aqui === 'valle' ? .2 : 1e-4)) { v[i] += d * k; vivo = true } }
    cam = parada(); pintar(); return vivo || (!!desde && !calma.matches)
  }
  const latir = () => { raf = 0; if (paso()) pedir() }, pedir = () => { raf ||= requestAnimationFrame(latir); if (viaje?.libro) motor?.wake() }
  const viajar = (o) => { ultimo = performance.now(); caja.dataset.viaje = ''; return new Promise((fin) => { viaje = { nace: ultimo, ...o, fin: () => { delete caja.dataset.viaje; rotular(); fin() } }; pedir() }) }

  async function ir(n) {
    if (viaje || n === aqui || !entro) return
    const A = cam = parada(); desde = 0; if (n === 'valle') { mira = ceñir([1010, 1308 - innerHeight / cerca() * .1]); busca = [...mira]; pedido = false } else cabeza = quiere = [0, 0]
    aqui = n; brisa(); const B = parada()
    await viajar({ dura: calma.matches ? 1 : 1500, en(u) { const g = suave(u), a = suave(n === 'valle' ? u * 1.12 : (u - .1) * 1.12); cam = { ojo: A.ojo.map((v, i) => mezcla(v, B.ojo[i], g)), baja: CABEZA, f: A.f ** (1 - a) * B.f ** a, c: A.c.map((v, i) => mezcla(v, B.c[i], a)) }; pintar() } })
    mecer(); if (pedido && listo) bajar()
  }

  // Del cuarto al libro y de vuelta --------------------------------------------------------------
  function abrir() { if (aqui !== 'mesa') return; pedido = true; if (listo) bajar(); else rotular() }
  // La mesa dibujada se va primero y deja ver la del motor, que ya está en la misma postura; el muro sale por arriba.
  const enCaida = (A) => (u) => { const B = destino || A; cam = destino ? entre(A, B, u) : A; pintar(1 - suave((u - .33) / .24), 1 - suave((u - .03) / .3)); caja.dataset.abierta = '' }
  async function bajar() {
    if (viaje || aqui !== 'mesa' || !entro) return
    const A = parada(); desde = 0; aqui = 'libro'; brisa(); destino = null
    if (motor && root.hasAttribute('data-lit') && !calma.matches) await viajar({ libro: true, dura: 1750, en: enCaida(A) })
    else { caja.dataset.abierta = ''; await caja.animate({ opacity: [1, 0] }, { duration: 420, fill: 'forwards' }).finished.catch(() => {}) }
    llegar()
  }
  function llegar(directo) {
    const primera = !signal.aborted; viaje = null; aqui = 'libro'; pedido = false; rotular(); control.abort(); asentar()
    for (const k of ['bound', 'umbral', 'flowing']) delete root.dataset[k]
    for (const k of ['sky', 'binding', 'songbook']) delete root[k]
    document.getElementById('umbral')?.remove(); book.inert = false; caja.hidden = true; for (const a of caja.getAnimations()) a.cancel()
    // Mientras se lee, la memoria es del libro.
    turno++; escena = null; for (const n in planos) for (const e of [...planos[n].children]) tirar(e)
    if (!root.hasAttribute('data-lit')) alzar.remove()
    motor?.wake(); if (primera && !directo) document.dispatchEvent(new Event('codex:opened'))
  }
  async function subir() {
    if (viaje || aqui !== 'libro' || escena) return
    const mio = ++turno; let e; try { e = await traer(castillo, hora) } catch { return }
    if (mio !== turno) return; poner(e); rodar(await Promise.race([e.video, espera(500)]) || null); e.video.then(rodar)
    book.inert = true; root.dataset.bound = 'ventana'; destino = null; cabeza = quiere = [0, 0]; const A = encuadre(), cae = enCaida(A)
    if (calma.matches) { cam = A; pintar(); caja.hidden = false; await caja.animate({ opacity: [0, 1] }, { duration: 420 }).finished.catch(() => {}) }
    else await viajar({ libro: true, dura: 1750, en(u) { cae(1 - u); caja.hidden = false } })
    delete caja.dataset.abierta; aqui = 'mesa'; cam = parada(); pintar(); rotular(); mecer(); brisa()
  }
  addEventListener('hashchange', () => { if (aqui !== 'libro') llegar(true) })
  addEventListener('resize', () => { zoom(); if (!viaje && aqui !== 'libro') { cam = parada(); pintar() } })

  // La mano: arrastrar mueve la cabeza; tocar arriba asoma, tocar abajo abre el libro.
  let dedo = null
  caja.addEventListener('pointerdown', (e) => { if (e.isPrimary && !viaje && entro && !e.target.closest('button')) dedo = { x: e.clientX, y: e.clientY, t: e.timeStamp, lejos: 0, de: [...busca], v: [0, 0], ux: e.clientX, uy: e.clientY, ut: e.timeStamp } })
  caja.addEventListener('pointermove', (e) => {
    if (!dedo || !e.isPrimary || viaje) return; const x = e.clientX - dedo.x, y = e.clientY - dedo.y, dt = Math.max(1, e.timeStamp - dedo.ut); dedo.lejos = Math.max(dedo.lejos, Math.hypot(x, y))
    dedo.v = [mezcla(dedo.v[0], (e.clientX - dedo.ux) / dt, .4), mezcla(dedo.v[1], (e.clientY - dedo.uy) / dt, .4)]; dedo.ux = e.clientX; dedo.uy = e.clientY; dedo.ut = e.timeStamp
    if (aqui === 'valle') busca = ceñir([dedo.de[0] - x / cerca(), dedo.de[1] - y / cerca()]); else quiere = [clamp(x / innerWidth * .17, -.075, .075), clamp(-y / innerHeight * .1, -.012, .035)]
    pedir()
  })
  const suelta = (e) => {
    const d = dedo; if (!d || !e.isPrimary) return; dedo = null; quiere = [0, 0]; pedir(); if (e.type !== 'pointerup' || viaje) return
    if (d.lejos * (visualViewport?.scale || 1) > 9) { if (aqui === 'valle' && e.timeStamp - d.ut < 60) busca = ceñir([busca[0] - d.v[0] * 190 / cerca(), busca[1] - d.v[1] * 190 / cerca()]); return }
    if (aqui === 'valle') return 'vivo' in nav.dataset ? (delete nav.dataset.vivo, clearTimeout(olvido)) : asomar()
    const { y, k } = encuadre(); if (e.clientY / k + y > COSTURA + 30) abrir(); else ir('valle')
  }
  caja.addEventListener('pointerup', suelta); caja.addEventListener('pointercancel', suelta)

  // La entrada ----------------------------------------------------------------------------------
  // Una vela en lo oscuro mientras llega lo primero; después la ventana se abre sola y queda el valle.
  async function entrar() {
    const apertura = castillo === 'vianden' && hora === 'prima' && !calma.matches && !q.has('abierta') ? clip('apertura', {}, root.apertura).catch(() => null) : null, primera = traer(castillo, hora)
    root.sky = Promise.race([Promise.allSettled([apertura, primera]), espera(9000)])      // lo del libro se pide después
    primera.catch(() => {}); cam = parada(); pintar(); poner(await primera)
    let v = await Promise.race([apertura, espera(7000)]); if (v) { planos.muro.append(v); await v.play().catch(() => { tirar(v); v = null }) }
    root.dataset.umbral = 'abre'; setTimeout(() => { delete root.dataset.umbral; document.getElementById('umbral')?.remove() }, 1900)
    const valle = await Promise.race([escena.video, espera(v ? 9000 : 1500)])
    if (v) {
      for (let antes = -1, n = 0; !v.ended && v.currentTime < v.duration - .55 && n < 240; antes = v.currentTime) { n = v.currentTime === antes && !document.hidden ? n + 1 : 0; await new Promise(requestAnimationFrame) }
      rodar(valle); if (valle?.requestVideoFrameCallback) await Promise.race([new Promise((r) => valle.requestVideoFrameCallback(r)), espera(500)])
      await v.animate({ opacity: [1, 0] }, { duration: 500, fill: 'forwards' }).finished; tirar(v)
    } else { rodar(valle); escena.video.then((x) => x !== valle && rodar(x)) }
    entro = true; mecer(); pedir()
  }
  rotular(); cam = parada()
  const nightfall = Promise.race([entrar(), espera(30000)]).catch((x) => { console.warn('La ventana no llegó', x); pedido = entro = true; root.dataset.umbral ??= 'vela' })

  // Lo que el lector espera de una tapa ----------------------------------------------------------
  let asentar; const impreso = new Promise((r) => { asentar = r }), edition = prepareEdition(signal, avance).catch((x) => { console.warn('Could not preload the edition', x); return [] })
  async function loaded() {
    if (signal.aborted) return
    if (!root.hasAttribute('data-lit')) { root.dataset.flowing = ''; await Promise.allSettled([document.fonts.ready, ...[...book.querySelectorAll('img')].map((i) => i.decode())]) }
    asentar()
  }
  Promise.all([nightfall, impreso, edition, Promise.race([root.songbook, espera(60000)])]).then(() => { if (signal.aborted) return; listo = true; parte = 1; entro = true; rotular(); if (pedido && aqui === 'mesa') bajar() })
  return {
    loaded, edition, signal, nightfall, dawn: nightfall, imprint() {}, progress: (n, total) => avance(.64 + .35 * n / total),
    conectar(m) { motor = m }, paso,
    // Mientras se baja o se sube, el motor mira desde acá; en reposo sobre el libro manda su propia cámara.
    camara({ eye, at, fov }) {
      if (!viaje?.libro) return null
      const S = motor.L.W / .56, [, y, z] = eye.map((v, i) => v - at[i])
      destino = { ojo: eye.map((v) => v / S), baja: Math.atan2(y, z), f: innerHeight / 2 / Math.tan(fov / 2), c: [innerWidth / 2, innerHeight / 2] }
      if (viaje.t0 == null) paso()
      return matriz(cam, S)
    },
  }
}

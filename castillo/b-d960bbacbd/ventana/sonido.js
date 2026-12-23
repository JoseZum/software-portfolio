// Lo que se oye por la ventana: el aire del valle cuando está abierta y la campana lejana que da las horas.
// Todo se sintetiza aquí; no hay grabaciones que descargar ni licencias que acreditar.
const PARCIALES = [[.5, .34, 9], [1, .5, 6], [1.183, .46, 4.6], [1.506, .24, 3.2], [2, .5, 2.6], [2.514, .20, 1.7], [2.662, .18, 1.5], [3.011, .13, 1.2], [4.166, .08, .8]]
// Manda el botón de sonido del libro; si todavía no está en la página, lo que el lector eligió la última vez.
export const callado = () => { const b = document.getElementById('sound'); if (b) return b.getAttribute('aria-pressed') === 'false'; try { return JSON.parse(localStorage.getItem('codexMusic'))?.hushed === true } catch { return false } }
export function crearSonido(callado) {
  let ctx = null, viento = null, lejos = null, nivel = -1
  // Ruido pardo sin costura: el final se funde con lo que seguiría después del principio.
  function pardo(seg) {
    const n = ctx.sampleRate * seg | 0, k = ctx.sampleRate, b = ctx.createBuffer(2, n, ctx.sampleRate)
    for (let c = 0; c < 2; c++) { const d = new Float32Array(n + k), o = b.getChannelData(c); let v = 0; for (let i = 0; i < n + k; i++) d[i] = (v = (v + .02 * (Math.random() * 2 - 1)) / 1.02) * 3.5; for (let i = 0; i < n; i++) o[i] = i < k ? d[i] * Math.sqrt(i / k) + d[n + i] * Math.sqrt(1 - i / k) : d[i] }
    return b
  }
  function eco(seg) { const n = ctx.sampleRate * seg | 0, b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-6.5 * i / n) * Math.min(1, i / 900) } return b }
  const nodo = (t, p) => { const x = ctx['create' + t](); for (const k in p) if (x[k]?.setValueAtTime) x[k].value = p[k]; else x[k] = p[k]; return x }
  // Si algo del sonido falla, se queda en silencio: nunca detiene el dibujo.
  function abrir() { if (!ctx && !callado() && typeof AudioContext !== 'undefined') try { armar() } catch (x) { console.warn('La ventana quedó muda', x); viento = lejos = null } }
  function armar() {
    ctx = new AudioContext()
    const f = nodo('BufferSource', { buffer: pardo(11), loop: true }), silbo = nodo('BiquadFilter', { type: 'bandpass', frequency: 520, Q: .7 }), fondo = nodo('BiquadFilter', { type: 'lowpass', frequency: 240 }), sotano = nodo('BiquadFilter', { type: 'highpass', frequency: 120 }), poco = nodo('Gain', { gain: .5 }), a = nodo('Gain', { gain: 1.05 }), racha = nodo('Oscillator', { frequency: .073 }), cuanto = nodo('Gain', { gain: .62 }), racha2 = nodo('Oscillator', { frequency: .19 }), cuanto2 = nodo('Gain', { gain: 150 })
    viento = nodo('Gain', { gain: 0 }); f.connect(silbo).connect(a).connect(viento); f.connect(fondo).connect(sotano).connect(poco).connect(viento); viento.connect(ctx.destination); racha.connect(cuanto).connect(a.gain); racha2.connect(cuanto2).connect(silbo.frequency); f.start(); racha.start(); racha2.start()
    // La campana llega filtrada por un kilómetro de aire y el valle se la devuelve.
    lejos = nodo('BiquadFilter', { type: 'lowpass', frequency: 1500, Q: .3 }); const valle = nodo('Convolver', { buffer: eco(5) }), mojado = nodo('Gain', { gain: .55 }), vuelta = nodo('Delay', { delayTime: .84 }), menos = nodo('Gain', { gain: .22 })
    lejos.connect(ctx.destination); lejos.connect(valle).connect(mojado).connect(ctx.destination); lejos.connect(vuelta).connect(menos).connect(valle)
  }
  document.addEventListener('visibilitychange', () => ctx && (document.hidden ? ctx.suspend() : ctx.resume()))
  return {
    abrir,
    aire(v) { if (!viento) return; if (callado()) v = 0; if (Math.abs(v - nivel) < .003) return; nivel = v; viento.gain.setTargetAtTime(v, ctx.currentTime, .7) },
    campana(golpes = 3, fuerza = 1) {
      if (!lejos || callado()) return
      for (let g = 0; g < golpes; g++) {
        const t = ctx.currentTime + .15 + g * 2.9 + Math.random() * .06, base = 196
        for (const [r, amp, dura] of PARCIALES) for (const bat of r < 2.1 ? [-.35, .35] : [0]) {
          const o = nodo('Oscillator', { frequency: base * r + bat }), v = nodo('Gain', { gain: 0 }); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(amp * .085 * fuerza * (bat ? .5 : 1), t + .008); v.gain.exponentialRampToValueAtTime(1e-5, t + dura); o.connect(v).connect(lejos); o.start(t); o.stop(t + dura + .1)
        }
      }
    },
  }
}

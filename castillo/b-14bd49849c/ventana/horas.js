// Las horas canónicas. Cada una nombra sus placas (sol, cielo) y la luz que las tiñe; el sombreador hace el resto,
// así que pasar de una hora a otra es mezclar números y dos placas grises, no descargar otro paisaje.
//   afuera: solDir (azimut, altura), solCol, cieloE/cieloO (mitades este y oeste del cielo), aire, bruma, calima, luzCielo, expo, noche
//   adentro: entra (por dónde entra el sol: grados desde el eje de la ventana y altura; entre -12 y 10 el haz abraza el libro entero), solDentro, dentroE/dentroO, vela, hogar, reflejo (hueco en vidrio y metal), brillo (hueco en el barniz), velo, humo
export const ORDEN = ['laudes', 'prima', 'tercia', 'sexta', 'nona', 'visperas', 'completas', 'maitines']
export const horas = {
  laudes: { nombre: ['Lauds', 'Laudes'], sol: '108_13', cielo: 'laudes', solDir: [100, 4], entra: [-13, 18], solCol: [0, 0, 0], cieloE: [.62, .44, .48], cieloO: [.17, .21, .37], aire: [.20, .185, .26], bruma: .0052, calima: .000045, luzCielo: [.56, .50, .66], expo: .78, noche: .40,
    solDentro: [0, 0, 0], dentroE: [.70, .56, .66], dentroO: [.30, .38, .62], vela: [1.7, .83, .285], hogar: [.28, .158, .084], reflejo: [.60, .54, .66], brillo: [.36, .32, .40], velo: [.050, .046, .058], humo: [.46, .40, .46] },
  prima: { nombre: ['Prime', 'Prima'], sol: '108_13', cielo: 'alba', solDir: [108, 13], entra: [-12, 18], solCol: [8.4, 4.75, 2.25], cieloE: [.80, .66, .64], cieloO: [.34, .47, .78], aire: [.27, .275, .345], bruma: .0040, calima: .000040, luzCielo: [1, 1, 1], expo: .60, noche: 0,
    solDentro: [4.6, 2.75, 1.45], dentroE: [1.15, .98, .92], dentroO: [.62, .74, 1.02], vela: [.95, .46, .16], hogar: [.20, .125, .072], reflejo: [.9, .88, .9], brillo: [.62, .55, .52], velo: [.085, .075, .07], humo: [.94, .83, .77] },
  tercia: { nombre: ['Terce', 'Tercia'], sol: '128_30', cielo: 'tercia', solDir: [128, 30], entra: [-8, 30], solCol: [9.8, 8.0, 5.7], cieloE: [.78, .84, 1.0], cieloO: [.46, .64, .98], aire: [.25, .325, .46], bruma: .0014, calima: .000028, luzCielo: [1.12, 1.16, 1.24], expo: .50, noche: 0,
    solDentro: [3.3, 2.7, 2.0], dentroE: [1.35, 1.40, 1.50], dentroO: [.95, 1.12, 1.42], vela: [.80, .39, .135], hogar: [.16, .125, .09], reflejo: [1, 1.03, 1.08], brillo: [.66, .68, .72], velo: [.075, .080, .088], humo: [.80, .81, .82] },
  sexta: { nombre: ['Sext', 'Sexta'], sol: '180_43', cielo: 'sexta', solDir: [180, 43], entra: [4, 43], solCol: [9.4, 8.6, 7.1], cieloE: [.58, .76, 1.08], cieloO: [.58, .76, 1.08], aire: [.25, .33, .47], bruma: .0004, calima: .000022, luzCielo: [1.12, 1.12, 1.12], expo: .47, noche: 0,
    solDentro: [2.5, 2.25, 1.8], dentroE: [1.35, 1.48, 1.68], dentroO: [1.35, 1.48, 1.68], vela: [.75, .37, .13], hogar: [.16, .13, .10], reflejo: [1.05, 1.1, 1.18], brillo: [.70, .74, .82], velo: [.075, .085, .10], humo: [.74, .77, .81] },
  nona: { nombre: ['None', 'Nona'], sol: '232_30', cielo: 'nona', solDir: [232, 30], entra: [9, 31], solCol: [9.4, 7.7, 5.3], cieloE: [.46, .62, .94], cieloO: [.86, .88, .98], aire: [.29, .325, .405], bruma: .0003, calima: .000032, luzCielo: [1.10, 1.08, 1.06], expo: .50, noche: 0,
    solDentro: [3.4, 2.65, 1.8], dentroE: [.95, 1.08, 1.34], dentroO: [1.42, 1.40, 1.42], vela: [.80, .39, .135], hogar: [.18, .13, .085], reflejo: [1.02, 1, 1], brillo: [.68, .66, .66], velo: [.082, .080, .080], humo: [.84, .79, .72] },
  visperas: { nombre: ['Vespers', 'Vísperas'], sol: '255_13', cielo: 'visperas', solDir: [255, 13], entra: [10, 18], solCol: [8.6, 3.9, 1.42], cieloE: [.36, .35, .60], cieloO: [.98, .60, .52], aire: [.33, .245, .30], bruma: .0011, calima: .000052, luzCielo: [1.02, .92, .92], expo: .62, noche: .12,
    solDentro: [4.7, 2.3, .95], dentroE: [.62, .60, .88], dentroO: [1.22, .84, .74], vela: [1.1, .54, .19], hogar: [.27, .155, .08], reflejo: [.92, .76, .74], brillo: [.62, .46, .42], velo: [.088, .066, .062], humo: [.94, .68, .59] },
  completas: { nombre: ['Compline', 'Completas'], sol: '255_13', cielo: 'completas', solDir: [262, 3], entra: [10, 18], solCol: [0, 0, 0], cieloE: [.115, .14, .27], cieloO: [.30, .235, .34], aire: [.098, .105, .178], bruma: .0026, calima: .000048, luzCielo: [.27, .30, .47], expo: .98, noche: .75,
    solDentro: [0, 0, 0], dentroE: [.19, .23, .41], dentroO: [.32, .30, .44], vela: [2.0, .97, .33], hogar: [.27, .146, .075], reflejo: [.30, .31, .46], brillo: [.17, .18, .26], velo: [.024, .025, .038], humo: [.36, .34, .44] },
  maitines: { nombre: ['Matins', 'Maitines'], sol: '128_30', cielo: 'maitines', solDir: [128, 30], entra: [-11, 30], solCol: [.46, .58, .82], cieloE: [.036, .050, .088], cieloO: [.028, .040, .076], aire: [.017, .024, .042], bruma: .0034, calima: .000034, luzCielo: [.050, .066, .104], expo: 1.12, noche: 1,
    solDentro: [.30, .39, .58], dentroE: [.085, .12, .21], dentroO: [.072, .10, .185], vela: [2.1, 1.0, .34], hogar: [.17, .088, .042], reflejo: [.10, .13, .20], brillo: [.055, .072, .11], velo: [.008, .011, .018], humo: [.28, .36, .52] },
}
const luz = (c) => c[0] * .3 + c[1] * .59 + c[2] * .11, mezcla = (a, b, k) => a + (b - a) * k
// Mezcla dos horas. El sol no cruza el cielo a oscuras: su dirección la manda el que alumbra.
export function entre(a, b, k, h = {}) {
  for (const n in a) h[n] = typeof a[n] === 'number' ? a[n] + (b[n] - a[n]) * k : Array.isArray(a[n]) && typeof a[n][0] === 'number' ? a[n].map((v, i) => v + (b[n][i] - v) * k) : (k < .5 ? a : b)[n]
  const la = luz(a.solCol) * (1 - k), lb = luz(b.solCol) * k, w = la + lb > 1e-5 ? lb / (la + lb) : k; for (const n of ['solDir', 'entra']) h[n] = a[n].map((v, i) => v + (b[n][i] - v) * w); return h
}

// De dónde viene el sol, en el cuarto: x a la derecha, y arriba, z hacia el lector.
export const rumbo = (giro, alto) => { const [a, e] = [giro, alto].map((g) => g * Math.PI / 180); return [Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)] }
export const conSol = (h) => { const k = Math.min(1, Math.max(0, (luz(h.solDentro) - .6) / 1.2)); return k * k * (3 - 2 * k) }
// La lámpara con que se lee (book3d.js). Mientras hay sol entra por la ventana, con algo de su color; de noche es la vela, a la izquierda.
// Nunca a menos de 40° de altura: más rasante, cada arruga del pergamino taparía el renglón de al lado. `asoma` (0 a 1): cuánto llegó ya el cuarto.
export function lampara(h, asoma, pos, col, cielo) {
  const w = conSol(h) * asoma, R = Math.hypot(...pos), d = rumbo(h.entra[0], Math.max(h.entra[1], 40)), n = pos.map((v, i) => mezcla(v / R, d[i], w)), k = R / Math.hypot(...n)
  const sube = pos[1] / R / d[1], sol = luz(col) / Math.max(luz(h.solDentro), .001), c = h.dentroE.map((v, i) => v + h.dentroO[i]), lc = luz(c)      // `sube`: más baja, alumbraría menos la página
  return { pos: n.map((v) => v * k), col: col.map((v, i) => mezcla(v, mezcla(v, h.solDentro[i] * sol, .45) * sube, w)), cielo: cielo.map((v, i) => mezcla(v, v * c[i] / lc, .5 * asoma)) }
}

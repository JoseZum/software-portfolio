// El lugar alrededor del libro: un hueco gótico, sus batientes emplomados y el valle.
// Vive en el mismo contexto WebGL que el códice y sólo trabaja cuando el lector alza la vista.
import { crearPaisaje, GLSL_PAISAJE, TRI_VS } from './paisaje.js'
import { GLSL_VENTANA, ZI, ZW, OUT, INN, Y0, BISAGRA } from './luz.js'
import { ORDEN, conSol, entre, horas, lampara, rumbo } from './horas.js'

const ANCHO_LIBRO = .56              // metros del códice abierto: fija la escala de todo el cuarto
const EJE = 164.5                    // azimut al que mira la ventana
const rad = Math.PI / 180
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k
const suave = (k) => { k = clamp(k, 0, 1); return k * k * k * (k * (k * 6 - 15) + 10) }

const COMUN = `
uniform vec3 uOjo; uniform float uExpo, uGrano; uniform vec2 uVista;
float azar(vec2 p) { return fract(52.982919 * fract(dot(p, vec2(.06711056, .00583715)) + uGrano)); }
vec3 pelicula(vec3 c) {
  c *= uExpo; vec2 q = (gl_FragCoord.xy / uVista - .5) * vec2(uVista.x / uVista.y, 1.); c *= 1. - .36 * smoothstep(.42, 1.15, length(q));
  c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14); return pow(clamp(c, 0., 1.), vec3(1. / 2.2)) + (azar(gl_FragCoord.xy) - .5) / 200.;
}`
// Lo que ve un reflejo: la ventana como un hueco de cielo y, alrededor, el cuarto a la luz de la vela.
const REFLEJO = `
uniform sampler2D uCieloR; uniform vec3 uReflC, uHogarC; uniform float uEje, uAbre;
vec3 reflejo(vec3 P, vec3 R, float rug) {
  vec3 c = uHogarC * .16 + uReflC * mix(vec3(.022, .017, .013), vec3(.070, .030, .014), smoothstep(.15, -.5, R.y)); if (R.z > -.02) return c;     // muro arriba, madera al sol abajo
  float t = (ZW - P.z) / R.z; vec3 Q = P + R * t; float s = .012 + rug * rug * t * .85, m = smoothstep(s, -s, ojiva(Q.xy, OJV));
  if (m <= 0.) return c;
  vec2 a = vec2(uEje + degrees(atan(R.x, -R.z)), degrees(asin(clamp(R.y, -1., 1.))));
  vec3 k = pow(textureLod(uCieloR, vec2((a.x - 115.) / 90., (47. - clamp(a.y, 1., 46.)) / 50.), 5. + 4. * rug).rgb, vec3(2.2)) * 4.;
  k *= 1.15 / (1. + .32 * max(k.r, max(k.g, k.b))) * mix(.15, 1., smoothstep(-1., 10., a.y + 2.2 * sin(a.x * .31) + 1.3 * sin(a.x * .83 + 2.)));     // abajo, la silueta oscura de los montes      // el resplandor se comprime sin cambiar de tono
  return mix(c, k * uReflC * mix(.62, 1., uAbre), m);
}`

const CUARTO_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aPos; layout(location = 1) in vec2 aUV; layout(location = 2) in vec4 aMat;
uniform mat4 uVP; uniform float uS; uniform vec3 uLo, uHi; out vec3 vP; out vec2 vUV; out vec2 vMat;
void main() { vP = mix(uLo, uHi, aPos.xyz); vUV = vec2(aUV.x, 1. - aUV.y); vMat = aMat.xy; gl_Position = uVP * vec4(vP * uS, 1.); }`
const CUARTO_FS = `#version 300 es
precision highp float;
in vec3 vP; in vec2 vUV; in vec2 vMat; out vec4 o;
uniform sampler2D uAlb, uNor, uLuzC, uHog; uniform vec4 uEsc; uniform vec3 uCE, uCO, uVelaC, uVela;
${COMUN}${GLSL_VENTANA}${REFLEJO}
void main() {
  vec3 alb = texture(uAlb, vUV).rgb, N = normalize(texture(uNor, vUV).rgb * 2. - 1.), V = normalize(uOjo - vP);
  vec3 l = texture(uLuzC, vUV).rgb; l *= l * uEsc.xyz; float h = texture(uHog, vUV).r; h *= h * uEsc.w;
  float metal = step(.5, vMat.x), rug = vMat.y;
  float sol = solVentana(vP + N * .004) * max(dot(N, uSolR), 0.);
  // El relieve fino responde también a la luz difusa: la piedra se apaga donde mira en contra del hueco.
  vec3 haciaV = normalize(vec3(0., .85, ZW) - vP); float rel = .72 + .28 * smoothstep(-.35, .75, dot(N, haciaV));
  vec3 luz = (l.r * uCE + l.g * uCO) * mix(.60, 1., uAbre) * rel + l.b * uVelaC + h * uHogarC + sol * uSolCI;
  vec3 F0 = mix(vec3(.035), alb, metal), R = reflect(-V, N); float nv = max(dot(N, V), .03);
  vec3 F = F0 + (max(vec3(1. - rug), F0) - F0) * pow(1. - nv, 5.);
  vec3 H = normalize(uSolR + V); float a2 = rug * rug * rug * rug, nh = max(dot(N, H), 0.), dd = nh * nh * (a2 - 1.) + 1.;
  vec3 e = reflejo(vP, R, rug) * F * (metal > .5 ? 1. : smoothstep(.95, .3, rug) * smoothstep(.03, .26, nv)) + sol * uSolCI * F * min(a2 / (dd * dd * 4. * max(nv, .2)) * .8, mix(1.4, 1e3, metal));
  vec3 Lv = uVela - vP; float dv = length(Lv); vec3 Hv = normalize(Lv / dv + V); float nhv = max(dot(N, Hv), 0.), dw = nhv * nhv * (a2 - 1.) + 1.;
  e += F * uVelaC * .045 / max(dv * dv, .004) * max(dot(N, Lv / dv), 0.) * a2 / (dw * dw * 4. * max(nv, .2));
  // Muro y mesa se acaban a 1.85 m: se pierden en la penumbra antes de enseñar el corte.
  o = vec4(pelicula(mix(uHogarC * .03, alb * (1. - metal) * luz + e, smoothstep(1.84, 1.30, abs(vP.x)))), 1.);
}`

// Una hoja ojival abierta no cabe en un hueco que se estrecha: su parte alta se metería en la piedra. Ahí se dibuja por delante,
// como si el muro tuviera el rebaje que un cantero le habría hecho. Abajo no, que la vela y los libros sí pasan por delante.
const REBAJE = `
uniform vec3 uOjo;
vec4 rebaje(vec4 c, vec3 P, float abierto) {
  float d = .55 * smoothstep(.35, .75, abierto) * smoothstep(.46, .66, P.y); if (d <= 0.) return c;
  vec4 q = uVP * vec4((P + normalize(uOjo - P) * d) * uS, 1.); c.z = q.z / q.w * c.w; return c;
}`
const HOJA_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec4 aPos; layout(location = 1) in vec3 aNor;
uniform mat4 uVP; uniform float uS, uLado; uniform vec2 uCS; uniform vec3 uLo, uHi; out vec3 vP, vN, vL; flat out float vM;${REBAJE}
void main() {
  vec3 p = mix(uLo, uHi, aPos.xyz); vL = p; float a = p.x + ${BISAGRA}, z = p.z; vM = aPos.w * 65535.;
  // El batiente gira sobre su bisagra hacia adentro; el derecho es el espejo del izquierdo.
  vec2 d = vec2(uCS.x, uCS.y), n = vec2(-d.y, d.x); vec2 q = d * a + n * z; vec3 m = vec3(d * aNor.x + n * aNor.z, aNor.y);
  vP = vec3((-${BISAGRA} + q.x) * -uLado, p.y, ZWV + q.y); vN = vec3(m.x * -uLado, m.z, m.y); gl_Position = rebaje(uVP * vec4(vP * uS, 1.), vP, uCS.y);
}`.replace('ZWV', ZW.toFixed(3))
const HOJA_FS = `#version 300 es
precision highp float;
in vec3 vP, vN, vL; flat in float vM; out vec4 o; uniform vec3 uCE, uCO, uVelaC, uVela; uniform sampler2D uAlb;
${COMUN}${GLSL_VENTANA}${REFLEJO}
void main() {
  vec3 N = normalize(vN), V = normalize(uOjo - vP); if (dot(N, V) < 0.) N = -N;
  float plomo_ = step(.5, vM); vec3 g = texture(uAlb, vec2(.05, .55) + vL.xy * vec2(.32, .18)).rgb; float mota = dot(g, vec3(.4));
  vec3 alb = mix(vec3(.070, .054, .042), vec3(.115, .112, .108), plomo_) * (.45 + 1.3 * mota); float rug = mix(.50, .42, plomo_);
  float fuera = .5 - .5 * N.z, sol = max(dot(N, uSolR), 0.) * smoothstep(.02, -.02, ojiva(vP.xy, OJV) - .03);
  vec3 luz = (uCE * (.5 - .5 * N.x) + uCO * (.5 + .5 * N.x)) * (.10 + .75 * fuera) + uHogarC * .30 * (.5 + .5 * N.z) + sol * uSolCI * .8;
  vec3 Lv = uVela - vP; float dv = length(Lv); luz += uVelaC * .055 * max(dot(N, Lv / dv), 0.) / max(dv * dv, .02);
  float nv = max(dot(N, V), .05); vec3 F = vec3(.12) + .5 * pow(1. - nv, 5.);
  vec3 H = normalize(uSolR + V); float a2 = pow(rug, 4.), nh = max(dot(N, H), 0.), dd = nh * nh * (a2 - 1.) + 1.;
  o = vec4(pelicula(alb * luz + reflejo(vP, reflect(-V, N), rug) * F * .8 + sol * uSolCI * F * a2 / (dd * dd * 4. * max(nv, .2))), 1.);
}`

const VALLE_FS = `#version 300 es
precision highp float; out vec4 o;
uniform mat4 uInv; uniform float uS, uEje, uExpoF; uniform vec3 uHogarV;
${COMUN}${GLSL_VENTANA}${GLSL_PAISAJE}
float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec4 f = uInv * vec4(gl_FragCoord.xy / uVista * 2. - 1., 1., 1.); vec3 d = normalize(f.xyz / f.w / uS - uOjo);
  // Fuera del hueco no hay valle: donde el muro se acaba, penumbra.
  if (uOjo.z > ZI && (d.z >= 0. || ojiva((uOjo + d * ((ZI - uOjo.z) / d.z)).xy, OJI) > .06)) { o = vec4(pelicula(uHogarV * .03), 1.); return; }
  vec3 tinte = vec3(1.), brillo = vec3(0.);
  // El vidrio soplado: cada rombo mira un poco para otro lado, con ondas y burbujas.
  for (int i = 0; i < 2; i++) {
    vec3 h = cruce(uOjo, d, i == 0 ? -1. : 1.); if (h.x <= 0. || ojiva(h.yz, OJV) > -.004) continue;
    vec2 id = rombo(h.yz) + float(i) * 37.; vec2 r = vec2(h1(id), h1(id + 9.1)) - .5, w = (textureLod(uRuido, h.yz * .55 + r, 2.).rg - .5) * 1.3 + (textureLod(uRuido, h.yz * 1.9 + r * 3., 2.).ba - .5) * .35;
    d = normalize(d + vec3(r * .026 + w * .030, 0.)); float s = h1(id + 3.7);
    tinte *= mix(vec3(.80, .84, .74), s < .12 ? vec3(.93, .74, .40) : s < .2 ? vec3(.62, .82, .80) : vec3(.88, .89, .82), .75) * (.86 + .2 * h1(id + 5.)) * (1. - .30 * smoothstep(.45, .8, ruido(h.yz * 1.3).r));
    brillo += uHogarV * .05;
  }
  float az = radians(uEje) + atan(d.x, -d.z), c = sqrt(max(1. - d.y * d.y, 0.));
  vec3 col = paisaje(vec3(sin(az) * c, cos(az) * c, d.y)) * uExpoF * tinte + brillo;
  o = vec4(pelicula(col), 1.);
}`

const VIDRIO_VS = `#version 300 es
precision highp float; uniform mat4 uVP; uniform float uS, uLado; uniform vec2 uCS; out vec3 vP; out vec2 vQ;${REBAJE}
void main() { vec2 c = vec2(gl_VertexID & 1, float(gl_VertexID >> 1) / 24.); float a = c.x * ${BISAGRA}, y = mix(${Y0}, 1.66, c.y); vQ = vec2(a - ${BISAGRA}, y); vP = vec3((-${BISAGRA} + uCS.x * a) * -uLado, y, ${ZW} + uCS.y * a); gl_Position = rebaje(uVP * vec4(vP * uS, 1.), vP, uCS.y); }`
const VIDRIO_FS = `#version 300 es
precision highp float; in vec3 vP; in vec2 vQ; out vec4 o; uniform vec2 uCS; uniform float uLado; uniform sampler2D uRuido;
${COMUN}${GLSL_VENTANA}${REFLEJO}
float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  if (ojiva(vQ, OJV) > -.01 || vQ.x > -.006) discard;
  vec2 id = rombo(vQ), r = vec2(h1(id), h1(id + 9.1)) - .5, w = textureLod(uRuido, vQ * .9 + r, 4.).rg - .5;   // vidrio soplado: ondula en centímetros y cada rombo mira un poco distinto
  vec3 V = normalize(uOjo - vP), N = vec3(uCS.y * uLado, 0., uCS.x); if (dot(N, V) < 0.) N = -N; N = normalize(N + vec3(r * .045 + w * .10, 0.).xzy);
  float nv = max(dot(N, V), .02), F = .05 + .95 * pow(1. - nv, 5.); vec3 e = reflejo(vP, reflect(-V, N), .08) * F * 1.4;
  float sol = solVentana(vP + uSolR * .01); e += uSolCI * sol * .004;
  float abierto = smoothstep(.15, .6, uCS.y); vec3 c = pelicula(e); o = vec4(c * mix(.35, 1., abierto), mix(1., .84 - .10 * h1(id + 5.), abierto));
}`

const LLAMA_VS = `#version 300 es
precision highp float; uniform mat4 uVP; uniform float uS; uniform vec3 uCentro, uDer; uniform vec2 uTam; out vec2 q;
void main() { q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vec3 P = uCentro + uDer * q.x * uTam.x + vec3(0., 1., 0.) * q.y * uTam.y; gl_Position = uVP * vec4(P * uS, 1.); }`
const LLAMA_FS = `#version 300 es
precision highp float; in vec2 q; out vec4 o; uniform float uT, uHalo; uniform sampler2D uRuido;
void main() {
  if (uHalo > 0.) { float r = length(q); float k = exp(-r * 4.2) * (1. - smoothstep(.7, 1., r)); o = vec4(vec3(1., .50, .17) * k * uHalo, 0.); return; }
  float y = q.y * .5 + .5; vec2 n = texture(uRuido, vec2(.3, y * .22 - uT * .55)).rg - .5; float x = q.x + n.x * y * y * 1.5 + sin(uT * 7.) * .05 * y;
  float w = .62 * pow(max(y, .001), .42) * pow(max(1. - y, 0.), .62) * 1.55; float d = abs(x) / max(w, .001);
  float cuerpo = smoothstep(1., .35, d) * smoothstep(0., .06, y), nucleo = smoothstep(.85, .1, d) * smoothstep(.12, .45, y) * smoothstep(1., .55, y);
  vec3 c = vec3(1., .42, .09) * cuerpo * .75 + vec3(1., .80, .42) * nucleo * 1.1 + vec3(.10, .22, .9) * smoothstep(.22, .02, y) * cuerpo * .45;
  o = vec4(c, 0.);
}`

// Aves: planeadores oscuros que cruzan el valle por delante de las montañas.
const AVES_VS = `#version 300 es
precision highp float; uniform mat4 uVP; uniform float uS, uT, uEje; uniform vec3 uOjo; uniform vec2 uVista; out vec2 q; out float vA, vD;
float h(float n) { return fract(sin(n * 91.7) * 4375.5); }
void main() {
  float i = float(gl_InstanceID), g = floor(i / 7.), r = 90. + 170. * h(g + 2.) + 34. * h(i), w = (.045 + .018 * h(i + 4.)) * (h(g + 9.) < .5 ? -1. : 1.), a = uT * w + g * 2.4 + i * .23;
  // Centro de cada bandada en metros respecto del mirador (este, norte, alto).
  vec3 C = g < 1. ? vec3(105., -800., 40.) : g < 2. ? vec3(-40., -1050., 95.) : vec3(330., -760., -20.);
  vec3 P = C + vec3(cos(a) * r, sin(a) * r * .7, 16. * sin(uT * .13 + i) + 26. * h(i + 7.)); float d = length(P); vD = d;
  float b = atan(P.x, P.y) - radians(uEje); vec3 dir = vec3(sin(b) * length(P.xy), P.z, -cos(b) * length(P.xy)) / d;
  q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.; vA = sin(uT * (5.2 + 2. * h(i)) + i) * smoothstep(-.2, .5, sin(uT * .5 + i * 1.7));
  float tam = 1.05 / d; vec3 der = normalize(vec3(-dir.z, 0., dir.x)), arr = cross(der, dir); float giro = .35 * sin(a * 2.);
  vec3 R = uOjo + (dir + (der * cos(giro) + arr * sin(giro)) * q.x * tam + (arr * cos(giro) - der * sin(giro)) * q.y * tam * .6) * 5.;
  gl_Position = uVP * vec4(R * uS, 1.); gl_Position.z = gl_Position.w * .99995;
}`
const AVES_FS = `#version 300 es
precision highp float; in vec2 q; in float vA, vD; out vec4 o;
void main() { float x = abs(q.x), y = q.y - vA * (.75 * x - .9 * x * x) * 1.1; float ala = smoothstep(.24 * (1. - x * .8), .02, abs(y)) * step(x, .97), cuerpo = smoothstep(.16, .05, x) * smoothstep(.5, .3, abs(y)); float a = max(ala, cuerpo) * .72 * exp(-vD / 2600.); o = vec4(vec3(.045, .045, .06) * a, a); }`

// De qué tejados sale el humo de cada castillo, en metros desde el ojo (Ventana-Taller: relieve/ventanas.py --humo).
const HUMO = { '': [[130.7, -807.5, -4.5], [97.6, -812, -15.5]], corvin: [[130.1, -827.5, 0.5], [68.6, -835.4, -2.4]], pernstejn: [[127.0, -841.3, 29.9], [154.9, -815.2, 20.5]], vianden: [[137.8, -819.1, 18.6], [84.9, -818.3, 13.1]], fenis: [[119.1, -848.5, 26.5], [160.4, -813.3, 23.4]], tarasp: [[96.2, -811.6, 28.1], [148.4, -809.5, -3.3]], khotyn: [[43.3, -814.0, 5.8], [126.8, -806.2, -8.0]], haut: [[75.7, -810.7, -19.5], [114.9, -807.5, -4.5]] }
const HUMO_VS = `#version 300 es
precision highp float; uniform mat4 uVP; uniform float uS, uEje; uniform vec3 uOjo, uPie; out vec2 q;
void main() { q = vec2((gl_VertexID & 1) * 84 - 16, (gl_VertexID >> 1) * 50); vec3 P = uPie + vec3(q.x, 0., q.y); float d = length(P), b = atan(P.x, P.y) - radians(uEje); vec3 dir = vec3(sin(b) * length(P.xy), P.z, -cos(b) * length(P.xy)) / d; gl_Position = uVP * vec4((uOjo + dir * 5.) * uS, 1.); gl_Position.z = gl_Position.w * .99996; }`
const HUMO_FS = `#version 300 es
precision highp float; in vec2 q; out vec4 o; uniform float uT; uniform vec3 uLuz, uPie; uniform sampler2D uRuido;
void main() {
  // En metros: el penacho sube, el viento lo tiende (altura ~ distancia^2/3) y serpentea; las volutas viajan con él y se deshacen.
  float y = q.y, a = y - uT * 1.4, s = uPie.x * .013, w = 1. + .14 * y;
  float c = pow(y / 20., 1.5) * 20. + ((texture(uRuido, vec2(s, a / 95.)).r - .5) * .62 + (texture(uRuido, vec2(s + .4, a / 34.)).g - .5) * .20) * y, x = (q.x - c) / sqrt(1. + .11 * y), u = x / w;
  float n = texture(uRuido, vec2(x, a) / 26. + s).b * .6 + texture(uRuido, vec2(x, a) / 9.).a * .4, n2 = texture(uRuido, vec2(x, a + 1.6) / 26. + s).b * .6 + texture(uRuido, vec2(x, a + 1.6) / 9.).a * .4;
  float d = clamp(2.1 * exp(-1.3 * u * u) - (1. - n) * mix(.5, 1.7, y / 50.), 0., 1.), k = .80 * d * pow(w, -.40) * exp(-y / 34.) * smoothstep(0., 1.5, y) * smoothstep(50., 38., y);
  o = vec4(uLuz * clamp(.86 + 1.1 * (n - n2), .6, 1.15) * k, k);
}`

// Polvo suspendido: cada mota sabe si el sol del hueco la toca, y sólo entonces brilla.
// La sombra se consulta en el fragmento: Direct3D no compila esa lectura en el vértice y se lleva el contexto.
const MOTAS_VS = `#version 300 es
precision highp float; uniform mat4 uVP; uniform float uS, uT, uF; uniform vec2 uVista; out vec2 q; flat out vec4 vM;
float h(float n) { return fract(sin(n * 78.233) * 43758.5453); }
void main() {
  float i = float(gl_InstanceID) + 1.; vec3 b = vec3(h(i), h(i + 31.7), h(i + 71.3)); q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
  vec3 P = vec3(mix(-1.05, 1.05, b.x), fract(b.y - uT * (.0030 + .0045 * b.z)) * 1.15 + .02, mix(-.92, .62, b.z));
  P += .055 * vec3(sin(uT * .23 * (.6 + b.y) + i), .6 * sin(uT * .19 + i * 1.7), cos(uT * .21 * (.6 + b.x) + i * 2.3));
  vec4 c = uVP * vec4(P * uS, 1.); float w = max(c.w / uS, .05), r = .00034 + .00052 * h(i + 5.) * h(i + 6.), R = max(r + abs(w - 1.45) * .0016, 1.7 * w / (uVista.y * uF));
  vM = vec4(P, min(1., r * r / (R * R) * 2.2) * (.6 + .4 * sin(uT * (1. + 2. * b.x) + i)) * step(.12, w));
  c.xy += q * R * uF * uS * vec2(uVista.y / uVista.x, 1.); gl_Position = c;
}`
const MOTAS_FS = `#version 300 es
precision highp float; in vec2 q; flat in vec4 vM; out vec4 o; uniform vec3 uOjo; uniform float uCuanto;
#define UNA_MUESTRA
${GLSL_VENTANA}
void main() { float d = 1. - smoothstep(.15, 1., length(q)), mu = max(dot(normalize(vM.xyz - uOjo), uSolR), 0.); if (d * vM.w < .004) discard; o = vec4(uSolCI * solVentana(vM.xyz) * (.30 + 2.4 * mu * mu * mu) * d * vM.w * uCuanto, 0.); }`

// Aire del cuarto: motas y haces de sol, y el velo que la luz de afuera deja en la lente. A un cuarto de resolución.
const AIRE_FS = `#version 300 es
precision highp float; out vec4 o; uniform mat4 uInv; uniform float uS, uT, uAbre; uniform vec3 uVeloC;
#define UNA_MUESTRA
uniform sampler2D uRuido;
${COMUN}${GLSL_VENTANA}
void main() {
  vec4 f = uInv * vec4(gl_FragCoord.xy / uVista * 2. - 1., 1., 1.); vec3 d = normalize(f.xyz / f.w / uS - uOjo);
  float fin = d.z < 0. ? (ZW - uOjo.z) / d.z : 3.; if (d.y < 0.) fin = min(fin, -uOjo.y / d.y);
  if (d.z < 0.) { float t = (ZI - uOjo.z) / d.z; if (t > 0. && ojiva((uOjo + d * t).xy, OJI) > 0.) fin = min(fin, t); }
  float haz = 0.; const int N = 14; float ini = d.z < 0. ? max((.75 - uOjo.z) / d.z, 0.) : 0., ds = max(fin - ini, 0.) / float(N), t = ini + ds * azar(gl_FragCoord.xy);
  for (int i = 0; i < N; i++) { vec3 P = uOjo + d * t; float s = solVentana(P); if (s > 0.) haz += s * (.55 + .9 * texture(uRuido, P.xy * .9 + P.z * .4 + vec2(uT * .012, -uT * .007)).r); t += ds; }
  float mu = max(dot(d, uSolR), 0.); haz *= ds * (.35 + 1.4 * mu * mu * mu);
  // Resplandor: distancia del rayo al hueco luminoso.
  float w = 0., e_ = 1.; if (d.z < -.02) { vec3 Q = uOjo + d * ((ZW - uOjo.z) / d.z); e_ = ojiva(Q.xy, OJV); float e = max(e_, 0.); w = exp(-e / .30) * .55 + exp(-e / .07) * .45; }
  float muro = smoothstep(-.03, .03, e_); o = vec4(uSolCI * haz * mix(.021, .060, muro) + uVeloC * w * mix(.35, 1., muro), 1.);
}`
const SUMAR_FS = `#version 300 es
precision highp float; out vec4 o; uniform sampler2D uA; uniform vec2 uVista; uniform float uK;
void main() { vec2 uv = gl_FragCoord.xy / uVista, p = 1.4 / vec2(textureSize(uA, 0)); vec3 c = texture(uA, uv).rgb * .28; c += (texture(uA, uv + p * vec2(1, .4)).rgb + texture(uA, uv + p * vec2(-1, -.4)).rgb + texture(uA, uv + p * vec2(-.4, 1)).rgb + texture(uA, uv + p * vec2(.4, -1)).rgb) * .18; o = vec4(1. - exp(-c * uK), 1.); }`

const SOMBRA_VS = `#version 300 es
precision highp float; layout(location = 0) in vec4 aPos; uniform mat4 uSombraVP; uniform vec3 uLo, uHi; void main() { gl_Position = uSombraVP * vec4(mix(uLo, uHi, aPos.xyz), 1.); }`
const SOMBRA_FS = `#version 300 es
precision mediump float; void main() {}`

export function crearVentana({ gl, M, wake, L, hora = 'prima' }) {
  const programa = (vs, fs) => {
    const p = gl.createProgram(), u = {}; let visto = false
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h) }
    gl.linkProgram(p)
    return { p, u: (n) => { if (!visto) { visto = true; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error('ventana', gl.getProgramInfoLog(p), ...gl.getAttachedShaders(p).map((h) => gl.getShaderInfoLog(h))) } return n in u ? u[n] : (u[n] = gl.getUniformLocation(p, n)) } }
  }
  const url = (n) => `art/ventana/${n}`
  const prog = { cuarto: programa(CUARTO_VS, CUARTO_FS), hoja: programa(HOJA_VS, HOJA_FS), valle: programa(TRI_VS.replace('0., 1.)', '1., 1.)'), VALLE_FS), vidrio: programa(VIDRIO_VS, VIDRIO_FS), llama: programa(LLAMA_VS, LLAMA_FS), aves: programa(AVES_VS, AVES_FS), humo: programa(HUMO_VS, HUMO_FS), motas: programa(MOTAS_VS, MOTAS_FS), aire: programa(TRI_VS, AIRE_FS), sumar: programa(TRI_VS, SUMAR_FS), sombra: programa(SOMBRA_VS, SOMBRA_FS) }
  const vacio = gl.createVertexArray(), q = new URLSearchParams(location.search), CASTILLOS = ['vianden', 'khotyn']      // los dos finalistas; los demás siguen en ?castillo=corvin, pernstejn, tarasp, fenis, haut, calascio o vacío (el modelado)

  let castillo = q.get('castillo') ?? CASTILLOS[0]; const valle = crearPaisaje(gl, { url, programa, castillo })
  const estado = {
    lista: false, m: 0, vm: 0, meta: 0,                 // 0 = libro, 1 = mesa y ventana, 2 = asomado
    asoma: 0,                                           // si el cuarto llega con el libro ya abierto, su luz entra de a poco en la madera
    hojas: [{ a: 0, v: 0 }, { a: 0, v: 0 }], abierta: 0, espera: 0,
    mira: [0, 0], tmira: [0, 0], t: +(q.get('t') || 40), hora: { ...horas[hora] }, nombreHora: hora, vela: 1, vela0: 0, fijo: q.has('t'),
  }
  const h = estado.hora, tex = {}; let g = null, nH = 0, calidad = 1
  for (const k of ['bruma', 'calima', 'expo']) if (q.has(k)) h[k] = +q.get(k)
  function textura(img, dentro, mips = true) {
    const t = gl.createTexture(), an = gl.getExtension('EXT_texture_filter_anisotropic'); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    gl.texImage2D(gl.TEXTURE_2D, 0, dentro, gl.RGBA, gl.UNSIGNED_BYTE, img); if (mips) gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE)
    if (an && mips) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); img.close?.(); return t
  }
  const bajar = async (n) => { const r = await fetch(url(n)); if (!r.ok) throw new Error(n); return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }) }
  function bufer(tipo, datos) { const b = gl.createBuffer(); gl.bindBuffer(tipo, b); gl.bufferData(tipo, datos, gl.STATIC_DRAW); return b }
  async function malla() {
    const b = await (await fetch(url('cuarto.bin'))).arrayBuffer(), n = new DataView(b).getUint32(0, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)))
    const T = { uint16: Uint16Array, uint32: Uint32Array, uint8: Uint8Array, int8: Int8Array }, parte = (k) => { const [o, c, t] = j.partes[k]; return new T[t](b, 4 + n + o, c) }
    j.vao = gl.createVertexArray(); gl.bindVertexArray(j.vao)
    bufer(gl.ARRAY_BUFFER, parte('pos')); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.UNSIGNED_SHORT, true, 0, 0)
    bufer(gl.ARRAY_BUFFER, parte('uv')); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.UNSIGNED_SHORT, true, 0, 0)
    bufer(gl.ARRAY_BUFFER, parte('mat')); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 0, 0)
    const i = parte('idx'); bufer(gl.ELEMENT_ARRAY_BUFFER, i); j.n = i.length; j.tipo = i.BYTES_PER_ELEMENT === 2 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT
    j.hvao = gl.createVertexArray(); gl.bindVertexArray(j.hvao)
    bufer(gl.ARRAY_BUFFER, parte('hpos')); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.UNSIGNED_SHORT, true, 0, 0)
    bufer(gl.ARRAY_BUFFER, parte('hnor')); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 4, 0)
    const k = parte('hidx'); bufer(gl.ELEMENT_ARRAY_BUFFER, k); j.hn = k.length; j.htipo = k.BYTES_PER_ELEMENT === 2 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT
    gl.bindVertexArray(null); return j
  }
  const aire = { w: 0, h: 0 }
  function lienzoAire(w, hh) {
    if (aire.w === w && aire.h === hh) return; if (aire.t) { gl.deleteTexture(aire.t); gl.deleteFramebuffer(aire.f) }
    aire.t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, aire.t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, hh); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE)
    aire.f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, aire.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, aire.t, 0); aire.w = w; aire.h = hh
  }
  // Sombras del cuarto desde el sol. Nada se mueve adentro salvo los batientes, que se resuelven aparte: se dibuja una vez por hora.
  const sombra = { t: null, VP: new Float32Array(16) }
  function mapaSombra() {
    const N = 2048, S = solDentro(), C = [0, .62, -.15]
    if (!sombra.t) {
      sombra.t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, sombra.t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, N, N)
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
      sombra.f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, sombra.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, sombra.t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE)
    }
    sombra.VP = M.mul(M.ortho(-1.95, 1.95, -1.95, 1.95, .1, 6.1), M.look(C.map((v, i) => v + S[i] * 3), C, [0, 1, 0]))
    const p = prog.sombra; gl.bindFramebuffer(gl.FRAMEBUFFER, sombra.f); gl.viewport(0, 0, N, N); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(p.p)
    gl.uniformMatrix4fv(p.u('uSombraVP'), false, sombra.VP); gl.uniform3fv(p.u('uLo'), g.lo); gl.uniform3fv(p.u('uHi'), g.hi); gl.bindVertexArray(g.vao); gl.drawElements(gl.TRIANGLES, g.n, g.tipo, 0); gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }
  const par = gl.getExtension('KHR_parallel_shader_compile'), pausa = () => new Promise((r) => setTimeout(r, 30))
  const compilados = async () => { while (par && !gl.isContextLost() && !Object.values(prog).every((p) => gl.getProgramParameter(p.p, par.COMPLETION_STATUS_KHR))) await pausa() }
  const lista = Promise.all([malla(), bajar('cuarto.webp'), bajar('cuarto_n.webp'), bajar('cuarto_luz.webp'), bajar('cuarto_hogar.webp'), valle.preparar(h), compilados()]).then(async ([j, c, n, l, o]) => {
    g = j; tex.alb = textura(c, gl.SRGB8_ALPHA8); await pausa(); tex.nor = textura(n, gl.RGBA8); await pausa(); tex.luz = textura(l, gl.RGBA8, false); tex.hog = textura(o, gl.RGBA8, false); mapaSombra(); estado.lista = true; wake()
  })
  const fina = lista.then(() => new Promise((r) => (window.requestIdleCallback || setTimeout)(r, { timeout: 3000 }))).then(() => valle.cargarDetalle()).then(wake, (x) => console.info('sin placa fina', x.message))

  // Sol adentro: el de afuera, más de frente, para que el haz de la ventana abrace el libro entero a toda hora (horas.js, `entra`).
  const solDentro = () => rumbo(...h.entra), dia = () => conSol(h) * suave(estado.asoma)
  const giro = (i) => { const a = (i ? 1.06 : 1) * estado.hojas[i].a * 106 * rad; return [Math.cos(a), Math.sin(a)] }
  const S = () => L.W / ANCHO_LIBRO
  function comun(p, ojo, W, H) {
    gl.uniform3f(p.u('uOjo'), ...ojo); gl.uniform1f(p.u('uExpo'), .87); gl.uniform1f(p.u('uGrano'), estado.fijo ? 0 : (estado.t * 37.7) % 1); gl.uniform2f(p.u('uVista'), W, H)
    gl.uniform3f(p.u('uSolR'), ...solDentro()); gl.uniform3f(p.u('uSolCI'), ...h.solDentro); gl.uniform4f(p.u('uHojas'), ...giro(0), ...giro(1))
    const f = estado.vela; gl.uniform3f(p.u('uVelaC'), ...h.vela.map((v) => v * f)); gl.uniform3f(p.u('uHogarC'), ...h.hogar); gl.uniform3f(p.u('uCE'), ...h.dentroE); gl.uniform3f(p.u('uCO'), ...h.dentroO); gl.uniform3f(p.u('uReflC'), ...h.reflejo)
    gl.uniform1f(p.u('uEje'), EJE); gl.uniform1f(p.u('uAbre'), (estado.hojas[0].a + estado.hojas[1].a) / 2); if (g) gl.uniform3f(p.u('uVela'), ...g.llama)
    if (p.u('uSombra')) { gl.uniformMatrix4fv(p.u('uSombraVP'), false, sombra.VP); gl.activeTexture(gl.TEXTURE13); gl.bindTexture(gl.TEXTURE_2D, sombra.t); gl.uniform1i(p.u('uSombra'), 13) }
  }
  const unir = (p, n, t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u(n), i) }

  function dibujar(VP, invVP, eye, W, H) {
    if (!estado.lista || estado.m < .004) return
    const s = S(), ojo = eye.map((v) => v / s); let p
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE)
    p = prog.cuarto; gl.useProgram(p.p); comun(p, ojo, W, H); gl.uniformMatrix4fv(p.u('uVP'), false, VP); gl.uniform1f(p.u('uS'), s); gl.uniform3fv(p.u('uLo'), g.lo); gl.uniform3fv(p.u('uHi'), g.hi); gl.uniform4fv(p.u('uEsc'), g.esc)
    unir(p, 'uAlb', tex.alb, 0); unir(p, 'uNor', tex.nor, 1); unir(p, 'uLuzC', tex.luz, 2); unir(p, 'uHog', tex.hog, 3); unir(p, 'uCieloR', valle.tex.cielo, 4)
    gl.bindVertexArray(g.vao); gl.drawElements(gl.TRIANGLES, g.n, g.tipo, 0)
    p = prog.hoja; gl.useProgram(p.p); comun(p, ojo, W, H); gl.uniformMatrix4fv(p.u('uVP'), false, VP); gl.uniform1f(p.u('uS'), s); gl.uniform3fv(p.u('uLo'), g.hlo); gl.uniform3fv(p.u('uHi'), g.hhi); unir(p, 'uAlb', tex.alb, 0); unir(p, 'uCieloR', valle.tex.cielo, 4)
    gl.bindVertexArray(g.hvao); for (const i of [0, 1]) { gl.uniform1f(p.u('uLado'), i ? 1 : -1); gl.uniform2f(p.u('uCS'), ...giro(i)); gl.drawElements(gl.TRIANGLES, g.hn, g.htipo, 0) }
    // El valle sólo se calcula donde la piedra lo deja ver.
    gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.bindVertexArray(vacio)
    p = prog.valle; gl.useProgram(p.p); comun(p, ojo, W, H); valle.enlazar(p, h, estado.t); gl.uniformMatrix4fv(p.u('uInv'), false, invVP); gl.uniform1f(p.u('uS'), s); gl.uniform3f(p.u('uHogarV'), ...h.hogar); gl.uniform1f(p.u('uExpoF'), h.expo * mix(1.12, 1, clamp(estado.m - 1, 0, 1)) / .87); gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    p = prog.humo; gl.useProgram(p.p); comun(p, ojo, W, H); gl.uniformMatrix4fv(p.u('uVP'), false, VP); gl.uniform1f(p.u('uS'), s); gl.uniform1f(p.u('uT'), estado.t); unir(p, 'uRuido', valle.tex.ruido, 0); gl.uniform3f(p.u('uLuz'), ...h.humo)
    for (const pie of HUMO[castillo] || []) { gl.uniform3f(p.u('uPie'), ...pie); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }
    p = prog.aves; gl.useProgram(p.p); comun(p, ojo, W, H); gl.uniformMatrix4fv(p.u('uVP'), false, VP); gl.uniform1f(p.u('uS'), s); gl.uniform1f(p.u('uT'), estado.t); if (h.noche < .5) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 18)
    gl.blendFunc(gl.ONE, gl.SRC_ALPHA); p = prog.vidrio; gl.useProgram(p.p); comun(p, ojo, W, H); gl.uniformMatrix4fv(p.u('uVP'), false, VP); gl.uniform1f(p.u('uS'), s); unir(p, 'uCieloR', valle.tex.cielo, 4); unir(p, 'uRuido', valle.tex.ruido, 5)
    for (const i of [0, 1]) { gl.uniform1f(p.u('uLado'), i ? 1 : -1); gl.uniform2f(p.u('uCS'), ...giro(i)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 50) }
    gl.blendFunc(gl.ONE, gl.ONE); p = prog.llama; gl.useProgram(p.p); gl.uniformMatrix4fv(p.u('uVP'), false, VP); gl.uniform1f(p.u('uS'), s); gl.uniform1f(p.u('uT'), estado.t); unir(p, 'uRuido', valle.tex.ruido, 0)
    { const [x, y, z] = g.llama, dx = ojo[2] - z, dz = -(ojo[0] - x), l = Math.hypot(dx, dz) || 1; gl.uniform3f(p.u('uDer'), dx / l, 0, dz / l); gl.uniform3f(p.u('uCentro'), x, y + .018, z); gl.uniform2f(p.u('uTam'), .010 * (estado.llama ?? 1), .027 * (estado.llama ?? 1)); gl.uniform1f(p.u('uHalo'), 0); if ((estado.llama ?? 1) > .05) gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      gl.uniform2f(p.u('uTam'), .30, .30); gl.uniform1f(p.u('uHalo'), (.20 + .16 * h.noche) * estado.vela); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }
    if (estado.m > .2 && estado.m < 1.95 && h.solDentro[0] > .01) { p = prog.motas; gl.useProgram(p.p); comun(p, ojo, W, H); gl.uniformMatrix4fv(p.u('uVP'), false, VP); gl.uniform1f(p.u('uS'), s); gl.uniform1f(p.u('uT'), estado.t); gl.uniform1f(p.u('uF'), estado.lente); gl.uniform1f(p.u('uCuanto'), .34 * suave(estado.m) * (1 - suave(estado.m - 1))); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 320) }
    // Haces y velo, a un cuarto de tamaño.
    const w4 = Math.ceil(W / 4), h4 = Math.ceil(H / 4); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); lienzoAire(w4, h4); gl.bindFramebuffer(gl.FRAMEBUFFER, aire.f); gl.viewport(0, 0, w4, h4)
    p = prog.aire; gl.useProgram(p.p); comun(p, ojo, w4, h4); gl.uniformMatrix4fv(p.u('uInv'), false, invVP); gl.uniform1f(p.u('uS'), s); gl.uniform1f(p.u('uT'), estado.t); unir(p, 'uRuido', valle.tex.ruido, 0); const ab = (estado.hojas[0].a + estado.hojas[1].a) / 2; gl.uniform3f(p.u('uVeloC'), ...h.velo.map((v) => v * mix(.55, 1, ab) * (1 - .75 * clamp(estado.m - 1, 0, 1)))); gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR)
    p = prog.sumar; gl.useProgram(p.p); unir(p, 'uA', aire.t, 0); gl.uniform2f(p.u('uVista'), W, H); gl.uniform1f(p.u('uK'), suave(estado.m)); gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true); gl.bindVertexArray(null); gl.activeTexture(gl.TEXTURE0)
  }

  const VISTA = +q.get('vista') || 27      // grados de alto: asomado no hay zoom, porque el valle son placas y de cerca se les nota
  // La cámara gira alrededor del libro mientras baja la vista de la página al horizonte; después avanza hasta el alféizar.
  function camara({ eye, at, fov, aspect }) {
    const m = estado.m; if (m < .0005 || !L.W) return null
    const s = S(), k = suave(Math.min(m, 1)), k2 = suave(clamp(m - 1, 0, 1)), e0 = eye.map((v) => v / s), f0 = at.map((v, i) => v / s - e0[i])
    const p0 = Math.atan2(f0[1], Math.hypot(f0[0], f0[2])), y0 = Math.atan2(f0[0], -f0[2]), R0 = Math.hypot(e0[1], e0[2]), a0 = Math.atan2(e0[1], e0[2])
    const ancho = aspect < 1.5 ? mix(1.22, 1, clamp((aspect - 1) / .5, 0, 1)) : 1, e1 = [0, .68, 1.46], R1 = Math.hypot(e1[1], e1[2]), a1 = Math.atan2(e1[1], e1[2])
    const R = mix(R0, R1, k), a = mix(a0, a1, k), [mx, my] = estado.mira
    const e = [mix(e0[0], mx * .045, k), Math.sin(a) * R + my * .02 * k, Math.cos(a) * R]
    let pit = mix(p0, -3.4 * rad + my * .035, suave(clamp((m - .06) / .94, 0, 1))), yaw = mix(y0, mx * .055, k)
    const t = (x) => Math.tan(x / 2), f1 = 54 * rad * ancho, f2 = VISTA * rad; let fv = 2 * Math.atan(Math.exp(mix(Math.log(t(fov)), Math.log(t(f1)), k)))
    if (k2 > 0) {
      const fa = Math.min(f2, 2 * Math.atan(Math.tan(42.5 * rad) / aspect)), mh = Math.atan(t(fa) * aspect) / rad, mv = fa / rad / 2, lado = (x, a, b) => mix(a, b, clamp(x * .5 + .5, 0, 1))
      e[0] = mix(e[0], mx * .10, k2); e[1] = mix(e[1], .82 + my * .03, k2); e[2] = mix(e[2], -.80, k2)
      pit = mix(pit, lado(my, Math.max(-27 + mv, -17), Math.min(15, 45 - mv)) * rad * .8, k2); yaw = mix(yaw, (lado(mx, 116 + mh, 204 - mh) - EJE) * rad, k2); fv = mix(fv, fa, k2)
    }
    const E = e.map((v) => v * s), c = Math.cos(pit), F = [Math.sin(yaw) * c, Math.sin(pit), -Math.cos(yaw) * c]
    estado.lente = 1 / Math.tan(fv / 2)
    const VP = M.mul(M.persp(fv, aspect, .03 * s, 9 * s), M.look(E, E.map((v, i) => v + F[i] * s), [0, 1, 0]))
    return [VP, E]
  }

  function paso(dt, puntero) {
    const e = estado; if (!e.lista) return false
    const muelle = (o, k, v, meta, w, z) => { o[v] += (w * w * (meta - o[k]) - 2 * z * w * o[v]) * dt; o[k] += o[v] * dt; if (Math.abs(o[k] - meta) < 4e-4 && Math.abs(o[v]) < 4e-4) { o[k] = meta; o[v] = 0; return false } return true }
    let vivo = muelle(e, 'm', 'vm', e.meta, 2.7, 1)
    if (!e.meta && e.m < .01) e.m = e.vm = 0      // ya es una décima de píxel: el libro puede volver a su luz guardada (book3d.js)
    if (e.espera > 0 && (e.espera -= dt) <= 0) e.abierta = 1
    e.hojas.forEach((o, i) => { const listo = !i && e.abierta && e.hojas[1].a < .12 && o.a < .02 ? o.a : e.abierta; vivo = muelle(o, 'a', 'v', listo, 1.75, .82) || vivo })
    for (const i of [0, 1]) e.mira[i] += ((e.meta > .5 ? puntero[i] : 0) - e.mira[i]) * (1 - Math.exp(-dt * 2.4))
    if (e.asoma < 1) { e.asoma = Math.min(1, e.asoma + dt / 2.4); vivo = true }
    pasarHora(dt)
    if (e.m > .004) { if (!e.fijo) e.t += dt; e.llama = (e.llama ?? 1) + ((e.vela0 ? 0 : 1) - (e.llama ?? 1)) * (1 - Math.exp(-dt * 5)); e.vela = e.llama * (1 + .10 * Math.sin(e.t * 9.1) * Math.sin(e.t * 3.7) + .06 * Math.sin(e.t * 23.)); return true }
    return vivo || !!paso_
  }
  // Pasa a otra hora: trae sus placas y las mezcla en unos segundos. Las sombras del cuarto siguen al sol.
  let paso_ = null, pidiendo = ''
  async function cambiarHora(nombre, dura = 5.5) {
    if (!horas[nombre] || nombre === estado.nombreHora || pidiendo) return false
    pidiendo = nombre; const a = { ...h }, b = horas[nombre]
    try { const pintar = await valle.hacia(b); estado.nombreHora = nombre; paso_ = { a, b, k: 0, dura, pintar }; wake(); return true } finally { pidiendo = '' }
  }
  let cambiando = false
  async function otroCastillo(paso = 1) { if (paso_ || pidiendo || cambiando) return; cambiando = true; const n = CASTILLOS[(CASTILLOS.indexOf(castillo) + paso + CASTILLOS.length) % CASTILLOS.length]; try { await valle.castillo(n, h); castillo = n; wake(); valle.cargarDetalle().then(wake, () => {}) } finally { cambiando = false } }
  function pasarHora(dt) {
    if (!paso_) return; const p = paso_; p.k = Math.min(1, p.k + dt / p.dura); const k = p.k * p.k * (3 - 2 * p.k)
    entre(p.a, p.b, k, h); p.pintar(p.k >= 1 ? 1 : k); mapaSombra(); if (p.k >= 1) { Object.assign(h, p.b); paso_ = null }
  }
  // El libro usa sus propios sombreadores: aquí se le dan la luz horneada de la mesa y el sol del hueco.
  function iluminar(u, piso) {
    if (!u.uVent) return
    const v = estado.lista ? suave(Math.min(estado.m, 1)) : 0, n = giro(0), k = giro(1)
    gl.uniform1f(u.uVent, v); gl.uniform1f(u.uVidrio, .4 * dia() * (1 - v)); gl.uniform1f(u.uPiso, estado.lista ? piso * suave(estado.asoma) : 0); gl.uniform1f(u.uEscala, S()); gl.uniform1f(u.uAbre, (estado.hojas[0].a + estado.hojas[1].a) / 2); gl.uniform3f(u.uSolR, ...solDentro()); gl.uniform3f(u.uSolCI, ...h.solDentro); gl.uniform4f(u.uHojas, ...n, ...k)
    gl.uniform3f(u.uCE, ...h.dentroE); gl.uniform3f(u.uCO, ...h.dentroO); gl.uniform3f(u.uVelaC, ...h.vela.map((x) => x * estado.vela)); gl.uniform3f(u.uHogarC, ...h.hogar); gl.uniform3f(u.uReflC, ...h.brillo)
    if (g) { gl.uniform3f(u.uVela, ...g.llama); gl.uniform4fv(u.uEscL, g.esc) }
    gl.uniformMatrix4fv(u.uSombraVP, false, sombra.VP)
    for (const [i, nom, t] of [[14, 'uLuzC', tex.luz], [15, 'uHog', tex.hog], [6, 'uSombra', sombra.t]]) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u[nom], i) }
  }
  return { estado, lista, fina, dibujar, iluminar, mapaSombra, cambiarHora, otroCastillo, get castillo() { return castillo }, ORDEN, horas, camara, paso, lampara: (...luz) => lampara(h, suave(estado.asoma), ...luz), S, valle, prog, get g() { return g }, tex, giro, solDentro, comun, unir,
    get sello() { return [estado.m, estado.asoma, estado.vela, estado.hojas[0].a, estado.hojas[1].a, estado.nombreHora, paso_?.k] } }
}

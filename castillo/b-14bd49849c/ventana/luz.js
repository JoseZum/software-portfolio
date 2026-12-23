// Geometría de la ventana en GLSL, compartida por el muro, los batientes, la mesa y el aire.
// Marco del cuarto: x derecha, y arriba, z hacia el lector; metros; origen en el centro del libro sobre la mesa.
export const ZI = -.47, ZW = -.99, Y0 = .055, OUT = [.76, .58, .36], INN = [1.04, .64, .44], BISAGRA = .748
export const GLSL_VENTANA = `
const float ZW = ${ZW}, ZI = ${ZI}, Y0 = ${Y0};
const vec3 OJV = vec3(${OUT}), OJI = vec3(${INN});
uniform vec3 uSolR, uSolCI;      // sol en el marco del cuarto y su color adentro
uniform vec4 uHojas;             // coseno y seno del batiente izquierdo y del derecho
uniform mat4 uSombraVP; uniform highp sampler2DShadow uSombra;
// Lo que hay sobre la mesa y en el hueco tapa el sol: mapa de profundidad del cuarto visto desde él.
float sombraCuarto(vec3 P) {
  vec3 s = (uSombraVP * vec4(P, 1.)).xyz * .5 + .5; if (any(greaterThan(abs(s - .5), vec3(.499)))) return 1.;
  s.z -= .0016;
#ifdef UNA_MUESTRA
  return textureLod(uSombra, s, 0.);
#else
  float g = 6.2832 * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584)))); vec2 a = vec2(cos(g), sin(g)) * .0011, b = vec2(-a.y, a.x);
  return (textureLod(uSombra, vec3(s.xy + a, s.z), 0.) + textureLod(uSombra, vec3(s.xy - a, s.z), 0.) + textureLod(uSombra, vec3(s.xy + b * .55, s.z), 0.) + textureLod(uSombra, vec3(s.xy - b * .55, s.z), 0.)) * .25;
#endif
}
// Distancia con signo a una ojiva (medio ancho, arranque, descentre); negativa adentro.
float ojiva(vec2 p, vec3 m) {
  float x = abs(p.x), d = p.y < m.y ? x - m.x : length(vec2(x + m.z, p.y - m.y)) - (m.x + m.z);
  return max(d, Y0 - p.y);
}
// Emplomado en rombos: cobertura de plomo con penumbra s. q en coordenadas del batiente cerrado (x <= 0).
float plomo(vec2 q, float s) {
  vec2 b = q - vec2(-.004, Y0); float a = b.x * -.8192, c = b.y * .5735;
  vec2 f = abs(fract(vec2(a + c, a - c) / .0860 + .5) - .5) * .0860;
  vec2 k = (1. - smoothstep(max(.0033 - s, 0.), .0033 + s, f)) * min(1., .0033 / max(s, .0001) * 1.4);
  return 1. - (1. - k.x) * (1. - k.y);
}
vec2 rombo(vec2 q) { vec2 b = q - vec2(-.004, Y0); float a = b.x * -.8192, c = b.y * .5735; return floor(vec2(a + c, a - c) / .0860); }
// Cruce de un rayo con un batiente: devuelve (t, x del batiente cerrado, y) o t < 0.
vec3 cruce(vec3 P, vec3 R, float lado) {
  vec2 cs = lado < 0. ? uHojas.xy : uHojas.zw, d = vec2(-lado * cs.x, cs.y), n = vec2(d.y, -d.x), H = vec2(lado * ${BISAGRA}, ZW);
  float den = dot(R.xz, n); if (abs(den) < 1e-5) return vec3(-1.);
  float t = dot(H - P.xz, n) / den; vec3 Q = P + R * t; float a = dot(Q.xz - H, d);
  return a < 0. || a > ${BISAGRA} ? vec3(-1.) : vec3(t, a - ${BISAGRA}, Q.y);
}
float batienteLuz(vec3 P, vec3 R, float s) {
  float T = 1.;
  for (int i = 0; i < 2; i++) {
    vec3 h = cruce(P, R, i == 0 ? -1. : 1.);
    if (h.x <= 0.) continue;
    // De canto el emplomado se junta (su penumbra se estira) y el vidrio refleja casi todo el sol en vez de dejarlo pasar.
    float c = abs(dot(R.xz, i == 0 ? vec2(uHojas.y, -uHojas.x) : vec2(uHojas.w, uHojas.z))), pasa = 1. - pow(1. - c, 5.);
    float o = max(ojiva(h.yz, OJV), h.y - .0), marco = smoothstep(-.030 - s, -.030 + s, max(o, h.y + .004)) * step(o, .004);
    if (o < .004) T *= (1. - marco) * (1. - plomo(h.yz, s / max(c, .04))) * .84 * pasa * pasa;
  }
  return T;
}
// Cuánto sol llega a P por el hueco, con la penumbra que le toca a esa distancia.
float solVentana(vec3 P) {
  if (uSolR.z > -.02) return 0.;
  float t = (ZW - P.z) / uSolR.z; if (t < .0) return 1.;
  float s = .0046 * t + .0012, m = smoothstep(s, -s, ojiva((P + uSolR * t).xy, OJV));
  if (P.z > ZI) { float t2 = (ZI - P.z) / uSolR.z; m *= smoothstep(.006, -.006, ojiva((P + uSolR * t2).xy, OJI)); }
  return m > .001 ? m * batienteLuz(P, uSolR, s) * sombraCuarto(P) : 0.;
}`


// Para los sombreadores del libro (book3d.js): la luz de la ventana sobre la mesa, la piel y el pergamino.
// uVent dice cuánto manda la ventana sobre la lámpara de lectura; uPiso, cuánta queda cuando sólo se lee; uVidrio, cuánto tapan a esa lámpara la piedra y los plomos.
export const GLSL_LIBRO = `
#ifdef VENTANA
${GLSL_VENTANA}
uniform float uVent, uPiso, uVidrio, uEscala, uAbre; uniform vec3 uCE, uCO, uVelaC, uVela, uHogarC, uReflC; uniform vec4 uEscL; uniform sampler2D uLuzC, uHog;
float gPiso = 1., gSol = 1., gCara = .8;     // gCara: cuánto pierde de esa luz lo que le da la espalda
vec3 deVentana(vec3 P, vec3 N, vec3 V, vec3 diff, vec3 F0, float rug, float metal, float ao) {
  vec3 Q = P / uEscala, S = uSolR;
  vec2 uv = vec2(1926. + 1668. * clamp((Q.x + 1.85) / 3.7, .003, .997), 3246. + 748. * clamp((Q.z + .49) / 1.49, .006, .994)) / 4096.;
  vec3 l = texture(uLuzC, uv).rgb; l *= l * uEscL.xyz; float h = texture(uHog, uv).r; h *= h * uEscL.w;
  // El horneado supone una superficie hacia arriba; el relieve del pergamino la corrige según mire o no al hueco.
  vec3 W = normalize(vec3(Q.x * .35, .74, ZW) - Q), C = uVela - Q; float dc = length(C); C /= dc;
  float kw = mix(1., clamp(dot(N, W) / max(W.y, .28), 0., 2.6), gCara), kc = clamp(dot(N, C) / max(C.y, .2), 0., 3.);
  float sol = solVentana(Q + N * .003) * gSol; vec3 H = normalize(S + V);
  vec3 c = diff * ((l.r * uCE + l.g * uCO) * mix(.60, 1., uAbre) * kw * ao + l.b * uVelaC * 2.6 * mix(1., kc, gCara * .875) * ao + h * uHogarC * ao + sol * max(dot(N, S), 0.) * uSolCI);
  // El sol que pega en la madera vuelve cálido hacia lo que mira a los lados: el canto de las hojas, la cubierta.
  c += diff * uSolCI * vec3(.085, .043, .020) * (.5 - .5 * N.y) * ao;
  // Reflejo del hueco en el barniz, la piel y el oro.
  vec3 R = reflect(-V, N); float nv = max(dot(N, V), .04);
  if (R.z < -.02) { float t = (ZW - Q.z) / R.z; vec2 q = (Q + R * t).xy; float s = .02 + rug * rug * t * .8; c += (F0 + (max(vec3(1. - rug), F0) - F0) * pow(1. - nv, 5.)) * uReflC * smoothstep(s, -s, ojiva(q, OJV)) * mix(.62, 1., uAbre) * ao * mix(smoothstep(.95, .25, rug), 1., metal); }
  float a2 = max(rug * rug * rug * rug, .002), nh = max(dot(N, H), 0.), d = nh * nh * (a2 - 1.) + 1.;
  c += sol * uSolCI * F0 * a2 / (d * d * 4. * max(nv, .25)) * max(dot(N, S), 0.);
  return c;
}
#endif`

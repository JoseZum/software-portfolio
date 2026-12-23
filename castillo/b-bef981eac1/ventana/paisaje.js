// El valle detrás de la ventana. No hay montañas en 3D: hay placas equirectangulares (color, cielo visible,
// sol, distancia) calculadas con relieve LiDAR real, y este sombreador las vuelve a iluminar en cada cuadro.
// Así el sol, la bruma, el lago y las sombras de nubes se mueven, y todo cuesta una sola pasada.
export const AZ = [115, 205], EL = [-28, 14], ELC = [-3, 47], AZI = [164, 182], ELI = [-9, 5]
export const GLSL_PAISAJE = `
uniform sampler2D uColor, uLuz, uMasc, uCielo, uCielo2, uRayos, uRuido, uColorI, uLuzI, uFuego, uFuegoI, uDist, uDistI; uniform float uDetalle; uniform vec3 uCieloK, uCieloK2, uFuegoCol;
uniform vec3 uSolDir, uSolCol, uCieE, uCieO, uAireCol;
uniform int uPasos; uniform float uT, uBruma, uAire, uMezcla, uCrudo, uNoche;
const float OJO = 880., LAGO = 433.6;
vec4 ruido(vec2 p) { return texture(uRuido, p); }
vec4 ruidoL(vec2 p, float l) { return textureLod(uRuido, p, l); }
float hg(float mu, float g) { return (1. - g*g) / pow(1. + g*g - 2.*g*mu, 1.5) * .0796; }
vec3 cielo(vec2 a) {
  // Las nubes viajan despacio: dos fases del mismo cielo que se relevan sin que se note el salto.
  vec2 uv = vec2((a.x - ${AZ[0]}.) / ${AZ[1] - AZ[0]}., (${ELC[1]}. - a.y) / ${ELC[1] - ELC[0]}.);
  float f = uT / 240.; float p = fract(f), q = fract(f + .5);
  float alto = smoothstep(-2., 20., a.y);
  vec2 v = vec2(.055, .004) * mix(.35, 1., alto);
  vec3 c = mix(texture(uCielo, uv - v * (p - .5)).rgb, texture(uCielo, uv - v * (q - .5) + vec2(0., 0.)).rgb, abs(p * 2. - 1.));
  c = pow(c, vec3(2.2)) * uCieloK;
  if (uMezcla > 0.) c = mix(c, pow(texture(uCielo2, uv - v * (p - .5)).rgb, vec3(2.2)) * uCieloK2, uMezcla);
  if (uNoche > .3) {
    vec2 g = vec2((a.x - 160.) * cos(radians(a.y)), a.y); float limpio = smoothstep(.22, .04, dot(c, vec3(.33))), oscuro = smoothstep(.62, 1., uNoche), px = max(fwidth(a.y), .012);
    // Estrellas: a lo más una por celda, casi todas tenues; el tamaño es siempre el de un punto en la pantalla.
    for (int n = 0; n < 2; n++) {
      float k = n == 0 ? .62 : 1.35; vec2 u = g * k + float(n) * 17.3, id = floor(u), o = vec2(fract(sin(dot(id, vec2(127.1, 311.7))) * 43758.5), fract(sin(dot(id, vec2(269.5, 183.3))) * 43758.5)); float m = fract(o.x * 57.3 + o.y * 13.1), dd = length(fract(u) - .15 - .7 * o) / (k * px);
      c += mix(vec3(1., .84, .66), vec3(.72, .84, 1.), o.x) * exp(-dd * dd * 1.6) * (n == 0 ? .012 + 1.1 * pow(m, 13.) : .045 * m * m * m) * (.8 + .2 * sin(uT * (2. + 5. * o.y) + 40. * o.x)) * smoothstep(0., 12., a.y) * oscuro * limpio;
    }
    // La Vía Láctea cruza por encima del castillo.
    float v = (g.y - 15. + (g.x - 11.) * .78) * .79, nub = texture(uRuido, g * vec2(.021, .027)).r * .6 + texture(uRuido, g * vec2(.067, .061) + .4).g * .4, grieta = smoothstep(.62, .30, texture(uRuido, vec2(g.x * .031, v * .060)).b + abs(v) * .035);
    c += vec3(.62, .70, 1.) * exp(-v * v / 52.) * nub * nub * (1. - .75 * grieta) * .085 * smoothstep(.85, 1., uNoche) * limpio * smoothstep(2., 16., a.y);
    // El lucero acompaña al alba y a la última luz.
    float lu = length((a - vec2(152.5, 12.4)) * vec2(.977, 1.)) / px; c += vec3(1., .95, .86) * (exp(-lu * lu * .45) * 1.1 + .05 * exp(-lu * .30)) * (1. - smoothstep(.85, 1., uNoche));
  }
  if (uNoche > .8) {
    // La luna: el halo viene en la placa; el disco, con sus mares, se dibuja aquí.
    vec2 l = (a - vec2(128., 13.7)) * vec2(cos(radians(13.7)), 1.); float dl = length(l), mar = texture(uRuido, l * .42 + .31).r * .6 + texture(uRuido, l * 1.1 + .7).g * .4;
    c = mix(c, vec3(1., .97, .90) * mix(.42, 1., smoothstep(.36, .62, mar)) * (1. - .25 * dl * dl) * .62, smoothstep(.66, .60, dl) * smoothstep(.8, 1., uNoche));
  }
  return c * 4.;
}
// Sol acumulado en el aire desde el ojo hasta la distancia s (azimut, log distancia), para tres cotas del valle.
float metros(float c) { return 40. * exp2(c < .2 ? c * 23.22 : c < .9 ? 4.644 + (c - .2) * 5.7143 : 8.644 + (c - .9) * 10.659); }      // más niveles entre 1 y 16 km
vec2 extremos(sampler2D t, vec2 u, vec2 h) { ivec2 n = textureSize(t, 0) - 1; vec2 p = u * vec2(n + 1), r = max(h * vec2(n + 1), .75), e = vec2(1., 0.); for (int i = 0; i < 4; i++) { float c = texelFetch(t, clamp(ivec2(floor(p + (vec2(i & 1, i >> 1) * 2. - 1.) * r)), ivec2(0), n), 0).r; e = vec2(min(e.x, c), max(e.y, c)); } return e; }
vec3 acum(float u, float s) { return textureLod(uRayos, vec2(u, log(s / 60.) / 6.3099), 0.).rgb * s; }
float porCota(vec3 r, float z) {
  float a = mix(r.r, r.g, clamp((z - 480.) / 220., 0., 1.)); a = mix(a, r.b, clamp((z - 700.) / 400., 0., 1.));
  return mix(a, 1., clamp((z - 1100.) / 900., 0., 1.));
}
// El mar de niebla: cota de su manto sobre el lago y espesura, con el ruido filtrado al tamaño del paso.
vec2 manto(vec2 p, float z, float paso) {
  vec4 a = ruidoL(p / 5200. + vec2(uT * .00030, uT * .00011), log2(max(paso * .028, 1.))), b = ruidoL(p / 1350. + vec2(-uT * .0010, uT * .0006) + a.xy * .12, log2(max(paso * .11, 1.))), c = ruidoL(p / 390. + vec2(uT * .0024, -uT * .0012) + z * .0016, log2(max(paso * .36, 1.)));
  return vec2(max(26. + 250. * a.r * a.r + 105. * (b.g - .42) + 46. * (c.b - .5), 4. + 30. * c.a), mix(.35, 1., smoothstep(.25, .6, a.g + .3 * b.r)));
}
float cuaja(float x) { float c = clamp(x, 0., 1.); return c * c * c * (1. - .5 * c) + max(x - 1., 0.); }   // primitiva de smoothstep
vec3 paisaje(vec3 dir) {
  // dir: x = este, y = norte, z = arriba.
  float az = degrees(atan(dir.x, dir.y)); if (az < 0.) az += 360.;
  float el = degrees(asin(clamp(dir.z, -1., 1.)));
  vec2 uv = vec2((az - ${AZ[0]}.) / ${AZ[1] - AZ[0]}., (${EL[1]}. - el) / ${EL[1] - EL[0]}.);
  vec3 celeste = cielo(vec2(az, max(el, -2.5)));
  vec2 ui = vec2((az - ${AZI[0]}.) / ${AZI[1] - AZI[0]}., (${ELI[1]}. - el) / ${ELI[1] - ELI[0]}.), dx = dFdx(ui), dy = dFdy(ui), bi = min(ui, 1. - ui);
  uv.y = min(uv.y, .9985);
  // Todo lo que necesita derivadas se lee aquí, antes del primer salto: así el cielo sale temprano de verdad y no paga las laderas.
  // El nivel que elige la tarjeta mezcla píxeles vecinos y ablanda la piedra: uno más fino la deja nítida y todavía no titila.
  vec4 col = texture(uColor, uv, -1.), luz = texture(uLuz, uv, -1.); float cd = texture(uDist, uv).r, fu = uFuegoCol.r > .001 ? texture(uFuego, uv, -1.).r : 0.;
  vec2 pie_ = fwidth(uv) * .5, m = texture(uMasc, uv).gb * step(el, 0.), gx = dFdx(uv) * 2., gy = dFdy(uv) * 2.; float pxr = max(length(dFdx(dir)), length(dFdy(dir))), mu = dot(dir, uSolDir);
  vec3 amb = uAireCol, fase = uSolCol * (hg(mu, .70) * 1.7 + .040);
  if (el > ${EL[1] - .2}) return celeste;
  // El resplandor del sol bajo tiñe también el cielo pegado a las cumbres.
  celeste = mix(celeste, amb + fase * .8, .30 * exp(-max(el, 0.) / 3.2));
  // El castillo tiene su propia placa, dos veces y media más fina; sus bordes se funden con la general.
  float wi = uDetalle * smoothstep(0., .05, min(bi.x, bi.y));
  if (wi > 0.) { col = mix(col, textureGrad(uColorI, ui, dx * .5, dy * .5), wi); luz = mix(luz, textureGrad(uLuzI, ui, dx * .5, dy * .5), wi); }
  float alfa = col.a; if (alfa < .003) return celeste;
  if (wi > 0.) cd = mix(cd, textureGrad(uDistI, ui, dx, dy).r, wi);
  // En el filo de un árbol o del peñasco no vale la distancia promedio: caería a mitad del valle y dejaría un halo de niebla.
  float filo = 1., cn = cd; vec2 ex = wi > .5 ? extremos(uDistI, ui, (abs(dx) + abs(dy)) * .5) : extremos(uDist, uv, pie_); if (ex.x < .205 && ex.y > .26) { filo = clamp((cd - ex.x) / (ex.y - ex.x), 0., 1.); cn = ex.x; cd = ex.y; }
  float d = metros(cd);
  vec3 L = luz.rgb * luz.rgb * 1.25;                 // cielo este, cielo oeste, sol
  float z = OJO + d * dir.z - d * d * 6.8e-8;
  vec2 xy = dir.xy * d;
  // Sombras de nubes que cruzan las laderas.
  float nube = ruidoL(xy / 9000. + vec2(uT * .00042, uT * .00016), 0.).r * .65 + ruidoL(xy / 3300. + vec2(uT * .0009, 0.), 0.).g * .35;
  float claro = mix(1., smoothstep(.30, .56, nube), mix(.22, .72, smoothstep(900., 2600., d)));      // al castillo casi no le roban el sol
  vec3 tierra = col.rgb * (L.x * uCieE + L.y * uCieO + L.z * claro * uSolCol);
  // La cascada del farallón: dos repisas la quiebran; en cada una salta a un lado, se abre en velos y vuelve a caer.
  vec2 ca = vec2(az - 179.1, el + .74);
  if (abs(ca.x) < .4 && abs(ca.y) < 1.05 && d > 2200. && d < 7000.) {
    float y = clamp((.80 - ca.y) / 1.56, 0., 1.2), q = y < .34 ? y / .34 : y < .62 ? (y - .34) / .28 : (y - .62) / .38;
    float hilo = ruidoL(vec2(ca.x * 2.6 + .1, sqrt(y) * .62 - uT * .030), 0.).b * .65 + ruidoL(vec2(ca.x * 5.1, sqrt(y) * 1.5 - uT * .062), 0.).a * .5;
    float x = ca.x - .055 * smoothstep(.31, .36, y) + .10 * smoothstep(.59, .65, y) + .09 * (ruidoL(vec2(.37, y * .22), 0.).r - .5) + .05 * (ruidoL(vec2(.61, y * .31 - uT * .008), 0.).r - .5) * y;
    float w = mix(.020, .062, q * q) * (.65 + .7 * ruidoL(vec2(.83, y * .9 - uT * .02), 0.).g);
    float agua_ = smoothstep(w, w * .15, abs(x)) * smoothstep(0., .05, y) * smoothstep(1.04, .90, y) * clamp(.10 + 1.05 * hilo, 0., 1.) * mix(1., .55, q);
    vec2 pie = vec2((ca.x + .05) / .19, (y - .98) / .10); agua_ = max(agua_, .34 * exp(-dot(pie, pie)) * (.25 + 1.3 * ruidoL(vec2(ca.x * 1.7 - uT * .006, y * 1.9 + uT * .014), 0.).g));
    tierra = mix(tierra, .86 * (L.x * uCieE + L.y * uCieO + max(L.z, .30) * claro * uSolCol * .8), agua_ * filo);
  }
  if (uFuegoCol.r > .001) { float f = fu; if (wi > 0.) f = mix(f, textureGrad(uFuegoI, ui, dx * .5, dy * .5).r, wi); tierra += f * f * uFuegoCol; }
  if (m.x > .01) {
    // El lago: espejo de las laderas con rachas de viento que lo empañan.
    float e = -dir.z, dl = (OJO - LAGO) / max(e, .01); vec2 p = dir.xy * dl; float pie = log2(max(dl * pxr / sqrt(max(e, .01)) * 256., 1.));
    vec2 o = (ruidoL(p / 210. + uT * .004, pie - 7.71).rg - .5) * .55 + (ruidoL(p.yx / 57. - uT * .009, pie - 5.83).ba - .5) * .45;
    float racha = smoothstep(.42, .72, ruidoL(p / 1900. + uT * .0006, pie - 10.9).r * .6 + ruidoL(p / 620. - uT * .0011, pie - 9.28).g * .4);
    vec2 du = o * vec2(.0009, .0042) * (.35 + 1.9 * racha);
    vec4 rc = textureGrad(uColor, uv + du, gx, gy); vec3 rl = textureGrad(uLuz, uv + du, gx, gy).rgb; rl *= rl * 1.25; float rr = textureLod(uMasc, uv + du * 2., 4.5).b;
    float el2 = asin(clamp(e + o.y * .03 * (.3 + racha), .02, 1.));
    vec3 rcielo = pow(textureLod(uCielo, vec2(uv.x + o.x * .01, (${ELC[1]}. - degrees(el2)) / ${ELC[1] - ELC[0]}.), 3. + 2. * racha).rgb, vec3(2.2)) * 4. * mix(uCieloK, uCieloK2, uMezcla);
    vec3 refl = mix(rcielo, rc.rgb * (rl.x * uCieE + rl.y * uCieO + rl.z * uSolCol), rr);
    refl = mix(refl, rcielo * .8, racha * .35);
    float F = .02 + .98 * pow(1. - e, 5.);
    vec3 agua = vec3(.010, .034, .040) * (uCieE + uCieO) * .9 + refl * F;
    tierra = mix(tierra, agua, m.x);
    d = mix(d, dl, m.x); z = mix(z, LAGO, m.x);
  }
  float op = 0., tf = d, ve = d;
  // Niebla: el rayo cruza el manto por tramos que se integran exactos; la luz se calcula una sola vez, en su superficie.
  if (uBruma > 0. && z < LAGO + 330. && dir.z < 0.) {
    float ti = max((OJO - LAGO - 330.) / -dir.z, 60.);
    if (ti < d) {
      int M = uPasos > 0 ? 8 : 5; float ds = (d - ti) / float(M), t0 = ti, z0 = OJO + ti * dir.z - LAGO, Tn = 1., tm = 0.;
      vec2 m0 = manto(dir.xy * ti, z0, ds); float x0 = (m0.x - z0 + 34.) / 80.;
      for (int i = 1; i <= M; i++) {
        float t1 = ti + ds * float(i), z1 = OJO + t1 * dir.z - LAGO; vec2 m1 = manto(dir.xy * t1, z1, i == M ? d * .004 : ds);
        float x1 = (m1.x - z1 + 34.) / 80., dx = x1 - x0, xm = clamp(.5 * (x0 + x1), 0., 1.), cu = abs(dx) > .04 ? (cuaja(x1) - cuaja(x0)) / dx : xm * xm * (3. - 2. * xm);
        float b = .5 * (m0.y + m1.y) * uBruma, T1 = exp(-cu * b * ds), w = Tn * (1. - T1), en = dx > 0. ? t0 + ds * clamp(-x0 / dx, 0., 1.) : t0;
        tm += w * (en + min((t1 - en) * .5, .7 / b)); Tn *= T1; x0 = x1; m0 = m1; t0 = t1;
      }
      if (Tn < .997) {
        tf = tm / (1. - Tn); op = 1. - Tn * mix(1., Tn, m.x);        // lo que el lago refleja cruza la niebla dos veces
        float zf = OJO + tf * dir.z - LAGO, fino = tf * .004; vec2 pf = dir.xy * tf; float h = manto(pf, zf, fino).x, hs = manto(pf + uSolDir.xy * 130., zf, fino).x;
        float dentro = clamp((h - zf) / 120., 0., 1.), cresta = .14 + 1.12 * smoothstep(-58., 66., h - hs), sol = porCota((acum(uv.x, tf * 1.06) - acum(uv.x, tf * .94)) / (tf * .12), zf + LAGO + 60.);
        tierra = mix(tierra, amb * mix(1.15, .62, dentro) + uSolCol * (hg(mu, .55) * 1.5 + .085) * sol * mix(1.1, .3, dentro) * cresta, op * filo);
      }
    }
  }
  // Calima: el aire entre el ojo y lo que se ve, con el sol colándose entre las montañas.
  vec3 T = vec3(1.), I = vec3(0.), beta = vec3(.78, 1., 1.42) * uAire;
  ve = mix(metros(cn), mix(d, tf, op), filo);
  int N = uPasos > 0 ? 7 : 5; float s = 90., k = pow(max(ve / s, 1.001), 1. / float(N)), za = OJO + s * dir.z, ra = exp(-(za - LAGO) / 1150.); vec3 aa = acum(uv.x, s);
  for (int i = 0; i < N; i++) {
    float s1 = s * k, zb = OJO + s1 * dir.z - s1 * s1 * 6.8e-8, rb = exp(-(zb - LAGO) / 1150.), rho = abs(zb - za) > 2. ? 1150. * (ra - rb) / (zb - za) : ra; vec3 ab = acum(uv.x, s1);
    vec3 t = exp(-beta * rho * (s1 - s)); I += T * (1. - t) * (amb + fase * porCota((ab - aa) / (s1 - s), .5 * (za + zb))); T *= t; s = s1; za = zb; ra = rb; aa = ab;
  }
  tierra = mix(tierra, tierra * T + I, mix(.30, 1., smoothstep(900., 2600., ve)));      // el castillo y su peñasco quedan casi limpios: el velo es del fondo
  return mix(celeste, tierra, alfa);
}`

// Ruido teselable en cuatro escalas, hecho aquí para no descargar otra textura.
function ruidoTextura(gl, n = 256) {
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const out = new Uint8Array(n * n * 4)
  for (let c = 0; c < 4; c++) {
    const acc = new Float32Array(n * n); let amp = 1, lo = 1e9, hi = -1e9
    for (let g = 4; g <= 64; g *= 2, amp *= .55) {
      const t = Float32Array.from({ length: g * g }, rnd)
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const fx = x / n * g, fy = y / n * g, i = fx | 0, j = fy | 0; let u = fx - i, v = fy - j
        u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10)
        const a = t[j * g + i], b = t[j * g + (i + 1) % g], d = t[((j + 1) % g) * g + i], e = t[((j + 1) % g) * g + (i + 1) % g]
        acc[y * n + x] += amp * ((a + (b - a) * u) * (1 - v) + (d + (e - d) * u) * v)
      }
    }
    for (const v of acc) { if (v < lo) lo = v; if (v > hi) hi = v }
    for (let i = 0; i < acc.length; i++) out[i * 4 + c] = (acc[i] - lo) / (hi - lo) * 255
  }
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, out); gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  return t
}

export const TRI_VS = `#version 300 es
void main() { gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2. - 1., 0., 1.); }`

const EMPACAR = `#version 300 es
precision highp float; uniform sampler2D uA, uB, uC, uD, uE; uniform float uK; uniform int uModo; out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  if (uModo == 2) {
    // La distancia viene en 8 bits tramados. Se promedia por parejas opuestas mientras la superficie siga recta: gana tres bits y no toca las siluetas.
    ivec2 lim = textureSize(uD, 0) - 1; float c = texelFetch(uD, p, 0).r, a = c, n = 1.;
    for (int y = 0; y <= 3; y++) for (int x = -3; x <= 3; x++) { if (y == 0 && x <= 0) continue; ivec2 q = ivec2(x, y); float u = texelFetch(uD, clamp(p + q, ivec2(0), lim), 0).r, v = texelFetch(uD, clamp(p - q, ivec2(0), lim), 0).r; if (abs(u + v - 2. * c) < .0125 && abs(u - v) < .06) { a += u + v; n += 2.; } }
    o = vec4(a / n, 0., 0., 1.); return;
  }
  if (uModo == 3) {
    // El cielo viene en 8 bits con su propia curva (hdri/codifica.py). Se promedia por parejas opuestas mientras el degradado siga recto
    // y se guarda en 10 bits: ni escalones ni bloques, y el borde de cada nube queda como estaba.
    ivec2 lim = textureSize(uA, 0) - 1; vec3 c = texelFetch(uA, p, 0).rgb, a = c; float n = 1., azar = fract(52.982919 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
    for (int i = 0; i < 20; i++) {
      float r = 1.2 + 24. * (float(i) + azar) / 20., t = 2.39996 * float(i) + 6.2832 * azar; ivec2 q = ivec2(round(r * vec2(cos(t), sin(t))));
      vec3 u = texelFetch(uA, clamp(p + q, ivec2(0), lim), 0).rgb, v = texelFetch(uA, clamp(p - q, ivec2(0), lim), 0).rgb, d = max(abs(u + v - 2. * c), abs(u - v) * .28);
      float w = step(max(d.r, max(d.g, d.b)), .0125); a += (u + v) * w; n += 2. * w;
    }
    c = a / n * (4. / 4.8); c = .8 * c / (1. - c);
    o = vec4(pow(c * .25, vec3(1. / 2.2)) + (azar - .5) / 1023., 1.); return;
  }
  o = uModo == 0 ? vec4(texelFetch(uA, p, 0).rgb, texelFetch(uB, p, 0).r)
    : vec4(texelFetch(uA, p, 0).r, texelFetch(uB, p, 0).r, sqrt(mix(pow(texelFetch(uC, p, 0).r, 2.), pow(texelFetch(uE, p, 0).r, 2.), uK)), texelFetch(uD, p, 0).r);
}`

export function crearPaisaje(gl, { url, programa, castillo = '', aviso = () => {} }) {
  let carpeta = castillo && `castillos/${castillo}/`
  const tam = [0, 0], tex = {}, vao = gl.createVertexArray()
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic')
  const empacar = programa(TRI_VS, EMPACAR)
  tex.ruido = ruidoTextura(gl)
  const bajar = async (n) => { const r = await fetch(url(n + (n.includes('cielo_') ? '.avif' : '.webp'))); if (!r.ok) throw new Error(n); return createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }) }
  function subir(img, dentro, formato, mips = false, envolver = gl.CLAMP_TO_EDGE) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    gl.texImage2D(gl.TEXTURE_2D, 0, dentro, formato, gl.UNSIGNED_BYTE, img)
    if (mips) gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, envolver); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    img.close?.(); return t
  }
  const media = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')
  function destino(tam, tipo = gl.RGBA8) {
    const t = gl.createTexture(), n = Math.floor(Math.log2(Math.max(...tam))) + 1
    gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, n, tipo, ...tam)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4)
    const f = gl.createFramebuffer(), antes = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, antes)
    return { t, f, tam }
  }
  function pasar(dst, modo, entradas, k = 0) {
    const vista = gl.getParameter(gl.VIEWPORT), fb = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f); gl.viewport(0, 0, ...dst.tam); gl.useProgram(empacar.p); gl.bindVertexArray(vao)
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.SCISSOR_TEST); gl.colorMask(true, true, true, true)
    entradas.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(empacar.u('u' + 'ABCDE'[i]), i) })
    gl.uniform1i(empacar.u('uModo'), modo); gl.uniform1f(empacar.u('uK'), k); gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, dst.t); gl.generateMipmap(gl.TEXTURE_2D)
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.viewport(...vista)
  }
  const guardadas = new Map(), pedir = (n, f) => { if (!guardadas.has(n)) { const p = bajar(n).then(f); p.catch(() => guardadas.delete(n)); guardadas.set(n, p) } return guardadas.get(n) }
  const gris = (i) => subir(i, gl.R8, gl.RED), plana = (i) => subir(i, gl.RGBA8, gl.RGBA), conMips = (i) => subir(i, gl.RGBA8, gl.RGBA, true)
  const nada = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, nada); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
  const celeste = (i) => { const d = destino([i.width, i.height], gl.RGB10_A2), c = plana(i); pasar(d, 3, [c]); gl.deleteTexture(c); gl.deleteFramebuffer(d.f); return d.t }
  // Sol medio del aire entre el ojo y cada distancia: con él cada tramo de calima se integra exacto, sin grano.
  function acumular(img) {
    const n = 256, c = Object.assign(document.createElement('canvas'), { width: n, height: n }).getContext('2d', { willReadFrequently: true }); c.drawImage(img, 0, 0); img.close?.()
    const p = c.getImageData(0, 0, n, n).data, o = new Float32Array(p.length)
    for (let i = 0; i < n * 4; i++) for (let y = 0, P = 0, a = 0; y < n; y++) { const s = 60 * Math.exp(6.3099 * (y + .5) / n), j = y * n * 4 + i; P += p[j] / 255 * (s - a); a = s; o[j] = P / s }
    return o
  }
  function ponerRayos(r) {
    const nueva = !tex.rayos; tex.rayos ||= gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex.rayos); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4)
    if (!nueva) { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 256, 256, gl.RGBA, gl.FLOAT, r); return }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 256, 256, 0, gl.RGBA, gl.FLOAT, r); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
  }
  // Subir una placa ocupa la tarjeta entera: con un respiro entre una y otra, el reloj de la entrada o la escena no se detienen.
  const respiro = () => new Promise((r) => setTimeout(r, 30))
  // Dos juegos de placas: la vista general y la fina del castillo. Cada uno guarda sus grises crudos para poder cambiar de sol.
  function juego(sufijo) {
    const J = { listo: null, tam: [0, 0] }, de = carpeta
    J.cargar = () => J.listo ||= Promise.all(['color', 'masc', 'cieloE', 'cieloO', 'prof'].map((n) => bajar(de + n + sufijo))).then(async ([c, m, e, o, d]) => {
      J.tam = [c.width, c.height]; const ct = plana(c); await respiro(); J.masc = sufijo ? plana(m) : conMips(m); J.e = gris(e); await respiro(); J.o = gris(o); await respiro(); J.d = gris(d); await respiro()
      J.color = destino(J.tam); J.luz = destino(J.tam); pasar(J.color, 0, [ct, J.masc]); gl.deleteTexture(ct); await respiro(); J.dist = destino(J.tam, media ? gl.R16F : gl.R8); pasar(J.dist, 2, [nada, nada, nada, J.d]); return J
    })
    J.sol = (h) => pedir(`${de}sol_${h.sol}${sufijo}`, gris); J.fuego = (h) => h.noche > .3 ? pedir(de + 'fuego' + sufijo, conMips) : nada
    J.soltar = () => J.listo?.then(() => { for (const t of [J.color.t, J.luz.t, J.dist.t, J.masc, J.e, J.o, J.d]) gl.deleteTexture(t); for (const d of [J.color, J.luz, J.dist]) gl.deleteFramebuffer(d.f); for (const [n, p] of guardadas) if (n.startsWith(de) && /^sol_|^fuego/.test(n.slice(de.length)) && n.endsWith('_i') === !!sufijo) { guardadas.delete(n); p.then((t) => gl.deleteTexture(t), () => {}) } }, () => {})
    J.pintar = (a, b, k) => pasar(J.luz, 1, [J.e, J.o, a, J.d, b], k)
    return J
  }
  let general = juego(''), fina = juego('_i')
  let pasos = 1, detalle = 0, tDet = 0, puesta = null, mezcla = 0, fino = Promise.resolve()
  tex.colorI = tex.luzI = tex.fuego = tex.fuegoI = tex.distI = nada
  const traer = (h) => Promise.all([general.sol(h), pedir('rayos_' + h.sol, acumular), pedir('cielo_' + h.cielo, celeste), general.fuego(h)]).then(([sol, ray, cie, fue]) => ({ sol, ray, cie, fue, h: { sol: h.sol, noche: h.noche } }))
  const traerFina = (h, f = fina) => f.cargar().then(() => Promise.all([f.sol(h), f.fuego(h)])).then(([solI, fueI]) => ({ solI, fueI }))
  function pintar(a, b, k) {
    if (a.sol !== b.sol || puesta !== a.sol) { general.pintar(a.sol, b.sol, k); if (detalle) fina.pintar(a.solI || b.solI, b.solI || a.solI, k); ponerRayos(k > 0 && a.ray !== b.ray ? a.ray.map((v, i) => v + (b.ray[i] - v) * k) : a.ray); puesta = k ? null : a.sol }
    tex.cielo = a.cie; tex.cielo2 = b.cie; tex.luz = general.luz.t; mezcla = k; const f = b.fue !== nada ? b : a; tex.fuego = f.fue; tex.fuegoI = f.fueI || nada
  }
  let actual = null
  return {
    tex, tam, calidad(n) { pasos = n },
    async preparar(h) { const [a] = await Promise.all([traer(h), general.cargar()]); [tam[0], tam[1]] = general.tam; tex.color = general.color.t; tex.masc = general.masc; tex.dist = general.dist.t; actual = a; pintar(a, a, 0); aviso(); return true },
    // La placa fina del castillo llega cuando la escena ya se ve, y entra fundida.
    async castillo(n, h) {
      const antes = general, base = carpeta; carpeta = n && `castillos/${n}/`; general = juego(''); const f = juego('_i')
      try { [actual] = await Promise.all([traer(h), general.cargar()]) } catch (x) { general = antes; carpeta = base; throw x }
      tex.color = general.color.t; tex.masc = general.masc; tex.dist = general.dist.t; tex.colorI = tex.luzI = tex.distI = nada; detalle = 0; puesta = null; pintar(actual, actual, 0); antes.soltar(); fina.soltar(); fina = f
    },
    cargarDetalle() { const f = fina; return fino = (async () => { const s = await traerFina(actual.h, f); if (f !== fina) return; Object.assign(actual, s); tex.colorI = f.color.t; tex.luzI = f.luz.t; tex.distI = f.dist.t; detalle = 1; tDet = performance.now(); puesta = null; pintar(actual, actual, 0); aviso() })() },
    // Cambio de hora: trae lo que falta y devuelve la función que pinta cada paso de la mezcla.
    async hacia(h) { await fino.catch(() => {}); const a = actual, b = await traer(h); if (detalle) Object.assign(b, await traerFina(h)); return (k) => { if (k >= 1) { actual = b; puesta = null; pintar(b, b, 0) } else pintar(a, b, k) } },
    // Enlaza las placas desde la unidad n y entrega los uniformes de la hora.
    enlazar(p, h, t, n = 0) {
      const lista = [['uColor', tex.color], ['uLuz', tex.luz], ['uMasc', tex.masc], ['uCielo', tex.cielo], ['uCielo2', tex.cielo2], ['uRayos', tex.rayos], ['uRuido', tex.ruido], ['uColorI', tex.colorI], ['uLuzI', tex.luzI], ['uFuego', tex.fuego], ['uFuegoI', tex.fuegoI], ['uDist', tex.dist], ['uDistI', tex.distI]]
      lista.forEach(([u, x], i) => { gl.activeTexture(gl.TEXTURE0 + n + i); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(p.u(u), n + i) })
      const [a, e] = h.solDir.map((v) => v * Math.PI / 180)
      gl.uniform3f(p.u('uSolDir'), Math.sin(a) * Math.cos(e), Math.cos(a) * Math.cos(e), Math.sin(e))
      gl.uniform3fv(p.u('uSolCol'), h.solCol); gl.uniform3fv(p.u('uCieE'), h.cieloE); gl.uniform3fv(p.u('uCieO'), h.cieloO); gl.uniform3fv(p.u('uAireCol'), h.aire)
      gl.uniform1f(p.u('uT'), t); gl.uniform1f(p.u('uBruma'), h.bruma); gl.uniform1f(p.u('uAire'), h.calima); gl.uniform1f(p.u('uMezcla'), mezcla); gl.uniform3fv(p.u('uCieloK'), h.luzCielo); gl.uniform3fv(p.u('uCieloK2'), h.luzCielo); gl.uniform1f(p.u('uNoche'), h.noche); const fg = Math.max(0, h.noche - .3) * 1.4; gl.uniform3f(p.u('uFuegoCol'), 5.2 * fg, 2.35 * fg, .74 * fg); gl.uniform1i(p.u('uPasos'), pasos); gl.uniform1f(p.u('uDetalle'), detalle && Math.min(1, (performance.now() - tDet) / 900))
      gl.activeTexture(gl.TEXTURE0); return n + lista.length
    },
  }
}

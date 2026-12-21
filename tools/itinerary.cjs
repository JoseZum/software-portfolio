// node tools/itinerary.cjs <directory of the Musée Condé scans> <directory of transparent marks>
// Cut the miniatures at print resolution. All the pen paths use a 480-unit-wide
// proof of each folio. The second coordinate system is the 1000 × 1120 itinerary.
// Source images, colour adaptations and references are listed in sources.html.
const sharp = require('sharp')
const path = require('node:path')
const fs = require('node:fs')
const [scans, marks] = process.argv.slice(2)
const art = path.join(__dirname, '../art')
const plates = {
  school: [4, [154,185,206,102], 'M155 269L156 257 164 253 168 247 174 245 180 256 186 248 189 251 189 238 191 236 191 224 192 225 193 235 194 222 197 235 199 231 199 224 200 232 201 232 201 239 204 234 205 222 207 224 214 224 219 209 220 201 221 209 223 222 229 222 231 219 234 226 237 226 237 220 235 218 237 217 235 213 238 213 240 206 242 204 244 185 246 205 251 208 252 213 255 215 251 219 252 230 255 227 258 232 262 232 263 225 264 233 266 230 269 239 272 237 273 233 275 238 276 219 277 214 278 226 278 239 282 240 285 235 291 254 295 255 294 252 298 243 302 253 302 260 304 256 308 258 314 253 318 245 327 249 330 250 334 247 338 244 346 249 350 248 352 251 357 250 359 256 359 263Q342 273 327 274T294 283L251 286 207 279 167 278Z'],
  palace: [6, [84,227,197,147], 'M84 343L85 317 91 301 92 296 93 302 96 303 96 297 97 302 100 302 100 296 101 302 106 302 106 296 107 302 112 302 113 303 114 302 115 287 119 281 120 268 122 268 123 276 127 278 128 263 130 264 131 270 132 270 136 247 138 267 141 273 143 262 148 249 149 237 151 251 153 256 154 237 156 250 163 270 170 271 170 261 173 254 174 247 176 238 177 230 179 242 178 247 182 262 181 269 188 271 188 263 189 270 193 270 193 264 195 265 196 270 200 259 201 256 203 267 214 271 217 258 218 258 220 265 222 266 224 254 226 266 229 267 231 258 232 268 236 270 237 266 239 268 246 277 251 277 251 267 262 238 264 231 266 245 276 267 275 277 280 277 280 336Q260 346 233 348T175 364L123 373 97 370 85 361Z'],
  hall: [6, [261,181,146,167], 'M261 277L293 276 293 273 295 273 296 276 302 275 308 261 309 256 310 265 316 278 317 269 318 269 318 278 321 278 322 268 326 274 332 274 335 269 340 283 344 284 344 247 346 237 348 244 349 226 351 237 353 245 357 240 360 234 361 209 363 223 365 202 366 182 367 205 369 218 370 224 370 233 375 235 376 228 377 243 381 242 381 240 383 246 385 233 386 245 389 247 388 288 395 263 399 282 404 267 406 288 407 327 377 339 339 341 292 344 261 347Z'],
  castle: [9, [159,186,224,218], 'M160 364L160 341 163 341 164 339 167 340 169 336 171 342 176 340 177 342 178 320 181 318 181 305 183 305 184 314 190 305 200 303 202 300 203 303 205 304 206 298 208 299 209 311 214 320 211 321 212 339 215 340 217 335 218 334 218 276 215 270 215 257 219 257 228 233 229 205 230 229 232 234 234 232 235 242 238 201 239 226 242 237 243 234 245 235 245 250 248 250 249 245 251 246 251 257 253 258 257 221 258 246 262 263 264 261 264 256 266 256 266 262 270 260 270 243 272 243 272 251 277 216 279 242 282 251 282 258 288 251 289 240 293 228 295 214 297 235 300 233 301 222 304 222 303 236 307 236 311 206 312 187 313 207 317 228 318 219 320 219 320 236 324 246 328 234 329 245 334 245 336 235 338 239 340 238 341 230 343 230 343 243 347 240 352 220 353 203 354 221 359 239 361 237 361 253 365 254 365 268 362 280 363 343 367 364 382 367 382 388 360 391 332 396 298 398 268 394 222 399 196 403 160 395Z'],
  grove: [4, [100,202,61,108], 'M101 218L108 216 112 211 115 211 117 202 122 211 129 215 126 219 137 222 132 224 135 228 127 235 144 225 148 226 145 238 159 235 156 240 158 245 151 248 159 249 158 253 152 255 155 262 149 267 152 276 147 279 147 303 145 303 145 279 141 281 139 307 136 308 137 280 130 286 127 309 125 307 125 285 121 286 119 309 116 309 117 281 113 289 111 309 109 307 110 280 103 276 101 271 102 252 105 246 102 240 106 231 101 229Z'],
  flock: [7, [244,439,117,101], 'M245 509L256 504 271 496 283 494 288 475 297 469 300 455 308 451 309 441 315 441 319 440 333 447 332 450 319 449 319 455 326 462 341 458 342 463 329 467 328 477 334 478 342 487 355 497 359 509 354 516 337 512 318 521 319 532 315 537 295 538 289 535 249 538 251 531 268 519Z'],
  sheep: [7, [181,510,56,31], 'M181 522Q185 512 199 515L210 519 215 523 210 531 205 536 197 536 194 532 187 535 182 533ZM220 521Q216 508 225 512L235 516 236 525 230 533 221 530Z'],
}
const svg = (w,h,view,body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="${view}" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`)
const uri = buf => 'data:image/png;base64,'+buf.toString('base64')
async function cut([n,box,d]) {
  const file = path.join(scans,`0${4+n*2}_MS_65_F${n}_V.jpg`)
  const [left,top,width,height] = box.map(k=>k*3)
  const mask = svg(width,height,box.join(' '),`<path d="${d}"/>`)
  // Restore the pale masonry and blue tiles before the page multiplies them by vellum.
  const {data,info} = await sharp(file).resize(1440).extract({left,top,width,height})
    .modulate({saturation:1.22}).linear(1.27,-32).sharpen(.88)
    .composite([{input:mask,blend:'dest-in'}]).raw().toBuffer({resolveWithObject:true})
  // Let the new sky show through between spires and through the foliage.
  if (n!==7) for(let i=0; i<data.length; i+=4) {
    const blue = data[i+2] - Math.max(data[i],data[i+1])
    if (blue>28) data[i+3] *= Math.max(0,1-(blue-28)/50)
  }
  return uri(await sharp(data,{raw:info}).png().toBuffer())
}
const use = (name,x,y,k=1,flip=false) => `<use xlink:href="#${name}" transform="translate(${x} ${y}) scale(${flip?-k:k} ${k})"/>`

const ornaments = `
  <linearGradient id="cloth" x2="1" y2=".12">
    <stop stop-color="#e1b775"/><stop offset=".09" stop-color="#ffffef"/>
    <stop offset=".54" stop-color="#fffdec"/><stop offset=".86" stop-color="#e9ca92"/>
    <stop offset="1" stop-color="#fffae7"/>
  </linearGradient>
  <linearGradient id="gold" x2=".2" y2="1">
    <stop stop-color="#fff1aa"/><stop offset=".55" stop-color="#ecb84d"/><stop offset="1" stop-color="#ab6222"/>
  </linearGradient>
  <radialGradient id="moss">
    <stop stop-color="#90a761" stop-opacity=".94"/><stop offset=".67" stop-color="#96a961" stop-opacity=".76"/>
    <stop offset="1" stop-color="#889542" stop-opacity="0"/>
  </radialGradient>
  <g id="bud" stroke="#613319" stroke-width="1.5" fill="url(#gold)">
    <path d="M0 17Q-22 0-7 1L-10-6Q-4-8 0-1Q5-8 10-6L8 1Q22 0 0 17Z"/>
    <path d="M-8 3Q-1 5 0 16Q1 6 7 3M0 2V-9" fill="none"/><circle cy="-11" r="4" fill="#9b2c1c"/>
  </g>
  <g id="scroll" stroke="#63351e" stroke-width="3">
    <path d="M259 52Q186 79 93 44L122 92 69 112Q198 159 286 120L287 59" fill="#ab3623"/>
    <path d="M250 63Q177 84 110 60L133 96 91 111Q197 147 274 116" stroke="#ffdc78" stroke-width="4" fill="none"/>
    <path d="M215 95L281 120 272 63" fill="#672819"/>
    <path d="M220 16Q247 0 310 16L303 36 226 48" fill="url(#gold)"/>
    <path d="M106 56L124 89M98 111L128 115M201 68L200 118M194 77L191 106M185 82L182 96" fill="none" stroke-width="2"/>
  </g>
  <g id="sprout" fill="none" stroke="#414821" stroke-width="2">
    <path d="M-8-3Q0-3 0 1Q-1-7-5-10M0 2Q0-11 5-15M2 0Q6-6 9-6M-12 3L1 4M7 3L11 3"/>
  </g>
  <g id="tuft" fill="none" stroke="#3b522b" stroke-width="2">
    <path d="M-19-14Q-8-2 0 0Q-6-17-4-33M0 0Q4-11 2-36M-1-2Q-14-14-14-28M1 0Q7-23 16-24M4 0Q13-9 21-9M4-2Q13-15 10-35"/>
    <path d="M-14-28L-16-36M2-35L4-46M10-35L9-42" stroke="#893a1c" stroke-width="4"/>
  </g>
  <g id="bird" fill="#412d22">
    <path d="M0 0Q12-5 23 6Q32-8 46-8Q31-2 23 12Q14 2 0 0"/>
  </g>
  <g id="pole" stroke="#563315" stroke-width="2">
    <path d="M-3 210V0H3L2 210Z" fill="url(#gold)"/>
    <path d="M0-22Q2-17 9-10L4-5H-4L-9-10Z" fill="url(#gold)"/>
    <path d="M-7-5H7V0H-7Z" fill="#b27527"/>
  </g>
  <g id="finial">
    <path d="M0 0Q15-5 45-1L70 0Q33 4 0 0" fill="#85321f"/>
    <path d="M-11 0L-3-8 7 0-3 8Z" fill="#bb7620" stroke="#71341b" stroke-width="2"/>
    <circle cx="-17" r="2.8" fill="#972918"/>
  </g>
`
function banner(mark,x,y,w,h,ink) {
  return `<g transform="translate(${x} ${y})">
    ${use('pole',0,0)}
    <g stroke="#412414" stroke-width="2.2">
      <path d="M3 4C41-8 ${w-22} 17 ${w+28} 3L${w+11} ${h*.47}L${w+32} ${h+7}Q${w} ${h+13} ${w-17} ${h+5}T3 ${h}Z" fill="${ink}"/>
      <path d="M3 4C40-10 ${w-30} 14 ${w} 5L${w-2} ${h+5}Q${w-18} ${h+15} ${w-48} ${h+5}T3 ${h}Z" fill="url(#cloth)"/>
      <path d="M9 9C40 1 ${w-28} 20 ${w-6} 12L${w-8} ${h}Q${w-32} ${h+6} ${w-46} ${h}T9 ${h-6}Z" fill="none" stroke="${ink}" stroke-width="3"/>
    </g>
    <use xlink:href="#${mark}" x="16" y="14" width="${w-30}" height="${h-25}"/>
  </g>`
}
function title() {
  return `${use('scroll',0,0)}${use('scroll',1000,0,1,true)}
    <path d="M216 18Q244 25 292 21Q501 7 712 22Q757 25 784 18L790 96Q764 110 665 103Q466 98 318 105Q233 108 210 96Z" fill="url(#cloth)" stroke="#623219" stroke-width="3"/>
    <path d="M222 26Q251 33 298 28Q498 15 712 29Q752 34 778 26M219 91Q255 101 317 96Q505 90 677 96Q763 102 781 91" fill="none" stroke="#bc7b29" stroke-width="3"/>
    ${use('bud',248,58,1.3)}${use('bud',752,58,1.3)}`
}
function road(d) {
  return `<g fill="none" stroke-linecap="round">
    <path d="${d}" stroke="#683f1d" stroke-width="30"/>
    <path d="${d}" stroke="#e6b461" stroke-width="26"/>
    <path d="${d}" stroke="#fff1ad" stroke-width="20"/>
    <path d="${d}" stroke="#a22a1b" stroke-width="6.5" stroke-dasharray="11 15"/>
  </g>`
}

function crossing() {
  const stream = 'M-22 720C115 675 184 792 347 763S502 722 616 735S808 810 1028 714'
  const arch = `<path d="M0 42V33C0-9 37-9 37 33V42" fill="#1b4450" stroke="#492716" stroke-width="2"/>
    <path d="M-6 38V32C-6-12 43-12 43 32V38" fill="none" stroke="#301a14" stroke-width="3"/>
    <path d="M-5 22L0 24M-3 14L2 17M2 6L6 11M9 0L12 7M18-2V6M27 0L25 7M35 6L31 10M41 14L36 17M37 23L42 22" stroke="#583215" stroke-width="2"/>`
  return `<defs>
      <clipPath id="ford"><path d="M0 602H1000V863H0Z"/></clipPath>
      <g id="arch">${arch}</g>
    </defs>
    <g clip-path="url(#ford)">
      <g fill="none">
        <path d="${stream}" stroke="#788a47" stroke-width="118" opacity=".48"/>
        <path d="${stream}" stroke="#69512c" stroke-width="95"/>
        <path d="${stream}" stroke="#eccb80" stroke-width="89"/>
        <path d="${stream}" stroke="#25484a" stroke-width="78"/>
        <path d="${stream}" stroke="#488d98" stroke-width="72"/>
        <path d="${stream}" stroke="#85bec2" stroke-width="57"/>
        ${Array.from({length:9},(_,i)=>`<path d="${stream}" transform="translate(0 ${i*7.8-31})" stroke="${i%2?'#d8e9d8':'#307385'}" stroke-dasharray="${26+i*7} 10 8 12" stroke-dashoffset="${i*13}" stroke-width="${1.5+i%3*.6}"/>`).join('')}
      </g>
    </g>
    <g transform="matrix(.90 -.52 .18 1 391 793)" stroke="#503421" stroke-width="2.6">
      <path fill="#ad8e65" d="M-4-6L233-5 259 35 19 36Z"/>
      <path fill="#f8df9d" d="M-4-5L232-5 258 23 16 24Z"/>
      <path d="M10 9H244" stroke="#a22a1b" stroke-width="5" stroke-dasharray="9 15"/>
      <path d="M-5-4L231-4 230-15Q112-29-6-16ZM16 23Q133 10 253 22L254 66H16Z" fill="#ddd0ac"/>
      ${[27,84,141,198].map(x=>use('arch',x,24)).join('')}
      <path d="M-10-16Q117-31 236-15M14 21Q137 7 258 19" fill="none" stroke-width="5" stroke="#744526"/>
      <path d="M-10-18Q117-33 236-17M14 19Q137 5 258 17" fill="none" stroke-width="3" stroke="#fff4cb"/>
      ${[15,73,130,187,245].map(x=>`<path d="M${x} 40v25l7 5 5-5V40l-5-11Z" fill="#aa8357"/><path d="M${x} 40l7 3 5-3m-5 3v26" fill="none"/>`).join('')}
    </g>
    ${use('tuft',59,683,.85)}${use('tuft',185,718,.66)}${use('tuft',357,719,.9)}${use('tuft',649,700,.86)}
    ${use('tuft',859,713,.76)}${use('tuft',938,692,.6)}${use('tuft',64,767,.8)}${use('tuft',335,815,.56)}
    ${use('tuft',564,793,.8)}${use('tuft',891,802,.93)}${use('tuft',925,798,.7)}
    <g transform="translate(723 753)" stroke="#522911" stroke-width="3">
      <path d="M-63-4Q-18 8 57-6L42 14Q-5 20-43 15Z" fill="#a76230"/>
      <path d="M-53 5Q-7 16 50 3" stroke="#e9ab49" fill="none"/>
      <path d="M-4 2V-97M-38-79L46-83M-58-3L-5-87 51-6" fill="none"/>
      <path d="M-3-96Q13-105 36-94L19-93 26-85-3-88Z" fill="#ab3022"/>
      <path d="M-37-79L42-82Q17-50 40-14Q1-22-40-12Q-18-52-37-79Z" fill="url(#cloth)"/>
      <use xlink:href="#datalitica" x="-22" y="-70" width="44" height="44"/>
    </g>`
}
function date(x,y,w) {
  return use('finial',x-w,y,1,true)+use('finial',x+w,y)
}
function grass(groups) {
  return groups.map(([x,y,w,h])=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="url(#moss)"/>`).join('')
}
function landscape() {
  return `
    ${grass([[248,342,255,65],[140,374,148,54],[424,386,83,53],[769,605,249,81],[864,647,123,57],[220,1061,232,49],[335,1018,170,58],[168,682,201,31],[808,821,185,35],[160,817,153,34]])}
    ${use('grove',32,235,1.18)}
    ${use('grove',82,282,.94,true)}
    ${use('grove',453,283,.8,true)}
    ${use('grove',378,319,.75)}
    ${use('grove',965,518,.95,true)}
    ${use('grove',548,503,.78)}
    ${use('grove',998,484,1.52,true)}
    ${use('grove',24,975,1.05)}
    ${use('grove',123,996,.75,true)}
    ${use('grove',366,904,1.13,true)}
    ${use('grove',349,964,.82)}
    ${road('M315 345C300 373 210 368 227 402S361 418 411 435C487 458 519 459 511 535S530 593 591 607C693 634 651 659 595 684')}
    ${road('M415 791C382 825 445 831 469 913S441 993 336 1035')}
    ${use('school',35,157,2.05)}
    ${use('hall',767,374,1.29)}
    ${use('palace',566,401,1.52)}
    ${use('castle',363,787,1.42,true)}
    ${banner('tec',56,155,119,69,'#1e4066')}
    ${banner('tee',633,394,85,79,'#183f68')}
    ${banner('upside',277,866,126,64,'#a32b1d')}
    ${use('grove',13,295,.86)}
    ${use('grove',992,553,1.02,true)}
    ${use('grove',63,994,.9,true)}
    ${use('flock',974,609,.82,true)}
    ${use('sheep',804,681,1.1)}
    ${use('sheep',181,656,1.06,true)}
    ${crossing()}
    ${[[19,375],[91,405],[151,388],[175,413],[265,405],[395,398],[491,437],[551,525],[569,618],[578,639],[778,645],[982,689],[498,691],[271,715],[40,795],[163,839],[205,816],[489,1001],[422,1023],[400,1062],[284,1089],[99,1099],[46,1086],[971,825],[952,841],[624,823],[647,831],[557,809]].map(([x,y],i)=>use('sprout',x,y,.6+(i%4)*.18,i%2)).join('')}
    ${use('bird',338,198,.56)}${use('bird',361,170,.96)}${use('bird',405,183,.7)}
    ${use('bird',537,396,.88)}${use('bird',577,383,.61)}
    ${use('bird',18,830,.58)}${use('bird',45,815,.64)}
    ${date(723,181,81)}${date(251,468,157)}${date(740,875,175)}
    ${title()}`
}
async function build() {
  const cuts = await Promise.all(Object.entries(plates).map(async ([id,item])=>{
    const [,,w,h]=item[1]
    return `<image id="${id}" width="${w}" height="${h}" xlink:href="${await cut(item)}"/>`
  }))
  for(const id of ['tec','tee','upside','datalitica']) {
    const file = id==='datalitica'?'datalitica-symbol-ink':id
    const png = fs.readFileSync(path.join(marks,file+'.png'))
    const {width,height} = await sharp(png).metadata()
    cuts.push(`<symbol id="${id}" viewBox="0 0 ${width} ${height}"><image width="${width}" height="${height}" xlink:href="${uri(png)}"/></symbol>`)
  }
  const sheet = svg(2000,2240,'0 0 1000 1120',`<defs>${ornaments}${cuts.join('')}</defs>${landscape()}`)
  await sharp(sheet).resize(1600).webp({quality:87,alphaQuality:68,smartSubsample:true,effort:6}).toFile(path.join(art,'itinerary.webp'))
}
build().catch(err=>{console.error(err); process.exitCode=1})

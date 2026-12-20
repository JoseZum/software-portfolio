// Dies for the binding and the paper volvelle. Build with Sharp + fontkit, outside the reader.
// All cuts use the manuscript edition, the unmodified museum scans and the local typefaces.
// NODE_PATH=.../node_modules node tools/bind.cjs [../Medieval-Assets]
const sharp = require('sharp')
const fontkit = require('fontkit')
const path = require('node:path')
const fs = require('node:fs')
const root = path.join(__dirname, '..')
fs.mkdirSync(path.join(root,'art','phone'),{recursive:true})
const art = name => sharp(path.join(root, 'art', name + '.webp'))
const library = path.resolve(process.argv.slice(2).find(f => !f.startsWith('--')) || path.join(root, '../Medieval-Assets'))
const scan = id => sharp(path.join(library, require(path.join(library, 'credits.json')).find(r => r.id == id).file))
const box = (left, top, width, height) => ({ left, top, width, height })
const save = async (name, picture, quality = 84) => {
  const out = await picture.webp({ quality, alphaQuality: 86, effort: 6 }).toFile(path.join(root, 'art/hours-' + name + '.webp'))
  console.log(name, out.width, out.height, Math.round(out.size / 1024) + ' KiB')
}
const svg = (w, h, body, width=w, height=h) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${w} ${h}">${body}</svg>`)
const fill = (d, c='white') => `<path fill-rule="evenodd" d="${d}" fill="${c}"/>`
const line = (d, w=2, c='white') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const circle = (x, y, r, w=0, c='white') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${w?'none':c}" stroke="${c}" stroke-width="${w}"/>`
const group = (t, body) => `<g transform="${t}">${body}</g>`
const at = (x, y, body, s=1, r=0) => group(`translate(${x} ${y}) rotate(${r}) scale(${s})`,body)
const repeat = (n, draw) => Array.from({length:n}, (_,i)=>draw(i)).join('')
const flip = (body) => body + group('scale(-1 1)',body)
const polar = (n, draw) => repeat(n, i => group('rotate(' + i * 360 / n + ')', draw(i)))
const clamp = x => Math.max(0, Math.min(255, Math.round(x)))
const pixels = async (pic, fn) => {
  const { data, info } = await pic.ensureAlpha().raw().toBuffer({resolveWithObject:true})
  for (let p=0; p<data.length; p+=4) {
    const values=fn(data[p],data[p+1],data[p+2],data[p+3],(p>>2)%info.width,Math.floor((p>>2)/info.width))
    for (let k=0;k<4;k++) data[p+k]=clamp(values[k])
  }
  return sharp(data,{raw:info})
}
// A narrow uninked paper lip, cut around the silhouette. Close tiny holes between the rays first.
async function paper(pic, width, lip, seal = 1) {
  const print = await pic.resize(width).extend({top:lip*2,right:lip*2,bottom:lip*2,left:lip*2,background:'#0000'}).ensureAlpha().png().toBuffer()
  const alpha = await sharp(print).extractChannel('alpha').png().toBuffer()
  const {data: mask, info} = await sharp(alpha).blur(seal).greyscale().raw().toBuffer({resolveWithObject:true})
  const data = Buffer.alloc(mask.length)
  for (let i=0;i<mask.length;i++) if (mask[i]>100) {
    for (let dx=-lip;dx<=lip;dx++) for (let dy=-lip;dy<=lip;dy++) {
      if (dx*dx+dy*dy<=lip*lip) data[i+dy*info.width+dx]=255
    }
  }
  const blank = await sharp({create:{width:info.width,height:info.height,channels:3,background:'#f3daa4'}})
    .joinChannel(data,{raw:{width:info.width,height:info.height,channels:1}}).png().toBuffer()
  return sharp(blank).composite([{input:print}])
}
async function theatre() {
  // Burgkmair, The First Four Trombones. The broad cloud at the right and a small bank further left.
  const clouds = await scan(430642).extract(box(0,692,1647,550)).png().toBuffer()
  const shapes = [
    'M1158 181Q1148 169 1163 157C1164 119 1187 111 1219 106Q1227 76 1251 72Q1263 55 1306 54Q1350 31 1375 56Q1427 28 1445 73Q1487 99 1491 146Q1484 171 1447 168Q1443 197 1410 195Q1388 223 1365 214Q1346 226 1300 211Q1294 196 1276 200Q1261 210 1283 232Q1243 230 1234 217L1230 231Q1206 242 1198 223Q1191 205 1173 197Q1158 196 1158 181Z',
    'M881 327Q909 294 941 296Q948 273 973 264Q978 242 1006 255Q1020 241 1033 244Q1059 218 1101 229Q1112 190 1159 201Q1190 195 1202 235Q1230 232 1238 257Q1263 256 1268 289Q1270 323 1214 322Q1245 350 1233 366L1211 367Q1214 394 1187 401Q1165 405 1155 383Q1129 403 1116 392Q1080 407 1072 380Q1037 395 1020 371Q1018 390 978 389L960 376Q934 400 897 366Q882 369 877 356Z'
  ]
  for(const [i,d] of shapes.entries()) {
    const cloud = await sharp(clouds).composite([{input:svg(1647,550,fill(d)),blend:'dest-in'}]).png().toBuffer()
    const buff = await sharp(cloud).trim({threshold:1}).png().toBuffer()
    const amber = await pixels(sharp(buff),(r,g,b,a)=>[r*1.06+1,g,b*.93,a])
    await save('mist-'+i,await paper(amber,320,3),86)
  }
  const sun = await pixels(art('opening/sol'),(r,g,b,a,x,y)=>[r,g*.94,b*.82,Math.hypot(x-218,y-222)<100?a:a<139?0:a])
  await save('sol',await paper(sun,320,3,2.2),82)
  const moon = await pixels(art('opening/luna'),(r,g,b,a)=>[r*.79+6,g*.9+14,b*.86+r*.29+23,a])
  await save('luna',await paper(moon,152,3),88)
  // The azurite in the initial M. Rotate it so the finer gilding lies above the skyline.
  const blue = await pixels(sharp(await scan(105764).extract(box(318,285,352,584)).png().toBuffer()).rotate(90).resize(640,640,{fit:'fill'}),
    (r,g,b,a,x,y)=>[r*.79+9,g*.97+4,b*.96+2,255])
  await save('azurite',blue,73)
  // Retain the individual roofs and chimneys. Continue the little riverbank down to the rim.
  const city = await pixels(art('nuremberg').resize(960), (r,g,b,a,x,y)=>{
    if ((y<100 || x<440 && y<175 || x<270 && y<260 || x>700 && y<197) && r>180 && g>160 && b>132) a=0
    if(x<193 && y<243 && (x<94 || x>120)) a=0
    return [r*1.08+2,g*1.04+4,b*.95, a]
  })
  const rooftops = await city.extract(box(123,0,710,490)).png().toBuffer()
  await save('city',await paper(sharp(rooftops),712,3,1),78)
}


// A press for the gilt stamps, grooves and pierced corner plates. Light grazes each edge of
// the die from the upper left. Sample the imperfections from the same hide as the open book.
const mask = async (w,h,body,W,H) => sharp(svg(w,h,body,W,H)).extractChannel('alpha').raw().toBuffer()
const blur = (data,width,height,r) => sharp(data,{raw:{width,height,channels:1}}).blur(r).greyscale().raw().toBuffer()
async function press(w,h,factor,layers,skin) {
  const W=Math.round(w*factor), H=Math.round(h*factor)
  const grain = await art('binding').resize(W,H,{fit:'cover',position:'centre'}).greyscale().raw().toBuffer()
  const low = await blur(grain,W,H,5)
  const bytes = Buffer.alloc(W*H*4)
  if(skin) for (let y=0;y<H;y++) for (let x=0;x<W;x++) {
    const i=y*W+x
    const rgb=skin(x/factor, y/factor, (grain[i]-low[i])*1.38+(low[i]-98)*.91)
    bytes.set([...rgb.map(clamp),255],i*4)
  }
  for (const [type,body] of layers) {
    if(!body) continue
    const metal = type==='plate'
    const cut = type==='groove'
    const gold = type==='foil'
    const m=await mask(w,h,body,W,H)
    const edge=await blur(m,W,H,(metal?2:1)*factor)
    const shadow=await blur(m,W,H,(metal?5.2:2.4)*factor)
    const off=Math.round(factor*(metal?4:1.8))
    for(let i=W;i<grain.length-W;i++){
      const x=i%W/factor, y=(i/W)/factor
      const a=m[i]/255, shade=(shadow[i-off*(W+1)]||0)/255
      if(!a&&!edge[i]&&!shade) continue
      const slope=(edge[i+1]+edge[i+W]-edge[i-1]-edge[i-W])*.63
      const soft=(shadow[i+1]+shadow[i+W]-shadow[i-1]-shadow[i-W])*.8
      const light = slope+soft
      const grainy = (grain[i]-low[i])*(metal?.52:1.4)+(low[i]-98)*.44
      const shine= .55+.25*Math.sin((x+y*.55)/69)+.11*Math.sin((x+y*.5)/21)+.13*Math.cos(y/42)
      const brassy= (metal?121:gold?160:124)+shine*(metal?89:75)+grainy
      const tint=brassy+light*(metal?1.35:.85)
      let tone=[tint+11,tint*.82-8,tint*.56-26]
      if(type==='red') tone=[99+light+grainy,18+light,12+light]
      if(type==='enamel') tone=[9+light,38+light+grainy,48+light+grainy]
      const coverage=bytes[i*4+3]/255
      const opacity = cut?coverage:a+coverage*(1-a)
      for(let j=0;j<3;j++) {
        const base=bytes[i*4+j]
        const under=cut ? base*(1-.55*a)-light*.4 :
          base*(1-shade*(metal?.91:.74)) + (metal?0:-.22*light)
        bytes[i*4+j] = clamp(((cut?0:a*tone[j])+(cut?1:1-a)*coverage*under)/(opacity||1))
      }
      bytes[i*4+3]=clamp(opacity*255)
    }
  }
  return sharp(bytes,{raw:{width:W,height:H,channels:4}})
}
function typeDie(words,face,x,y,w,h,spacing=0) {
  const font=fontkit.openSync(path.join(root,'fonts',face+'.woff2'))
  const text=font.layout(words)
  let dx=0
  const paths=text.glyphs.map((glyph,i)=>{
    const p=text.positions[i]
    const path=at(dx+p.xOffset,p.yOffset,fill(glyph.path.toSVG()))
    dx+=p.xAdvance+spacing
    return path
  }).join('')
  const box=text.bbox
  const sx=w/(box.width+(text.glyphs.length-1)*spacing), sy=h/box.height
  return group(`translate(${x-w/2} ${y-h/2}) scale(${sx} ${-sy}) translate(${-box.minX} ${-box.maxY})`,paths)
}
// Small punches shared by the board and dial.
const dot = (x,y,r=3) => circle(x,y,r)
const lozenge = fill('M0 -12 5 0 0 12 -5 0Z')
const petal = fill('M0 0 C-1 -6 -12 -13 0 -27 C12 -13 1 -6 0 0Z M0 -10 Q-4 -15 0 -19 Q4 -15 0 -10Z')
const compass = polar(8,i=>at(0,0,fill('M-3 -5 0 -30 4 -6 0 -1Z M0 -6 0 -21 2 -7Z'),i%2?.68:1)) + circle(0,0,6)
const fleur = fill('M-3 12Q-2 0 -8 -11Q-12 -21 0 -34Q12 -21 8 -11Q2 0 3 12L0 25Z M0 -20Q-4 -14 0 -7Q4 -14 0 -20Z')+
  flip(fill('M3 6 C4 -15 27 -18 22 -1 Q20 4 15 6 C21 -6 8 -3 6 6Z M5 12Q9 20 19 15Q6 14 7 12Z'))+
  line('M-11 8H11',4)
function ringBand(w=780) {
  const ticks = polar(120,i=>line('M0 -365V-'+(i%10===0?348:i%5===0?351:355),i%5===0?3:1.9))
  const dials = ['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']
  const hours=polar(12,i=>typeDie(dials[i],'cinzel',0,-327,
    [42,9,22,31,34,25,34,46,55,35,26,35][i],24,72) + group('rotate(15)',at(0,-327,compass,.42)))
  const rails= [384,377,369,350,305,299,292].map((r,i)=>circle(0,0,r,[7,1.9,3.6,1.7,3,1.8,6][i])).join('')
  return [at(w/2,w/2,circle(0,0,337,98)),at(w/2,w/2,circle(0,0,337,81)),at(w/2,w/2,rails+hours+ticks)]
}
async function dial(){
  const [body,enamel,ink]=ringBand()
  const wheel = await press(780,780,1,[['plate',body],['enamel',enamel],['foil',ink]])
  await save('wheel',wheel,82)
}

// Blind fillets and repeated punches. The binder's frame starts beyond the
// shoulder of the spine, at x=94. The brass sun is on the centre of that field.
const fence = (x,y,w=4) => line(`M${x} ${y}H${1080-x}V${1260-y}H${x}Z`,w)
const CX=540, CY=655
const arc=(r,w=4)=>circle(CX,CY,r,w)
const disk=(body)=>at(CX,CY,body)
const roseDie = circle(0,0,22,3) + circle(0,0,17,1.7) +
  polar(5,()=>fill('M0 0 C-6 -1 -12 -15 0 -15 C12 -15 6 -1 0 0Z')) + circle(0,0,4)
const ivy = line('M0 23 Q-4 -4 3 -9',3)
 + fill('M1 3Q-16 -5 -8 -16L0 -25L8 -15Q13 -4 1 3ZM1 10 Q5 -10 23 -8 Q22 1 15 4 Q8 5 1 13 M-2 13Q-9 5 -14 6L-23 -5Q-14 -11 -5 -2Z')
 + circle(0,0,30,2.5)
function punches() {
  const border=[0,8,16,72,80,88].map((n,i)=>fence(111+n,21+n,[5,2.5,5,4.5,2.6,5][i])).join('')
  const frame = repeat(16,i=>[155,925].map(x=>at(x,154+i*63.1,i%2?roseDie:ivy,i%2?.95:.77,(i%3-1)*3)).join(''))
    +repeat(9,i=>[65,1195].map(y=>at(260+70*i,y,i%2?ivy:roseDie,i%2?.78:.95)).join(''))
  // A triple rule, pulled diagonally across the board in both directions.
  const lattice=repeat(2,i=>repeat(9,j=>{
    const left=200,right=880,top=112,bottom=1148
    const a=CY+(j-4)*422
    const p=Math.max(left,CX+(top-a)/1.24)
    const q=Math.min(right,CX+(bottom-a)/1.24)
    if(q<=p) return ''
    const segment=[-9,0,9].map(d=>line(`M${p} ${a+(p-CX)*1.24+d}L${q} ${a+(q-CX)*1.24+d}`,d?2.5:5)).join('')
    return i===0?segment:group('translate(1080 0) scale(-1 1)',segment)
  }))
  const diamonds = repeat(2,i=>[342,971].map((y,j)=>{
    const x=i?792:288
    return at(x,y,fill('M0 -55 41 0 0 55 -41 0Z M0 -48 35 0 0 48 -35 0Z')+
      at(0,5,fleur,1.21))+at(i?830:250,CY,roseDie,1.28,j*16)
  }).join(''))
  const seal = [248,254,266,274].map((r,i)=>arc(r,i%2?6:3)).join('')+
    disk(polar(24,i=>at(0,-209,i%2?compass:fleur,i%2?.69:.73)))
  const end = at(CX,1091,flip(line('M212 0H302M218 -7H291M218 7H291',3)+at(205,0,lozenge,1.1,90)))
    +line('M200 1010H880M200 1017H880M200 1024H880 M200 1137H880',3.5)
    +at(CX,972,roseDie,1.18)+at(CX,347,roseDie,1)
  return {border,frame,lattice,diamonds,seal,end}
}
// A perforated quadrant folded over each corner. The small raised central
// dome of each fitting stands proud of the pin heads.
function fittings(){
  const corners = (piece) => group('translate(97 9)',piece)+group('translate(986 9) scale(-1 1)',piece)
    +group('translate(97 1251) scale(1 -1)',piece)+group('translate(986 1251) scale(-1 -1)',piece)
  const lip = fill('M4 169V16Q5 3 15 4H171L169 24Q150 26 148 42Q138 42 138 64Q120 68 120 83Q106 86 105 101Q88 101 81 118 Q66 119 62 136Q45 134 38 149Q22 146 23 169Z')
  const scallop=(draw)=>repeat(10,i=>group('rotate('+(i*8.55+6)+')',at(0,-151,draw)))
  const plate = corners(lip + group('rotate(90)',scallop(circle(0,0,11.8))))
  const score = corners(line('M13 154 V13 H154 M19 88 V19 H88 M22 123 Q115 100 125 21',2.9)
    +circle(59,57,44,3.3)+circle(59,57,40,2.5)
    +group('rotate(90)',scallop(circle(0,0,8,2.4)))
    +at(59,57,polar(20,()=>at(0,-36,petal,.25))))
  const pierced=corners(group('rotate(90)',scallop(circle(0,0,6.2))))
  const bosses=[], tacks=[]
  for (const ix of [-1,1]) for(const iy of [-1,1]) {
    const side=ix<0?97:986, end=iy<0?9:1251
    const pin=(u,v,r)=>[side-ix*u,end-iy*v,r]
    bosses.push(pin(59,57,32))
    tacks.push(pin(19,126,6),pin(125,18,6),pin(17,17,5.5))
  }
  // The catch remains on the board when the rectangular clasp lifts away.
  tacks.push([893,337,8.8],[893,969,8.8])
  // The horn window, held with small tacks at each end.
  const label=fill('M216 113L855 111L858 282L219 284Z')
  const window=fill('M238 134L834 131L836 261L240 263Z')
  const letters=group('rotate(-.42 540 196)',typeDie('José Zumbado','unifrakturmaguntia',538,198,532,106,6))
  tacks.push([229,125,9],[843,123,9],[231,270,9],[845,268,9],[537,122,6.8],[540,273,6.8])
  const rim=line('M222 276L850 274L849 119L225 121Z M235 132L837 128L840 264L236 266Z',2)
  return {plate,score,pierced,bosses,tacks,label,window,letters,rim}
}
const sq = x=>x*x
const unit = t=>Math.min(1,Math.max(0,t))
const smooth = t=>(t=unit(t), t*t*(3-2*t))
const exp = (x,b)=>Math.exp(-sq(x/b))
// Diffuse light from the top left, with a broad highlight for the metal. Bake
// the normals here, not on every phone. Heights are measured in board units.
function lightAt(h,i,stride,d,scale) {
  const dx=(h[i+d]-h[i-d])*scale
  const dy=(h[i+stride*d]-h[i-stride*d])*scale
  return (.61*dx+.66*dy+.56)/Math.sqrt(1+dx*dx+dy*dy)
}
async function binding() {
  const S=1.25,W=1000*S,H=1260*S,n=W*H
  const die=svgText=>mask(1000,1260,svgText,W,H)
  const soft=(b,r)=>blur(b,W,H,r*S)
  const {border,frame,lattice,diamonds,seal,end}=punches()
  const {plate,score,pierced,bosses,tacks,label,window,letters,rim}=fittings()
  const hide=await art('binding').resize(W,H).greyscale().raw().toBuffer()
  const low=await soft(hide,6),base=await soft(hide,35)
  const parchment=await art('vellum-recto').extract(box(24,43,1322,352)).resize(W,320,{fit:'fill'}).greyscale().raw().toBuffer()
  const weather=await art('patina').extract(box(0,0,448,448)).extractChannel('alpha').resize(W,H,{fit:'fill'}).raw().toBuffer()
  const cross=await soft(await die(lattice),1.6)
  const ruled=await soft(await die(border+seal+end),1.4)
  const stamped=await soft(await die(frame+diamonds),1.3)
  const plateMask=await die(plate+label+arc(241,14)+arc(232,3))
  const holes=await die(pierced)
  const panel=await die(window), name=await die(letters)
  const etched=await soft(await die(score+rim+arc(244,2.4)+arc(237,2)),.94)
  let raised=Buffer.alloc(n)
  for(let i=0;i<n;i++) {
    plateMask[i]=clamp(plateMask[i]*(1-holes[i]/255))
    raised[i]=plateMask[i]
  }
  const edge=await soft(plateMask,2)
  const metalShade=await soft(plateMask,6)
  const lip=await soft(panel,3)
  const h=new Float32Array(n), ink=new Float32Array(n), tooling=new Float32Array(n)
  // The old sun woodcut provides both the face and the wavy flame punches on
  // the large central boss. Its engraving is sunk below the convex brass.
  const sun=await art('opening/sol').resize(492,500,{fit:'fill'}).ensureAlpha().raw().toBuffer()
  for(let i=0;i<n;i++){
    const x=i%W/S,y=Math.floor(i/W)/S
    const r=Math.hypot(x-CX,y-CY)
    const fibre=(hide[i]-low[i])
    const u=x+fibre*.015 + .9*Math.sin(y/92)
    const v=y+(low[i]-97)*.029 + 1.25*Math.cos(x/113)
    const p= Math.max(0,Math.min(n-1,Math.round(v*S)*W+Math.round(u*S)))
    const cut = (ruled[p]*1.1+stamped[p]*1.16+cross[p]*(r>280 && y>287 && y<1009 ? .92:0))/255
    const worn=Math.max(0,130-weather[i])*.0024
    const stamp=tooling[i]=cut*(1+Math.min(.25,fibre*.007)-worn*.55)
    // The projecting cords under the leather, a deep joint and bevels in the oak.
    const cord=Math.abs(((v-31+239*6)%239)-119.5)
    const joint=81+2.1*Math.sin(y/56)
    const bevel=Math.min(1000-u,v,1260-v)
    const shoulder= 21*smooth(u/42)-13*exp(u-joint,12)-6*exp(u-103,6)
    const band= (22*exp(cord,19)-4*exp(cord-27,5)-2.2*exp(cord,4.8))*smooth((139-u)/49)
    const seat=-5*exp(r-243,14)+10*smooth((242-r)/12)
    let surface=shoulder+band-10*sq(unit(1-bevel/23))+seat-4.6*stamp + fibre*(r<189 || plateMask[i] ? .002 : .012)
    // A fine raised lip on the hardware and inset horn frame.
    surface+=edge[i]*.022-etched[i]*.008-lip[i]*.015
    if(r<189){
      const a=Math.floor((x-CX)*S+249),b=Math.floor((y-CY)*S+250),j=(b*492+a)*4
      const strength=unit((sun[j+3]-128)/80)*smooth((168-r)/20)
      const yellow=(sun[j]+sun[j+1])*.5
      const metal=smooth((188-r)/3)
      const dome=25*Math.sqrt(unit(1-sq(r/186)))+7*exp(r,48)
      const light=unit((yellow-80)/154)
      ink[i]=strength*(light-.58)
      surface+=metal*(dome+4+4*exp(r-175,4)-3*exp(r-168,2)+strength*(.7+light*.76))
      raised[i]=clamp(255*metal)
    }
    h[i]=surface
  }
  // Spherical heads with a dark collar. Their shadows fall onto both leather
  // and brass in the same direction as the shadows in the living book.
  const shadow=new Uint8Array(n)
  for(const [u,v,r] of [...bosses,...tacks]){
    const reach=r*1.9
    for(let y=Math.max(0,Math.floor((v-reach)*S));y<Math.min(H,(v+reach)*S);y++)
      for(let x=Math.max(0,Math.floor((u-reach)*S));x<Math.min(W,(u+reach)*S);x++) {
        const i=y*W+x,dx=x/S-u,dy=y/S-v,d=Math.hypot(dx,dy)/r
        const off=Math.hypot(dx-.39*r,dy-.45*r)/r
        shadow[i]=clamp(Math.max(0,1.3-off)*190)
        h[i]+=r*(.77*Math.sqrt(unit(1-d*d))-.08*exp(d-1.05,.08)+.055*exp(d-1.16,.055))
        if(d<.98) raised[i]=255
      }
  }
  const rgb=Buffer.alloc(n*3)
  for(let i=0;i<n;i++){
    const x=i%W/S,y=Math.floor(i/W)/S
    const r=Math.hypot(x-CX,y-CY)
    const p=Math.max(4*W,Math.min(n-4*W-1,i))
    const l=lightAt(h,p,W,2,S/4)
    const grain=hide[i]-low[i],dark=base[i]-100
    const mottling=(low[i]-base[i])*.96+(weather[i]-96)*.24
    const margin=Math.min(x,1000-x,y,1260-y)
    const edgeWear=exp(margin-13,14)*(.65+grain*.03)
    const wear=unit(edgeWear+.34*exp(x-37,44)+.26*exp(y-1179,95)+.19*exp(x-950,127))
    const press=Math.min(1,tooling[i])
    const stain=unit(1-Math.hypot(x-345,y-437)/1100)
    const lamp=.48+.94*Math.max(-.22,l)
    const oxide=unit((mottling+grain*.32+7)/39)
    const offset=i-Math.round(6*S)*W-Math.round(4*S)
    const occlusion=1-(metalShade[offset]||0)*.0026
    const crease=exp(x-83,9)+.51*exp(x-104,4.5)
    const leather=(1-.69*press)*(1-.67*crease)*lamp*occlusion
    const tone=68+33*stain+dark*.74+mottling+grain*.72+wear*46-18*exp(x-2,14)
    let a=(tone+8)*leather, b=(tone*.525+wear*11)*leather, c=(tone*.31+wear*7)*leather
    const alpha=raised[i]/255
    if(alpha>0){
      const sun=r<189, etch=etched[i]/255
      const diffuse=.45+.84*Math.max(l,-.25)
      const rough=grain*.28+dark*.67+mottling*.98
      let v=96+27*oxide+rough-24*etch+13*Math.sin((x+y*.7)/68)
      if(sun) {
        v+=20+ink[i]*145-38*exp(r-168,3)
        // The oxidised ground of the boss is darker than the burnished rays.
        v-=27*unit((r-92)/38)
      }
      const flash=(Math.pow(Math.max(0,l),12)*68+Math.pow(Math.max(0,l),44)*55)*(1.1-oxide*.33)
      const body=(v*diffuse+flash)*(1-shadow[i]/400)
      const silver=Math.min(1,flash/145)
      const verdigris=unit((oxide-.68)*3.1)*(1-silver)
      const brass=[body*(1.1-.31*verdigris),body*(.86+silver*.065),body*(.54+.23*silver+.12*verdigris)]
      a+=(brass[0]-a)*alpha; b+=(brass[1]-b)*alpha; c+=(brass[2]-c)*alpha
    }
    if(panel[i]){
      const t=panel[i]/255
      const k=Math.min(x-239,835-x,y-132,262-y)
      const vellum=parchment[Math.max(0,Math.floor((y-106)*S))*W+i%W]
      const scuff=grain*.13+dark*.24+mottling*.67
      const bone=(164+scuff+(vellum-187)*1.18+stain*26)*(1-.46*exp(k,11))*(.82+.32*l)
      const ink=name[i]/255
      const red=x<339 || (x>454 && x<554)
      const shade=unit(t*ink*(.92-grain*.005))
      const text=red?[103,29,16]:[39,26,15]
      a+=t*(bone-a);b+=t*(bone*.817-b);c+=t*(bone*.559-c)
      a+=(text[0]-a)*shade;b+=(text[1]-b)*shade;c+=(text[2]-c)*shade
    }
    rgb[i*3]=clamp(a);rgb[i*3+1]=clamp(b);rgb[i*3+2]=clamp(c)
  }
  const board=sharp(rgb,{raw:{width:W,height:H,channels:3}})
  await save('board',board.clone(),78)
  await board.resize(960).webp({quality:76,effort:6}).toFile(path.join(root,'art','phone','hours-board.webp'))
}
// The lower edges of the sewn gatherings seen between the two oak boards.
async function foreEdge() {
  const width=1340, height=84
  const paper=await art('vellum-verso').resize(width).greyscale().raw().toBuffer()
  const skin=await art('binding').resize(width).greyscale().raw().toBuffer()
  const data=Buffer.alloc(width*height*3)
  for(let x=0;x<width;x++) for(let y=0;y<height;y++) {
    const i=y*width+x
    const row=y+Math.sin(x/76+y*.04)*1.4+Math.cos(x/23+y*.15)*.36+Math.sin(x/220)*2
    const gutter=unit((x-54)/92)*unit((width-x-12)/40)
    const page=unit((row-16)*1.4)*unit((72-row)*1.4)*unit((x-81)/24)*unit((width-x-21)/7)
    const coat=skin[i]*.64+16-25*exp(y-1,3)+22*exp(y-77,1.8)-28*exp(y-85,4)
    const pile=13*Math.cos(row*2.97)+25*Math.sin(row*.65)+16*Math.sin(row*1.92)-44*exp(row%12,1.1)
    const edge=190+(paper[i]-201)*1.4+pile+(skin[i]-104)*.67-63*exp(row-16,9)-38*exp(row-72,7)
    const lamp=(.52+.42*gutter+.19*exp(x-36,21))*(.5+.5*smooth((y-8)/26))
    const light=lamp*((1-page)*coat+page*edge)
    data[i*3]=clamp(light*1.1)
    data[i*3+1]=clamp(light*(.53+.32*page))
    data[i*3+2]=clamp(light*(.31+.25*page))
  }
  await save('edge',sharp(data,{raw:{width,height,channels:3}}),76)
}
// The straps are separate so their free ends can lift off the two catches.
async function clasp() {
  const S=2,W=180*S,H=88*S,n=W*H
  const die=svgText=>mask(180,88,svgText,W,H)
  const band=await die(fill('M69 24Q113 19 168 22L169 66Q108 69 69 64Z'))
  const tab=await die(fill('M6 4H32Q49 21 103 20L104 67Q49 67 32 84H7Q32 44 6 4Z M40 35H69V53H40Z M149 17L168 16Q182 31 173 72L149 71Z'))
  const bevel=await blur(tab,W,H,1.8*S)
  const cut=await blur(await die(line('M16 8Q39 43 17 80 M28 8Q49 27 91 26V62Q49 61 28 80 M153 18V70 M164 19Q171 44 165 69 M96 22V66',2.4)
    +circle(77,44,9,1.8)+line('M27 14L33 20 27 27 M27 61L33 68 27 74 M37 31H72 M37 57H72',1.6)),W,H,.9*S)
  const grain=await art('binding').resize(W,H).greyscale().raw().toBuffer()
  const soft=await blur(grain,W,H,S*3)
  const h=new Float32Array(n),metal=new Uint8Array(tab)
  for(let i=0;i<n;i++){
    const x=i%W/S, y=Math.floor(i/W)/S
    const arch=(x>144 ? 5*exp(x-160,8) : 4*exp(y-39,26))
    h[i]=bevel[i]/255*(4+arch)-cut[i]/145+(grain[i]-soft[i])*.007
    for(const [u,v,r] of [[33,44,4.7],[77,44,6],[135,44,5.8]]) {
      const d=sq((x-u)/r)+sq((y-v)/r)
      if(d<1) { h[i]+=.73*r*Math.sqrt(1-d);metal[i]=255 }
    }
  }
  const rgb=Buffer.alloc(n*4)
  for(let i=W*2;i<n-W*2;i++){
    const y=Math.floor(i/W)/S
    const l=lightAt(h,i,W,2,S/4)
    const shine=100*Math.pow(Math.max(0,l),17)
    const stain=grain[i]*.42+soft[i]*.27-60
    const brass=(118+stain-.103*cut[i])*(.36+.99*Math.max(l,-.25))+shine
    const leather=(84+stain)*(1-.73*exp(y-25,2)-.73*exp(y-64,2))*(1-bevel[i-7*W-5]/350)
    const a=metal[i]/255,b=(1-a)*band[i]/255
    rgb.set([clamp(a*brass+b*leather),clamp(a*(brass*.82+shine*.12)+b*leather*.39),
      clamp(a*(brass*.55+shine*.31)+b*leather*.21),clamp(255*(a+b))],4*i)
  }
  await save('clasp',sharp(rgb,{raw:{width:W,height:H,channels:4}}),84)
}

// The gnomon and star pendants are small separate pieces of leaf.
async function stars() {
  const point = at(48,48,compass,1.43)
  await save('star',await press(96,96,1,[['plate',point],['red',dot(48,48,4.8)]]),88)
  const rays = at(212,212,polar(53,i=>line('M0 -129 V-'+[194,167,209,180][i%4],i%2===0?1.5:2.5,'#ffd27e'))
    +circle(0,0,165,1.4,'#ffe9b3')+circle(0,0,158,2,'#ffdc7b')
    +polar(13,()=>dot(0,-181,3)))
  await save('rays',sharp(svg(424,424,rays)),73)
}
const covers=[binding(),clasp(),foreEdge()]
Promise.all(process.argv.includes('--board') ? covers : [...covers,theatre(),dial(),stars()]).catch(e=>{ console.error(e);process.exitCode=1 })

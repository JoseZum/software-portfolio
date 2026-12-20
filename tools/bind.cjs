// Dies for the binding and the paper volvelle. Build with Sharp + fontkit, outside the reader.
// All cuts use the manuscript edition, the unmodified museum scans and the local typefaces.
// NODE_PATH=.../node_modules node tools/bind.cjs [../Medieval-Assets]
const sharp = require('sharp')
const fontkit = require('fontkit')
const path = require('node:path')
const fs = require('node:fs')
const root = path.join(__dirname, '..')
const art = name => sharp(path.join(root, 'art', name + '.webp'))
const library = path.resolve(process.argv[2] || path.join(root, '../Medieval-Assets'))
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
const rose = polar(8,()=>petal)+circle(0,0,7)+circle(0,0,31,1.9)
const compass = polar(8,i=>at(0,0,fill('M-3 -5 0 -30 4 -6 0 -1Z M0 -6 0 -21 2 -7Z'),i%2?.68:1)) + circle(0,0,6)
const fleur = fill('M-3 12Q-2 0 -8 -11Q-12 -21 0 -34Q12 -21 8 -11Q2 0 3 12L0 25Z M0 -20Q-4 -14 0 -7Q4 -14 0 -20Z')+
  flip(fill('M3 6 C4 -15 27 -18 22 -1 Q20 4 15 6 C21 -6 8 -3 6 6Z M5 12Q9 20 19 15Q6 14 7 12Z'))+
  line('M-11 8H11',4)
const cross = at(0,0,polar(4,()=>fill('M-2 0 L-3 -9 -7 -15 0 -12 7 -15 3 -9 2 0Z')))
const acanthus = fill('M0 0 C8 -6 9 -17 20 -19 Q12 -13 14 -10 Q23 -19 38 -11 Q30 -10 29 -7 Q42 -10 53 -1 Q31 -4 26 2 Q18 8 5 4 Q34 16 49 5 C37 21 17 17 0 0Z')
const spray = line('M0 0 C36 -1 50 -58 92 -47 C124 -39 117 2 93 -7 C78 -13 89 -32 97 -23',3.2)
  + line('M8 0 C40 -4 49 16 71 14 Q94 12 90 -4',2)+dot(98,-22,4)
  + at(24,-7,acanthus,.84,-60)+at(34,-8,acanthus,.8,-19)
  + at(76,-48,acanthus,.78,-6)+at(99,-41,petal,.62,130)
  + dot(16,-20,3)+dot(64,-53,3.4)+dot(100,4,3.6)
const scroll = flip(spray)+at(0,-10,fleur,.85)+at(0,14,lozenge,.68)
function crown(size=1) {
  return at(0,0,flip(
    line('M0 0C24 -38 68 -53 119 -27 S194 10 243 -28 Q279 -53 313 -37',2.8)
    +line('M30 -10 Q48 6 79 -9 T138 -11 Q189 19 228 2 Q247 -4 244 -11',1.8)
    +at(51,-25,acanthus,.73,-18)+at(119,-27,acanthus,.93,16)+at(154,-9,acanthus,.79,-15)
    +at(220,-15,acanthus,.64,5)+at(254,-37,acanthus,.97,-2)
    +at(267,-20,lozenge,.73,83)+at(312,-36,rose,.32)+dot(111,-9)
    +dot(209,-31)+dot(284,-24)+dot(295,-26)
  ) + at(0,-19,fleur,1.19)+at(0,9,lozenge,.8),size)
}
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

// Two sets of corner-pieces, each folded around the edge of the board.
const corners = body => group('translate(76 20)',body)+group('translate(979 20) scale(-1 1)',body)
  +group('translate(76 1240) scale(1 -1)',body)+group('translate(979 1240) scale(-1 -1)',body)
const plate = fill(`M0 20Q0 0 22 0 L178 0 C198 2 203 17 220 13 Q197 21 189 30 Q179 31 170 25 Q163 45 139 35
  Q130 64 110 56 Q86 80 90 91 Q86 93 84 88 Q69 89 56 110 Q64 130 35 139 Q45 162 25 170 Q32 183 29 189
  Q18 198 13 220 Q17 202 0 180Z
  M60 24 Q93 34 111 20Q116 43 83 49Z M24 60 Q34 93 20 111 Q43 116 49 83Z
  M62 74Q81 81 74 62L84 57Q87 81 57 84Z M118 9 Q155 11 137 26Q123 34 118 9Z M9 118 Q11 155 26 137Q34 123 9 118Z`)
const cornerPunch = line('M7 179 V23 Q7 7 23 7 H181',3)+at(38,38,rose,.83,22)
  +circle(38,38,28,2.6)+circle(38,38,11,3.4)+circle(40,40,7,1)
  +at(85,64,fleur,.48,37)+at(64,85,fleur,.48,52)
  +line('M60 13 Q98 29 111 12 Q124 31 94 51 Q109 64 132 36 L118 34 M13 60 Q29 98 12 111 Q31 124 51 94 Q64 109 36 132 L34 118',2.8)
  +at(159,16,petal,.73,90)+at(16,159,petal,.73,180)
const bolts = dot(38,38,8)+dot(18,147,5)+dot(147,18,5)+dot(74,74,5)
const rims = (x,y,w) => line('M'+x+' '+y+' H'+(1055-x)+' V'+(1260-y)+' H'+x+' Z',w)
const trim = (x,y,w,h,n,r) => at(x,y,repeat(n,i=>{
  const unit=h/n
  return at(0,(i+.5)*unit,line(`M0 ${-unit/2} Q-1 -14 -10 -4 Q-14 0 -10 4 Q-1 14 0 ${unit/2} Q1 14 10 4 Q14 0 10 -4 Q1 -14 0 ${-unit/2}`,1.7)
    +at(0,0,i%2?cross:lozenge,i%2?.47:.69)+dot(0,unit/2,2.5))
}),w,r)
function tooling() {
  const rails = rims(91,34,4)+rims(99,42,1.9)+rims(127,70,2)+rims(134,77,4)+rims(142,85,1.5)
  const links = trim(111,49,1,1162,30,0)+trim(944,49,1,1162,30,0)
    +trim(118,55,1,819,21,-90)+trim(118,1205,1,819,21,-90)
  const circ = (r,w)=>circle(527,662,r,w)
  const wire = circ(317,3.8)+circ(323,2)+circ(336,2.7)
    +at(527,662,polar(144,i=>at(0,-329,i%3===0?lozenge:dot(0,0,5),.5)))
  // Four stylised leaves growing between the central dial and the leather panel.
  const leaf = line('M13 122C17 91 15 41 58 22C72 15 90 15 111 21C159 33 169 8 201 13C133 7 68 84 58 134 Q34 120 33 150 Q10 137 13 122Z',3.4)
    +line('M12 131Q31 35 126 23Q89 41 73 81 M19 85Q69 99 47 60 M50 13C2 42 23 69 56 43Q86 23 77 9',2.1)
    +at(32,30,acanthus,.9,-18)+at(56,108,acanthus,.91,-80)+at(30,106,petal,.63,35)
    +at(105,41,acanthus,.83,-18)+at(108,18,petal,.56,-46)
    +at(42,49,rose,.39)+at(26,129,lozenge,.7)+dot(169,21)+dot(116,53)+dot(64,78)
    +at(85,65,compass,.42)+at(15,18,compass,.49)
  const folia=at(155,316,leaf,1.12)+group('translate(900 316) scale(-1.12 1.12)',leaf)
    +group('translate(155 1008) scale(1.12 -1.12)',leaf)+group('translate(900 1008) scale(-1.12 -1.12)',leaf)
  const cups = at(527,662,polar(4,i=>at(0,-326,at(0,0,rose,.64)+circle(0,0,23,2.8)+dot(0,0,6))))
  const name = typeDie('José Zumbado','unifrakturmaguntia',527,212,685,137,8)
  const frieze = at(527,128,scroll,.77)+at(527,310,crown(.83))+at(527,1015,crown(.78),1,180)
    +at(527,1155,scroll,.65,180)
  const stars=at(527,662,flip(at(-324,-132,compass,.82)+at(-324,132,compass,.82)
    +at(-299,-190,compass,.48)+at(-299,190,compass,.48)))
  const fillets = repeat(5,i=>at(29,144+i*243, line('M-31 -39H33 M-31 -29H33 M-31 29H33 M-31 39H33',3)
    +at(0,0,rose,.69)))
  const holes=rims(83,27,5)+rims(151,94,5)+circ(345,6)+line('M68 0V1260 M55 0V1260',7)
  const wireStack=rails+links+wire+fillets+frieze+stars+folia
  return [
    ['groove',holes],['gold',wireStack],['foil',name],
    ['plate',corners(plate)],['groove',corners(cornerPunch)],['plate',corners(bolts)],
    ['plate',cups], ['red',at(527,662,polar(4,()=>dot(0,-326,5)))]
  ]
}
// The brass fastenings release separately when the front board swings left.
async function clasp() {
  const band = fill('M8 36 Q10 16 28 16 Q36 9 46 11 Q56 0 68 0 Q80 8 104 11 H166V61H104 Q80 64 68 72 Q56 72 46 61 Q36 63 28 56 Q10 56 8 36Z')
  const pin = circle(30,36,25)+circle(79,36,6)+at(46,36,rose,.64)+circle(119,36,5)
  const end = fill('M145 6H169Q178 35 169 66H145Z')
  const notch = line('M100 15V57 M108 16V56 M140 15V57 M153 11V61 M166 11V61',3.5)
  const cuts = circle(30,36,19,3)+circle(30,36,13,3)+at(68,36,fleur,.85,-90)+notch+line('M114 21H139M114 51H139',2)
  const latch = await press(180,72,2,[['plate',band+end],['groove',cuts],['plate',pin],['groove',at(30,36,rose,.63)],['red',circle(30,36,7)]])
  await save('clasp',latch,88)
}

async function binding(){
  const light = (x,y,g)=>{
    const band = Math.abs((y-144+243*8+121.5)%243-121.5)
    const sewn = x<70 ? Math.exp(-(band**2)/300)*36 - Math.exp(-((band-24)**2)/80)*24 : 0
    const joint = 25*Math.exp(-(((x-31)/19)**2))-36*Math.exp(-(((x-62)/9)**2))
    const edge = Math.min(x,1000-x,y,1260-y)
    const bev = (x<500&&x<edge+1||y<630&&y<edge+1?1:-1)*28*Math.exp(-(((edge-6)/6)**2))
    const shade = 18-29*Math.hypot((x-304)/810,(y-285)/1080)
    const light = g*.49+shade+joint+sewn+bev
    return [76+light*1.13,17+light*.63,21+light*.51]
  }
  const layers = tooling()
  const board = await press(1000,1260,1.16,layers,light)
  await save('board',board,76)
  // Only the gilded areas catch the lamp. A thin gold-leaf stencil keeps the
  // reflection on the type and the corner-pieces as the reader moves.
  const detail = layers.filter(([kind])=>kind!=='groove').map(([,shape])=>shape).join('')
  const leaf = await sharp(svg(1000,1260,detail,520,655)).extractChannel('alpha').threshold(106).greyscale().raw().toBuffer()
  const stencil = sharp({create:{width:520,height:655,channels:3,background:'#ffefd1'}})
    .joinChannel(leaf,{raw:{width:520,height:655,channels:1}})
  await save('foil',stencil,52)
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
Promise.all([theatre(),binding(),dial(),clasp(),stars()]).catch(e=>{ console.error(e);process.exitCode=1 })

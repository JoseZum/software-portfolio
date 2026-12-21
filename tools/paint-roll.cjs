// The small arms of the left leaf. Print with node tools/paint-roll.cjs (Sharp).
// The drawings live in a common 100 x 95 field, surrounded by a fine pen line.
// The page supplies the parchment, the inscriptions and their red capitals.
const sharp = require('sharp')
const path = require('node:path')
const beasts = require('./armorial-beasts.cjs')
const ink='#3c322b', ivory='#fffce6', blue='#316da7', ochre='#dfaa48', red='#ac4136'
const leaf='#4a7858', sable='#403b39', brass='#ecca76'
const p=(d,fill='none',stroke=ink,w=2.45)=>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`
const line=(d,col=ink,w=1.4)=>p(d,'none',col,w)
const dot=(x,y,r,fill,sw=2.2)=>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${ink}" stroke-width="${sw}"/>`
const turn=(a,body)=>`<g transform="rotate(${a} 50 47)">${body}</g>`
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const rays=(n,body)=>repeat(n,i=>turn(i*360/n,body))
const patch=(d,fill)=>p(d,fill,ink,1.55)
const chief=(color,y=14)=>patch(`M-20 -20H120V${y}Q54 ${y+2} -20 ${y-1}Z`,color)
const sides=(color)=>patch('M-16 -18H8L9 125H-15ZM92 -15H118V124H91Z',color)
const split=(color)=>patch('M-18 -19H51L48 127H-18Z',color)
const cross=(x,y)=>`<g transform="translate(${x} ${y})">`+
  p('M-4 -11L4 -12 3 -4 11 -4 11 4 3 3 4 11 -4 11 -3 3 -11 4 -11 -4 -3 -4Z',brass,ink,1.9)+'</g>'

// A pair of opposed serpents with small almond eyes and curling tails.
const serpent=fill=>
  p('M11 68Q6 56 8 43C9 31 18 26 31 27L54 27L55 23 25 23Q23 9 35 6C46 2 66 2 71 11L72 32C72 42 64 45 55 45L40 45C22 44 24 63 11 68Z',fill)+
  p('M11 68Q19 49 26 45L35 42Q25 48 23 57Z',fill,ink,1.5)+
  line('M34 10Q47 6 61 10M11 49Q9 32 29 31M28 19L44 19',ivory,1.8)+
  dot(36,15,3.6,ivory,1.6)+dot(36,15,1.6,ink,.6)+
  line('M26 15L18 16 14 13M18 16L15 20',red,1.75)
const fields={
  python:[ivory,serpent(blue)+turn(180,serpent(ochre))],
  typescript:[blue,
    p('M5 17Q18 11 38 14L58 15 52 30Q47 22 40 24L36 65Q36 73 45 78L13 80Q22 73 22 63L26 24 15 24 7 32Z',ivory)+
    p('M88 30C82 19 58 20 62 31C66 40 97 40 94 61C92 78 69 85 50 76L49 59Q57 73 72 70C82 68 82 60 71 56C58 51 47 48 48 34C49 19 67 8 84 14L93 10Z',ivory)+
    line('M34 26L30 68M56 39Q63 47 81 53M56 74L71 75',ochre,2)],
  cplusplus:[blue,
    patch('M51 -17H120V46L51 47ZM-20 47H51L50 125H-20Z','#294672')+
    p('M62 31Q46 12 31 26C21 37 21 68 38 70Q48 73 62 63C56 87 24 90 12 69C-2 45 14 4 44 10L55 14 63 8Z',ivory)+
    line('M22 29Q9 55 25 71M32 76Q43 81 54 74',ochre,2.1)+cross(58,46)+cross(84,46)],
  sql:[ochre,chief(sable,8)+
    p('M15 26C16 6 84 9 85 25L84 73C78 91 18 87 15 73Z',ivory)+
    p('M15 25C16 9 85 9 85 25C86 43 14 43 15 25Z',red)+
    p('M23 25Q47 13 77 25Q47 36 23 25Z',brass,ink,1.7)+
    [42,60].map(y=>p(`M15 ${y}q28 17 70 0v7q-36 17 -70 0Z`,red,ink,1.6)).join('')+
    line('M73 33L73 46M77 54L77 63M69 72L68 81M73 71L73 78',ink,1.36)],
  nodedotjs:[ivory,
    p('M49 1L92 23 93 68 50 94 8 71 7 23Z',leaf)+
    p('M50 11L84 29 83 63 50 84 16 65 15 28Z',ivory,ink,1.7)+
    p('M24 28L48 26Q44 44 45 55T25 64L21 53Q34 65 35 52L36 34 28 35Z',leaf,ink,1.8)+
    p('M75 36C63 27 54 37 69 43C90 54 70 73 50 64L52 55C70 66 73 55 62 51C41 42 51 22 76 27Z',leaf,ink,1.8)],
  express:[sable,chief(ochre,9)+patch('M-14 85Q52 83 112 81V129H-14Z',ochre)+
    p('M48 40L23 54Q31 69 46 56L47 62C22 90 -6 49 18 29Q38 15 48 40ZM21 46L36 38Q24 21 21 46Z',ivory,ink,1.65)+
    p('M44 26L64 25 70 41Q82 26 86 24L97 25 76 47 94 66 78 71 66 53 51 72 41 69 62 46Z',ivory,ink,1.7)],
  fastapi:[leaf,split('#2e6458')+
    p('M66 1L54 37 84 34 32 94 45 53 14 56Z',ivory)+
    p('M54 38L66 37 36 85 49 49 23 51 62 9 40 40Z',brass,'none',0)+
    line('M25 21L34 26M16 31L26 34M71 62L81 65M66 70L75 78',brass,2.3)],
  react:[blue,patch('M-19 33Q51 36 119 31V57Q45 60 -19 57Z','#295784')+
    [0,58,119].map(a=>turn(a,line('M4 47C4 20 96 23 96 47S3 71 4 47Z',ink,8)+
      line('M4 47C4 20 96 23 96 47S3 71 4 47Z',ivory,4.7))).join('')+dot(50,47,8.6,ochre)],
  nextdotjs:[sable,
    patch('M-20 -18L119 103V128H-20Z',ivory)+
    p('M20 76L22 16 36 14Q69 55 93 91L72 86 32 36 32 76Z',ochre,ink,2.7)+
    p('M66 17L80 16 76 61 66 49Z',ivory,ink,2)+line('M26 23L26 68M35 21L73 74',ivory,1.4)],
  postgresql:[ivory,beasts.postgresql],
  mysql:[ochre,beasts.mysql],
  oracle:[ivory,sides(red)+
    p('M33 24L65 23C102 21 101 71 65 71L34 72C-1 73 -2 24 33 24ZM34 36C18 37 19 60 34 59L64 58C82 58 81 33 64 35Z',red)+
    line('M18 37Q22 27 39 28M70 67Q81 65 84 58',brass,1.85)],
  mongodb:[ivory,chief('#56835b',6)+
    p('M50 5C44 22 24 32 26 54Q26 72 48 84L49 99 53 98 54 85C84 65 72 31 59 21Z',leaf)+
    p('M50 10Q45 41 51 81Q74 58 50 10Z','#8a9b4d','none',0)+
    line('M52 87L49 34M50 48L40 35M50 58L34 46M51 67L33 56M51 47L60 31M51 57L65 42M52 71L65 57',brass,1.55)],
  redis:[red,
    [24,11,-2].map((y,i)=>`<g transform="translate(0 ${y})">`+
      p('M6 31L52 9 94 30 93 40 48 61 6 41Z',i===2?ivory:brass)+
      p('M6 31L48 51 94 30 93 40 48 61 6 41Z',i===2?'#d29055':'#aa5338',ink,1.7)+'</g>').join('')+
    dot(37,29,6.5,red,1.75)+p('M52 17L72 29 50 30Z',red,ink,1.4)+p('M44 38L55 33 66 37 55 42Z',leaf,ink,1.35)],
  snowflake:[blue,
    rays(6,p('M46 43L46 28 34 17 38 13 46 20 46 3 53 2 53 20 62 12 66 17 53 29 53 44Z',ivory,ink,1.65))+
    dot(50,47,10,brass)+dot(50,47,4,blue,1.35)],
  neo4j:[ivory,
    line('M22 66L47 22 79 56 22 66 61 84 79 56',ink,7)+
    line('M22 66L47 22 79 56 22 66 61 84 79 56',brass,3.6)+
    dot(47,21,16,blue)+dot(21,66,14,leaf)+dot(79,55,14,blue)+dot(61,84,9,red)+
    line('M38 21Q39 13 47 12M13 66Q13 61 19 58M72 53Q74 47 79 47',ivory,2.25)],
  docker:[ivory,beasts.docker],
  kubernetes:[blue,
    dot(50,47,34,brass)+dot(50,47,27,blue)+
    rays(7,p('M47 44L47 9Q42 0 50 0T53 10L54 45Z',ivory,ink,1.8))+
    dot(50,47,10,brass)+dot(50,47,4.2,ink)],
  githubactions:[ochre,chief(sable,7)+
    line('M22 36L22 68Q22 77 35 77L75 76M33 29L62 29Q77 27 77 44L76 77',ink,7.8)+
    line('M22 36L22 68Q22 77 35 77L75 76M33 29L62 29Q77 27 77 44L76 77',ivory,3.65)+
    dot(23,31,20,blue)+p('M18 21L32 31 17 41Z',ivory,ink,1.5)+dot(78,42,14,ivory)+
    line('M71 42L76 47 86 36',ink,3.7)+dot(49,77,13,ivory)+dot(78,76,11,blue)]
}

// Shallow U-shaped bottoms, slightly raked shoulders and a single brown
// rule. Change the pen pressure and the ends of each line from arm to arm.
const cuts=[
  'M-6 -9Q50 -7 106 -10L106 53C105 87 85 110 50 110Q-6 108 -5 55Z',
  'M-6 -9L105 -7Q107 25 106 57C105 92 85 108 51 109C17 109 -6 93 -5 59Z',
  'M-4 -8Q43 -11 104 -8L105 61Q104 108 48 110C16 109 -3 88 -5 56Z',
  'M-5 -9Q54 -8 106 -10L104 61C103 89 86 107 53 109C16 108 -4 90 -4 60Z',
  'M-7 -7Q56 -8 104 -10L105 50C107 85 84 110 53 109C15 110 -6 90 -6 58Z',
]
const W=124, H=136, k=4
async function print(id, ground, charge, index) {
  let seed=1431+index*271
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const cut=cuts[index%cuts.length]
  const outline=ground===ivory?1.65:2.04
  const size=.94+rnd()*.069
  const pose=`translate(${50+rnd()*4-2} ${48+rnd()*5-2}) rotate(${rnd()*6-3}) scale(${size}) translate(-50 -47)`
  const sketch=`<svg xmlns="http://www.w3.org/2000/svg" width="${W*k}" height="${H*k}"
    viewBox="-12 -16 ${W} ${H}" stroke-linejoin="round" stroke-linecap="round" fill-rule="evenodd">
    <defs><clipPath id="ground"><path d="${cut}"/></clipPath></defs>
    <g transform="rotate(${rnd()*3-1.5} 50 54)">
    <g clip-path="url(#ground)">
      ${p(cut,ground,'none',0)}
      <g transform="${pose}">${charge}</g>
    </g>
    ${line(cut,ink,outline)}
    <g opacity=".56" transform="translate(${rnd()*2-1} ${rnd()*2-1})">
      ${line('M-8 -9Q24 -8 54 -9L109 -8M-5 -11L-5 22M105 -11L105 37',ink,1.09)}
    </g>
    </g></svg>`
  const {data,info}=await sharp(Buffer.from(sketch)).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const {width,height}=info
  const out=Buffer.alloc(data.length)
  const grit=Float32Array.from({length:65536},()=>rnd()-.5)
  const grain=(x,y,period)=>{
    x/=period; y/=period
    const u=Math.floor(x),v=Math.floor(y),a=x-u,b=y-v
    const i=(v&255)*256,j=((v+1)&255)*256,l=u&255,r=(u+1)&255
    return (grit[i+l]*(1-a)+grit[i+r]*a)*(1-b)+(grit[j+l]*(1-a)+grit[j+r]*a)*b
  }
  // Let the nib wobble along the laid fibres. Colour is absorbed in
  // streaks and wears away first at the pinholes in the surface.
  const clip=n=>Math.min(255,Math.max(0,Math.round(n)))
  for(let y=0,i=0;y<height;y++)for(let x=0;x<width;x++,i+=4){
    const dx=grain(x,y,74)*10+grain(x,y,22)*6+grain(x,y,5)*3.4
    const dy=grain(y,x,86)*10+grain(y,x,23)*5+grain(y,x,7)*4
    const j=(Math.round(y+dy)*width+Math.round(x+dx))*4
    if(!data[j+3])continue
    const pale=data[j]>247 && data[j+1]>242 && data[j+2]>221
    const brush=grain(x,y,112)*44+grain(x+y*.2,y,33)*34+grain(x,y*1.9,12)*42
    const wear=grain(x+57,y,122)*.42+grain(x,y,15)*.31+grain(x,y,6)*.33
    const flake=wear>.31 || rnd()<.014
    const fade=flake ? .54 : Math.max(0,wear)*.63
    const light=brush+grain(x,y,5)*46+(rnd()-.5)*58
    for(let c=0;c<3;c++) {
      const v=data[j+c]
      out[i+c]=clip(v+(255-v)*fade+light*(pale ? .42 : .91))
    }
    out[i+3]=clip(data[j+3]*(pale ? .51 : flake ? .76 : .94))
  }
  await sharp(out,{raw:{width,height,channels:4}}).resize(W*2)
    .webp({quality:87,alphaQuality:53,effort:6,smartSubsample:true})
    .toFile(path.resolve(__dirname,'../art/roll-'+id+'.webp'))
}
async function build(){
  for(const [i,[id,[ground,charge]]] of Object.entries(fields).entries())
    await print(id,ground,charge,i)
}
build().catch(error=>{console.error(error); process.exitCode=1})

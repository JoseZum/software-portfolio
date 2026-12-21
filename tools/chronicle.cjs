// Engravings for the last opening. Run node tools/chronicle.cjs with Sharp.
// All measurements are local to the drawing. The skin itself is supplied by
// the book, so even the distant mountains have transparent, broken edges.
const sharp=require('sharp')
const path=require('node:path')
const ink='#3f2e21', pale='#fff8dd', stone='#e9d4a4', shade='#b69771', gold='#e4ac47', brass='#eccc81'
const blue='#44597b', red='#af362d', grey='#748499'
const loop=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const d=(points,fill='none',pen=ink,w=1.6)=>`<path d="${points}" fill="${fill}" stroke="${pen}" stroke-width="${w}"/>`
const line=(points,pen=ink,w=1.2)=>d(points,'none',pen,w)
const spot=(x,y,r,fill,pen=ink,w=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${pen}" stroke-width="${w}"/>`
const at=(x,y,s,body,a=0)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">${body}</g>`
const mirror=body=>`<g transform="scale(-1 1)">${body}</g>`
const faint=(opacity,body)=>`<g opacity="${opacity}">${body}</g>`
const wash=(points,c,o)=>faint(o,d(points,c,'none'))
let seed
const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const grad=(id,colors,vertical=false)=>`<linearGradient id="${id}" x2="${vertical?0:1}" y2="${vertical?1:0}">${colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`
const gradients=grad('stone',[shade,stone,pale,stone,shade])+
  grad('metal',['#4c5364','#bac8d5','#fffff8','#b6c5d3','#808ca1','#566176','#e4eaf2','#fbffff','#647589'])+
  grad('gilt',['#8e5328','#f7d47a','#fff1a7','#ce802d','#995322','#e9b552','#fff4ad','#985623'])+
  grad('roof',['#263950','#7b91a8','#516a89','#30435c','#1e2738'])+
  grad('lacquer',['#651b1c','#c8352d','#fb7853','#a22a21','#692322'])+
  grad('bone',['#9b7d58','#fff6cd','#fffbee','#edcc94','#ab8055'])
const lancet=(x,y,s=1)=>at(x,y,s,d('M0 0V-14Q0 -20 4 -24Q8 -20 8 -14V0Z','#4a4140',ink,1.4)+line('M4 0V-15M0 -9H8M-1 2H10',pale,1.1))
const mason=(w,h)=>faint(.6,loop(Math.floor(h/6),i=>at(0,i*6,1,line('M0 0h'+w+' M'+(i%2?5:11)+' 0v5','#886749',.85)+
  loop(Math.floor(w/14),j=>line('M'+(j*14+(i%2?3:9))+' 0v6','#835c40',.7)))))
const merlons=n=>loop(n,i=>at(i*8,0,1,d('M0 1V-5H5V1',stone,ink,1.35)+line('M2 -4v4',pale,1.6)))
const pennon=castle=>{
  const lion=d('M2 -4L1 -8 6 -6 9 -8 9 -3Q19 0 25 -4L28 -1 30 -7Q26 -12 23 -8Q20 -6 20 -10Q27 -15 32 -10L31 0 26 1 29 5 19 6 22 1 12 1 9 6 0 6 6 2 6 -1 1 -1Z',gold,ink,.9)
  const device=castle?d('M-12 11L-12 -7 -14 -12 -10 -11 -8 -13 -6 -10 -4 -10 -4 -16 -6 -20 -2 -19 0 -21 2 -19 6 -20 4 -16 4 -10 7 -10 8 -13 11 -11 14 -12 12 -7 13 11H3V4Q0 -1 -3 4V11Z',gold,ink,1.15)+
    line('M-9 -6v4M0 -15v5M9 -6v4M-12 -1h24',ink,1.48):
    loop(3,i=>at(-11,-13+i*10,.57,lion,3))
  return line('M0 6V-58',ink,3)+line('M-1 0V-57',gold,1)+spot(0,-60,2.6,gold)+
    d('M0 -54C23 -60 32 -43 59 -54L55 -35 61 -15C35 -1 24 -23 0 -13Z',red)+
    line('M2 -52Q16 -55 28 -49T56 -51M2 -16Q12 -20 30 -15T57 -17',gold,1.6)+
    wash('M33 -47Q28 -33 37 -12L45 -11 42 -47Z','#702831',.54)+at(19,-32,.91,device)
}
function tree(x,y,s,c){
  return at(x,y,s,d('M-2 0L-2 -14C-21 -17 -15 -30 -11 -33Q-16 -44 -5 -48Q1 -64 7 -48Q19 -40 13 -33Q24 -17 3 -14L2 0Z',c)+
  line('M0 0V-36M0 -22L-8 -31M0 -28L8 -38M2 -16L8 -21',ink,1.75)+
  line('M-9 -34Q-10 -43 -5 -43M-9 -23L-12 -28M-1 -47L3 -51','#e4d285',2.3))
}
function meadow(){
  return wash('M8 190Q51 166 119 179T239 165L332 194 301 214 184 230 46 217Z','#9eae73',.82)+
    d('M6 210Q76 185 133 206Q169 222 203 208T329 210L295 218Q270 229 181 226Q104 238 55 218Z','#abb977','#685536',1.2)+
    line('M28 213Q81 206 124 218T242 218M149 229Q228 226 269 216','#fff1aa',2.4)+
    loop(92,()=>at(24+rnd()*286,205+rnd()*19,.45+rnd()*.45,line('M-4 -1L0 1 -1 -5M0 1L4 -2','#504424',1.15)))
}
function battlement(x,y,w,h,n){
  return at(x,y,1,d('M0 0L'+w+' -1v'+h+'H0Z','url(#stone)')+mason(w,h)+merlons(Math.floor(w/8))+
    line('M0 4h'+w+'M0 8h'+w,ink,1.3)+loop(n,i=>lancet(3+(w-7)*i/n,31,.63)))
}
function turret(x,y,s){
  return at(x,y,s,d('M-12 0L-12 -68 12 -67 13 1Z','url(#stone)')+
    at(-12,-66,1,mason(24,61))+lancet(-3,-28,.72)+line('M-13 -55H13M-15 -63H15',ink,2)+
    d('M-17 -64Q-4 -84 0 -118Q6 -84 18 -64Z','url(#roof)')+
    line('M-10 -68L0 -111M-6 -68L0 -104M0 -117V-127',pale,1.15)+
    line('M0 -115V-129',ink,1.5)+spot(0,-126,2.3,gold))
}
function castile(){
  const crag=d('M15 203L43 168 53 157 254 131 278 160 288 188 322 206 286 214 218 218 139 220 64 211Z','#bda67e')+
    loop(18,i=>at(40+i*13,163+rnd()*12,1,d('M-13 34L-2 0 11 -10 16 1 10 21 4 34 2 42Z',i%3?'#e6d09d':'#c6ab82','#805d43',1)+
      wash('M5 0L11 -10 16 1 10 20 2 37Z','#69432d',.47)+line('M3 0L0 9 1 14 -7 29','#fff0c1',1.4)))
  return meadow()+crag+tree(54,174,1.22,'#5c784e')+tree(78,159,.97,'#869953')+
    turret(151,135,.96)+turret(199,113,.68)+
    d('M82 100L130 70 196 78 226 113Z','url(#roof)')+
    d('M71 106L127 105 130 76 168 109 184 121 197 175 74 158Z',stone)+
    at(80,107,1,mason(94,48))+loop(5,i=>lancet(89+i*15,140,.73))+
    battlement(176,75,70,98,4)+d('M246 74L264 87 260 165 246 174Z',shade)+
    at(181,69,1,pennon(true))+turret(173,174,.73)+turret(247,178,.8)+turret(262,159,.54)+
    turret(77,165,.74)+turret(110,168,1.13)+turret(136,168,.72)+
    battlement(128,148,97,28,0)+
    d('M192 179V163Q201 148 211 163V179Z',ink)+
    d('M190 177L210 177 258 207 239 209Z',stone)+line('M194 182H218M199 186H226M206 190H232M215 194H237M220 198H242M228 202H249')+
    tree(30,202,.86,'#788649')+tree(69,208,.67,'#526a54')+tree(89,202,.57,'#799451')+
    tree(273,198,1.19,'#496748')+tree(299,208,.86,'#8a934b')+tree(115,214,.42,'#566e48')
}
function minster(x,y,s){
  return at(x,y,s,d('M0 0V-111H41V0Z',stone)+at(0,-110,1,mason(41,102))+
    d('M41 0L53 -9V-104L41 -111Z',shade)+at(0,-111,1,merlons(5))+
    loop(3,i=>lancet(5+i*11,-63,.98)+lancet(5+i*11,-21,1.26))+
    line('M0 -60H41M0 -96H41M0 -56H41M0 -52H41M0 -15H41',ink,1.5)+
    [0,38].map(a=>at(a,0,1,d('M-2 0L0 -111 2 -132 5 -110 7 0Z',pale)+line('M1 -85V-13','#967444',1.3))).join(''))
}
function york(){
  return meadow()+tree(37,179,1.41,'#7e934c')+tree(289,185,1.35,'#607454')+
    minster(116,136,.96)+
    d('M51 134L90 94 199 87 220 132Z',grey)+
    d('M57 135L193 124 199 165H58Z',stone)+loop(7,i=>lancet(65+i*13,161,1))+
    minster(144,165,.89)+minster(229,165,.87)+
    d('M181 165V107L206 75 231 107 232 166Z',pale)+line('M179 108L206 71 233 107M206 72V61M201 67H211',ink,2.5)+
    spot(206,113,19,blue,ink,2)+spot(206,113,16,blue,brass,1.3)+
    loop(12,i=>at(206,113,1,line('M0 -17V-4L-4 -11L0 -17 4 -11 0 -4',pale,1.05),i*30))+
    spot(206,113,4,red,brass)+lancet(197,180,2.2)+
    at(261,109,1.24,pennon(false))+
    loop(7,i=>at(30+i*17,177,.9,d('M0 0V-22L11 -37 22 -22V0Z',pale)+
      d('M-2 -20L10 -37 22 -37 32 -20Z',i%2?red:'#ad6840')+lancet(8,0,.55)))+
    battlement(43,174,221,30,0)+battlement(96,158,37,53,2)+battlement(254,151,33,57,2)+
    d('M151 210V187Q164 164 178 187V210',ink)+
    line('M147 205V186Q164 158 182 186V205',shade,4)+
    line('M149 214Q173 214 187 225M174 211L199 223','#f6d79b',5)+
    tree(31,209,.91,'#657742')+tree(65,214,.61,'#739648')+tree(296,209,.84,'#718644')
}

// Japanese plate: ink allowed to run dry across the hills, folded eaves
// and the ends of the pine needles.
function pine(x,y,s){
  const crown=(x,y,s)=>at(x,y,s,loop(36,()=>at(rnd()*56-28,rnd()*9-6,.7+rnd()*.6,
    line('M-7 1L0 -3 7 -1M-4 -2L-2 -7M0 -3L8 -5','#293837',.9+rnd()*1.7),rnd()*26-13)))
  return at(x,y,s,d('M-7 1Q8 -22 -5 -44L3 -65 -5 -90 10 -70 1 -45Q12 -29 7 0Z','#283638')+
    line('M2 -38Q26 -38 30 -56L50 -68M2 -48Q-12 -48 -32 -62L-38 -70M4 -69L17 -91M21 -45L38 -46','#293433',3.4)+
    crown(-12,-91,.78)+crown(17,-95,.61)+crown(-30,-71,.83)+crown(41,-67,.76)+crown(27,-48,.79)+crown(-9,-44,.6))
}
function temple(){
  const mt=wash('M-3 164L52 92 78 75 94 50 111 36 135 9 170 54 190 73 216 56 306 144Z','#657d84',.17)+
    loop(155,i=>{
      const x=132+rnd()*16,y=11+rnd()*45, len=10+rnd()*95
      return faint(.075+rnd()*.22,at(x,y,1,d('M0 0Q-7 19 -13 17L-30 50 -41 57 -'+len+' 95Q-25 48 -20 23Z','#435b63','none'),i%3?0:-71))
    })
  const eaves=d('M-86 -15Q-58 -6 -26 -21L0 -35 27 -20Q68 -3 88 -18C79 -5 65 0 41 1L-55 0Q-81 -3 -86 -15Z','#364348','#29333a',2.6)+
    line('M-86 -16C-67 -8 -32 -14 0 -37Q49 -4 88 -18M-77 -7Q-43 6 74 -7','#222f34',2.3)+
    loop(23,i=>at(-65+i*5.9,-3,1,line('M0 0l'+((11-i)*1.7)+' '+(-15+Math.abs(11-i)*.88),'#90a3a3',.91)))
  const level=d('M-49 31V-1H50V32Z','#d6cbb1','#353838',1.8)+
    loop(7,i=>at(-48+i*16,0,1,line('M0 30V-4','#272f30',4.5)+line('M1 27V1','#9e5442',1.4)))+
    line('M-52 5H52M-50 24H50M-45 10H47M-51 29H51','#3d4240',2.6)+
    loop(9,i=>at(-43+i*10,0,1,line('M0 24V11','#3f4f4f',1.3)))+eaves
  const shrine=at(213,68,.79,line('M0 -62V-22M-4 -46H4M-6 -42H6M-6 -38H6','#333539',2)+spot(0,-58,3,ink)+level)+
    at(213,102,.94,level)+at(213,139,1.12,level)+
    d('M197 173V148H225V174Z','#292b2a')+
    loop(7,i=>at(212,173+4.2*i,1,line('M-'+(19+i*5)+' 0h'+(38+i*10),'#354249',2)))
  return mt+wash('M4 174Q49 137 92 154L149 108 217 153 304 140 339 187Z','#4d6769',.24)+
    faint(.55,pine(52,182,.71)+pine(140,171,.7)+pine(309,171,.6))+
    loop(160,i=>at(rnd()*267+17,169+rnd()*48,1,faint(.14+rnd()*.39,line('M0 0q16 -2 31 0','#334c55',rnd()*2.5))))+
    shrine+pine(98,196,1.3)+pine(285,196,.84)+pine(42,197,.62)+
    loop(40,()=>at(53+rnd()*229,213+rnd()*20,1,faint(.46,line('M0 0l'+rnd()*27+' -2','#3e575d',1.2))))+
    at(30,99,1,line('M0 0H15V22H0ZM4 3V17L8 11 12 18M4 8H12V3M9 1V9','#9f372a',2.35),-6)
}
function script(){
  // Brush strokes of 日本語. Printed separately from the landscape so
  // the caption has its own position and an accessible Japanese name.
  const brush=a=>a.map(x=>d(x,'#22282b','none')).join('')
  return at(0,0,1,brush([
    'M12 16L23 19Q24 54 21 82L16 87 13 77Q17 29 12 16Z',
    'M16 19L58 13 66 18Q63 40 63 77L57 86 53 80Q58 49 55 21L25 23Z',
    'M17 48L46 43 52 48 20 52Z','M17 76L56 72 59 79 17 82Z']))+
    at(76,0,1,brush(['M5 30Q24 33 74 23L84 29Q32 34 10 38Z',
    'M39 4Q49 5 51 11L48 39 50 83 44 93 40 83 43 14Z',
    'M37 31L45 34Q26 70 1 78Q25 55 37 31Z','M47 33Q72 62 92 66L78 74Q57 56 47 33Z',
    'M24 69L58 64 65 69 30 74Z']))+
    at(176,0,1,brush(['M10 9L30 12 33 18 15 16Z','M1 26L32 21 36 26 6 32Z',
    'M7 39L30 34 34 38 10 44Z','M9 50L30 46 33 50 11 55Z',
    'M8 59L14 61 29 57 36 61 31 83 13 86 11 90ZM16 65L17 80 26 78 27 63Z',
    'M39 13L77 7 86 12 43 18Z','M55 13L63 13 54 48 47 48Z','M41 29L72 23 79 27 73 46 65 47 70 30 43 34Z',
    'M35 48L83 41 90 47 39 53Z','M41 58L48 59 74 54 82 59 79 87 72 84 50 87 46 91ZM50 64L51 80 72 77 73 61Z']))
}

const metal='url(#metal)', gilt='url(#gilt)'
function cup(){
  const letters={
    C:'M8 1Q0 -2 0 6T8 11',R:'M0 12V0H4Q11 3 4 6H1L8 12',T:'M0 0H8M4 0V12',
    W:'M0 0L2 12 4 5 6 12 8 0',H:'M0 0V12M8 0V12M0 6H8',A:'M0 12L4 0 8 12M2 8H6',
    K:'M0 0V12M8 0L0 6 8 12',O:'M4 0Q8 0 8 6T4 12Q0 12 0 6T4 0Z',N:'M0 12V0L8 12V0'}
  const inscribe=(s,y,sz)=>at(0,y,sz,[...s].map((c,i)=>{
    const x=(i-(s.length-1)/2)*11.3
    return at(x-4,-.0025*x*x,1,line(letters[c],'#343545',1.9),-x*.26)
  }).join(''))
  const floret=spot(0,0,7,blue)+loop(4,i=>at(0,0,1,d('M0 0Q-5 -6 0 -6Q5 -6 0 0',gold,ink,.7),90*i))+spot(0,0,1.6,red)
  const handle=d('M65 70Q95 26 117 51C144 80 92 99 86 122Q81 147 68 148L63 132Q74 136 76 125C77 92 122 86 112 63Q100 47 74 90Z',gilt,ink,2.3)+
    line('M80 125C81 94 134 80 117 57Q103 39 82 68',pale,2.2)+at(113,57,1.35,floret)+
    d('M90 105Q112 95 117 112Q104 103 93 116Q108 115 109 129Q95 119 85 126Z',gilt)+
    d('M80 62Q86 43 104 34L91 33Q107 19 125 31Q116 34 115 43Q98 40 80 62Z',gilt)
  return at(136,0,1,
    wash('M-113 310Q-76 294 43 294L124 308Q60 326 -113 310Z','#624530',.24)+
    handle+mirror(handle)+
    d('M-83 286Q-72 273 -47 267Q-12 248 -12 218V164H12V218Q14 253 57 271Q98 281 79 300C66 318 -56 319 -78 300Z',metal,ink,2.7)+
    d('M-83 285Q-70 302 0 302T83 285L80 302Q28 329 -76 304Z',gilt,ink,2)+
    line('M-77 296Q-13 323 78 296',pale,2.2)+
    loop(9,i=>at((i-4)*16,284-((i-4)**2)*.6,.82,floret))+
    loop(9,i=>line('M'+((i-4)*3)+' 243Q'+((i-4)*5)+' 263 '+((i-4)*15)+' 270','#6e583b',1.55))+
    d('M-19 170H18L22 181Q15 187 9 188L25 199 28 211 12 224 18 233 -19 233 -13 224 -29 209 -24 197 -10 189 -22 181Z',gilt,ink,2.3)+
    at(0,206,1.85,floret)+at(19,205,.98,floret)+at(-19,205,.98,floret)+
    d('M-87 32Q-68 25 -58 60Q-73 154 -13 176H13Q76 149 62 54L87 31Z',metal,ink,2.4)+
    loop(9,i=>at((i-4)*13,122,1,d('M-7 0Q-4 35 '+(4-i)*10+' 48Q7 33 7 0Z',metal,'#524533',1.4),(i-4)*2))+
    d('M-88 28Q-90 39 -73 51L-68 103Q-70 130 0 136Q65 130 68 103L73 51Q88 38 88 28Q0 5 -88 28Z',metal,ink,2.65)+
    d('M-88 28Q-89 11 0 10T88 28Q83 48 0 47T-88 28Z',gilt,ink,2.6)+
    d('M-79 26Q-39 5 78 25Q74 39 0 39T-79 26Z','#6b4e37')+
    d('M-76 47Q0 66 76 46L75 56Q0 78 -75 56Z',gilt)+
    d('M-68 105Q0 126 68 105L66 117Q0 139 -67 117Z',gilt)+
    loop(13,i=>spot(-66+i*11,60-.002*(-66+i*11)**2,2.6,i%2?red:blue))+
    inscribe('CRTW',72,1.62)+inscribe('HACKATHON',98,1.08)+
    loop(7,i=>at(-48+i*16,121-((3-i)**2)*.74,.65,floret)))
}
function chess(){
  // A carved walnut board in a shallow three-quarter view, with red
  // and bone men resting on the same perspective grid as the squares.
  const xy=(a,b)=>[106+a*32.6-b*10.7+a*b*.85,69+a*5.4+b*19.1+a*b*.2]
  const poly=(v,fill,w=1.4)=>d('M'+v.map(p=>p.join(' ')).join('L')+'Z',fill,ink,w)
  const quad=(x,y,w,h,fill)=>poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(pt=>xy(...pt)),fill)
  const board=wash('M3 243L98 150 391 202 321 291 278 308 18 268Z','#795132',.35)+
    d('M3 230L110 86 382 111 382 134 348 306 3 251Z','#764327',ink,3)+
    line('M5 244L347 298 380 126M349 286V304',gold,3.3)+
    quad(-.36,-.38,8.72,8.76,'#c18342')+
    loop(64,i=>quad(i%8,Math.floor(i/8),1,1,(i+Math.floor(i/8))%2?'#903b2d':'#f9dfad'))+
    loop(18,i=>spot(...xy(-.08+i*.46,8.19),2.37,i%2?blue:gold))
  function man(a,b,col,type){
    const [x,y]=xy(a+.5,b+.5)
    const fill=col?'url(#lacquer)':'url(#bone)',dark=col?'#5a231b':'#715637'
    const foot=d('M-16 -6Q-8 -10 -9 -17L-7 -32H7L9 -18Q9 -10 16 -6V0Q3 9 -16 0Z',fill,ink,2.35)+
      line('M-14 -6Q0 0 14 -6M-10 -13H10M-8 -28H8',dark,1.7)
    const head={
      pawn:spot(0,-38,10,col?red:pale,ink,2.2)+line('M-6 -38Q-6 -44 -1 -44',brass,2),
      rook:d('M-11 -16L-13 -47 -18 -52V-65H-10V-58H-4V-65H4V-58H10V-65H18V-51L13 -45 11 -16Z',fill,ink,2.3)+line('M-14 -49H15M-9 -43H10M0 -36V-26',dark,2.8),
      knight:d('M-13 -19Q-16 -29 -4 -51L-20 -44 -25 -51 -11 -69 -12 -80 0 -73Q24 -70 16 -18Z',fill,ink,2.4)+
        line('M4 -68Q19 -59 9 -23M8 -63L16 -65M12 -58L18 -60M13 -53L19 -55M13 -48L19 -49M-23 -53L-5 -59 -2 -52',dark,2)+spot(-8,-63,2.1,ink),
      king:d('M-12 -24Q-2 -40 -9 -57L-15 -69 0 -82 15 -68 9 -57Q2 -43 12 -24Z',fill,ink,2.3)+
        d('M-14 -56L-20 -78 -8 -70 0 -84 8 -70 21 -78 13 -56Z',gilt)+line('M0 -95V-78M-7 -89H7',ink,3)+spot(0,-63,4,red)
    }[type]
    return at(x,y,.77+b*.047,wash('M-16 1Q-8 -7 35 -5L17 6 -13 6Z',ink,.44)+foot+head)
  }
  return board+[[0,0,1,'rook'],[4,0,1,'king'],[7,1,1,'rook'],[2,2,1,'pawn'],[5,2,1,'pawn'],
    [1,3,1,'knight'],[6,4,0,'pawn'],[3,5,0,'pawn'],[4,5,0,'knight'],[1,6,0,'king'],[7,7,0,'rook']].map(args=>man(...args)).join('')
}

// A pair of short acanthus sprays flanking each rubric.
function sprays(){
  const sprig=line('M5 47Q57 13 102 35C133 58 146 25 132 17C115 7 111 25 121 25M40 31C19 37 9 9 30 12Q40 14 34 21',ink,2.4)+
    d('M52 29C68 18 67 3 94 7Q85 10 82 18Q104 11 111 21Q90 18 80 25L94 28Q66 26 52 29Z',blue)+
    d('M41 36Q63 31 88 41Q74 42 80 56L64 48Q58 55 51 54Q55 45 41 36Z',red)+
    line('M59 28Q70 21 82 18M53 39L67 45',brass,2.3)+
    d('M133 39Q149 23 162 36Q153 35 148 44Q146 40 133 39Z',gold)+
    spot(122,24,4.3,gold)+spot(34,20,4,red)+spot(100,50,4,gold)+spot(8,46,3.5,gold)
  return at(0,0,1,sprig)+at(760,0,1,mirror(sprig))
}

// Keep the reader free of filter work. Print at twice the final resolution
// and soften the nib with the same laid-paper grain across the opening.
async function print(name,w,h,draw,pixels) {
  seed=875
  const height=Math.round(2*pixels*h/w)
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${2*pixels}" height="${height}" viewBox="0 0 ${w} ${h}" stroke-linejoin="round" stroke-linecap="round" fill-rule="evenodd"><defs>${gradients}</defs>${draw()}</svg>`
  const {data,info}=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const {width}=info, out=Buffer.alloc(data.length)
  const noise=Float32Array.from({length:65536},()=>rnd()-.5)
  function grain(x,y,s){
    x/=s;y/=s
    const u=Math.floor(x),v=Math.floor(y),a=x-u,b=y-v
    const i=256*(v&255), j=256*((v+1)&255), l=u&255,r=(u+1)&255
    return (noise[i+l]*(1-a)+noise[i+r]*a)*(1-b)+(noise[j+l]*(1-a)+noise[j+r]*a)*b
  }
  for(let y=0,i=0;y<height;y++)for(let x=0;x<width;x++,i+=4){
    const dx=grain(x,y,62)*6+grain(x,y,12)*3.2+grain(x,y,4)*2.5
    const dy=grain(y,x,68)*6+grain(y,x,16)*3.7+grain(y,x,4)*2.6
    const j=(Math.round(y+dy)*width+Math.round(x+dx))*4
    if(!data[j+3])continue
    const patina=grain(x,y,72)*29+grain(x,y,21)*29+grain(x,y,7)*28+40*(rnd()-.5)
    const loss=Math.max(0,grain(x,y,35)*.58+grain(x,y,10)*.35-.13)
    for(let c=0;c<3;c++)out[i+c]=Math.min(255,Math.max(0,Math.round(data[j+c]+patina+(245-data[j+c])*loss)))
    out[i+3]=data[j+3]*(.98-.24*loss)
  }
  await sharp(out,{raw:{width,height,channels:4}}).resize(pixels)
    .webp({quality:88,alphaQuality:67,smartSubsample:true,effort:6})
    .toFile(path.resolve(__dirname,'../art/chronicle-'+name+'.webp'))
}
async function build(){
  for(const args of [['castile',340,245,castile,760],['york',340,245,york,760],
    ['temple',340,245,temple,760],['script',270,99,script,430],
    ['cup',272,330,cup,670],['chess',397,314,chess,820],['sprays',760,64,sprays,1050]])await print(...args)
}
build().catch(error=>{console.error(error);process.exitCode=1})

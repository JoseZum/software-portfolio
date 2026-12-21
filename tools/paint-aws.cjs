// Print the ten AWS charges for the reader. Rebuild with Node, Sharp and
// @napi-rs/canvas. Coordinates are pen strokes on a 160 by 184 unit shield.
const { createCanvas, Path2D } = require('@napi-rs/canvas')
const sharp = require('sharp')
const path = require('node:path')
const scale=4, width=160*scale, height=184*scale
const umber='#37251f', chalk='#fff7dc', gold='#eeca79', clay='#b08761', shade='#896349'
let seed, g
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const range=(a,b)=>a+(b-a)*rand()
function wash(d,fill,stroke=umber,w=2.25) {
  const p=new Path2D(d)
  if(fill){ g.fillStyle=fill; g.fill(p) }
  if(stroke){ g.strokeStyle=stroke; g.lineWidth=w; g.stroke(p) }
}
const stroke=(d,color,w)=>wash(d,null,color,w)
function cord(d,w=6,fill=chalk){
  stroke(d,umber,w+3.8)
  stroke(d,fill,w)
}
function spot(x,y,r,fill=gold,w=1.8){
  g.beginPath()
  g.ellipse(x,y,r,1.04*r,.32,0,2*Math.PI)
  g.fillStyle=fill
  g.fill()
  g.lineWidth=w
  g.strokeStyle=umber
  g.stroke()
}
function place(x,y,s,fn,a=0) {
  g.save()
  g.translate(x,y)
  g.rotate(a)
  g.scale(s,s)
  fn()
  g.restore()
}
// The central objects use broad strokes. Fine lines describe facets, grain,
// folds and metal fittings without turning the miniature into a wireframe.
function ec2(){
  cord('M75 50L74 29Q102 31 124 28L123 79L107 80M54 72L34 73 35 118Q55 116 83 118L83 103',6)
  for(let i=0;i<5;i++){
    const p=57+i*10
    stroke('M'+p+' 43v11m1 39v11M46 '+p+'h10m41 0h11',umber,7)
    stroke('M'+p+' 43v11m1 39v11M46 '+p+'h10m41 0h11',gold,4)
  }
  wash('M53 50Q75 52 101 49L102 97 54 98Z',chalk)
  wash('M61 58L94 57 93 89 62 90Z','#a55435',umber,1.65)
  stroke('M65 85L65 62Q79 62 90 61M69 66L69 73',gold,1.3)
  stroke('M94 86l-5 4m4 -11l-11 10m10 -17l-17 17',umber,.95)
  spot(56,54,1.65)
  spot(98,93,1.65)
}
function cube(){
  wash('M-25 -10L0 -20 25 -11 24 11 0 23 -24 12Z',chalk,umber,2.7)
  wash('M0 0L25 -11 24 11 0 23Z',gold,umber,2)
  wash('M-24 -10L1 -1 0 22 -24 12Z','#e3cb99',umber,2)
  stroke('M-20 -4L-20 9 -5 16M-16 -3L-16 8 -6 13M-12 -1L-12 6 -7 9',clay,1.25)
  stroke('M5 1L20 -6M5 5L20 -2',chalk,1.35)
  stroke('M-16 -11L-4 -16 11 -11',clay,1.36)
}
function fargate(){
  cord('M47 58C21 68 26 83 77 84C131 85 142 65 111 58',5.5,gold)
  place(79,48,1.1,cube,-.021)
  place(56,98,.55,cube,.05)
  place(103,98,.55,cube,-.073)
  place(80,111,.62,cube,.028)
}
function lambda(){
  wash('M48 28Q66 25 81 27C89 50 105 84 116 105L126 104 125 123 98 123C84 93 74 65 63 48L47 50Z',chalk,umber,3.1)
  wash('M64 62L77 85Q68 103 61 123L33 124C42 104 54 82 64 62Z',chalk,umber,3.1)
  wash('M39 120L57 114 75 83 60 122Z',gold,null)
  wash('M50 46L62 41Q69 41 72 53L101 117 124 110 124 122 100 122 65 46Z',gold,null)
  stroke('M40 121L58 120 67 99M52 45Q63 42 66 44L70 51M99 120L121 119',shade,1.35)
  stroke('M73 32Q79 42 81 52M76 31L86 54M51 40L54 32 67 31',clay,1.3)
}
function s3(){
  wash('M35 43L126 41C122 58 114 95 112 114Q80 134 49 114Z',chalk,umber,3.2)
  wash('M42 48L52 111Q80 128 109 111L122 47Z','#dbb77f',null)
  wash('M65 56L72 120Q57 118 51 112L39 47ZM88 59L85 121Q97 120 102 113L110 55Z','#fff2ce',null)
  stroke('M53 54L63 118M68 55L74 121M89 55L84 122M109 51L100 117',shade,1.8)
  stroke('M58 71L61 87M65 102L66 109M93 88L92 110M79 65L79 77M107 65L104 94',clay,1.1)
  wash('M35 42C36 22 121 20 126 41C124 58 39 65 35 42Z',chalk,umber,3)
  wash('M44 41C56 30 102 29 117 40C107 52 57 51 44 41Z','#695745',umber,1.65)
  stroke('M50 44Q81 35 108 44',clay,2)
  cord('M48 103Q80 118 113 102',4.6,gold)
  cord('M82 68C112 83 146 94 122 66',4.35,gold)
  spot(81,68,5.5)
  spot(80,67,1.65,chalk,.85)
}
// Three tiers of a banded cylinder, seen just above the horizontal.
function drum(){
  wash('M-31 -29C-32 -46 29 -46 31 -30L30 28C25 46 -29 44 -30 27Z',chalk)
  wash('M-26 -23Q-9 -15 25 -23L23 27Q6 38 -25 27Z','#d3b98f',null)
  wash('M-20 -21Q-16 -19 -10 -19L-9 31 -18 29Z',chalk,null)
  stroke('M20 -19L19 27M16 -14L15 27M11 12L11 29M10 -17L10 -7',shade,1.13)
  for(const y of [-12,8])place(0,y,1,()=>cord('M-30 -1C-28 11 26 14 30 -1',5.7))
  wash('M-31 -29C-30 -45 29 -46 31 -30C31 -15 -28 -12 -31 -29Z',chalk,umber,2.4)
  wash('M-22 -29C-18 -36 18 -36 23 -30C17 -23 -18 -23 -22 -29Z','#9c7456',umber,1.4)
  stroke('M-16 -28Q-5 -33 16 -28',gold,1.1)
}
function dynamodb(){
  place(70,76,1.17,drum,-.036)
  wash('M100 35L128 33 111 64 132 62Q111 85 79 115L94 77 76 78Z',gold,umber,3.3)
  wash('M102 38L116 38 94 72 82 73ZM105 70L124 66 91 102Z',chalk,null)
  stroke('M104 59L118 40M88 74L96 74',shade,1.3)
}
function rds(){
  cord('M49 56Q13 76 50 93M109 58Q143 72 109 91',5,gold)
  place(79,74,.86,drum,.014)
  for(let i=0;i<4;i++)place(79,74,1,()=>{
    wash('M-49 -44L-22 -46 -32 -38 -18 -24 -24 -18 -40 -34 -48 -21Z',chalk,umber,2.2)
    stroke('M-44 -40L-37 -39 -24 -24',clay,1.4)
  },i*Math.PI/2)
}
function star(){
  wash('M0 -29C5 -11 11 -5 27 0Q5 4 0 29Q-6 5 -28 0Q-6 -4 0 -29Z',gold,umber,2.7)
  wash('M-18 0L0 -4 0 -21 4 -1 19 0 0 3 0 19 -3 2Z',chalk,null)
  stroke('M0 -9L0 10M-8 0H8',shade,1.15)
}
function aurora(){
  place(63,76,1.02,drum,-.035)
  place(108,89,1.13,star,.07)
  place(102,37,.43,star,-.071)
  place(127,53,.34,star,.05)
}
function cloudfront(){
  wash('M80 25C144 23 146 122 82 123C16 126 11 29 80 25Z','#57768b',umber,2.8)
  cord('M80 25C144 23 146 122 82 123C16 126 11 29 80 25Z',5.8)
  cord('M31 71Q77 60 111 111M67 120Q41 73 91 33Q110 61 100 117',3.9,gold)
  for(const [x,y] of [[59,70],[91,34],[102,99]]){
    spot(x,y,10,chalk,2.4)
    spot(x,y,4.7,'#93512e',1.7)
    stroke('M'+(x-2)+' '+y+'l1 -2',gold,1.4)
  }
}
function sagemaker(){
  const shell='M78 36L62 27 46 36 45 53 30 61 29 90 45 99 46 113 63 122 80 112 95 121 110 111 111 96 128 87 128 59 111 50 112 34 96 26Z'
  wash(shell,'#63587c')
  cord(shell,6)
  cord('M78 36Q77 75 80 112',5.3)
  wash('M78 60L91 67 92 81 79 90 66 82 65 68Z',gold)
  wash('M78 68L84 72 84 79 79 82 73 79 73 72Z',shade,umber,1.7)
  stroke('M37 86L42 90 46 90M37 81L50 88M118 56L124 60M115 59L123 65',clay,1.5)
}
function bedrock(){
  cord('M81 120L64 127 45 115 45 100 31 92 30 69 45 60 45 42 65 28 81 35Z',6)
  cord('M65 29L65 49M45 60L57 68 71 60 71 49M59 67L59 78 46 86M59 78L68 84M45 100L65 88M54 119L69 107',5)
  cord('M82 58L105 58 106 39M82 72L124 71M82 85L107 85 117 99M83 100L97 99 97 114',5.7,gold)
  for(const [x,y] of [[106,36],[125,71],[118,100],[97,115]]) {
    spot(x,y,7,chalk,2.4)
    spot(x,y,2.65,shade,1.5)
  }
}

// Each escutcheon has its own cut, dye and lay of the brush.
const cuts={
  ec2:['#bd6336','M8 11Q52 13 92 9L148 8Q146 40 149 79C149 128 117 154 82 174C37 155 11 125 11 94Z',ec2,-.028],
  fargate:['#ba4d34','M10 7Q57 12 88 9L152 10Q146 43 149 75C148 134 115 158 78 174C40 154 13 133 10 90Q6 48 10 7Z',fargate,.023],
  lambda:['#ce8533','M11 10L59 9Q108 13 149 10Q146 58 148 84Q152 140 81 175C36 154 16 137 11 94Z',lambda,.048],
  s3:['#647e4a','M7 10Q52 9 81 13Q109 12 148 9L150 87C149 126 120 157 79 171Q15 145 12 98Z',s3,-.047],
  dynamodb:['#9d4964','M12 9Q50 11 81 8Q117 7 149 10Q146 59 148 77C151 123 122 154 81 173C50 163 8 125 9 71Z',dynamodb,.019],
  rds:['#804765','M9 12Q40 13 85 8L152 11L149 89C147 137 103 163 76 175C28 147 12 127 11 94Z',rds,-.039],
  aurora:['#965379','M8 10L76 9Q119 13 148 9Q152 42 146 96C143 132 113 158 77 173Q11 143 10 91Z',aurora,.041],
  cloudfront:['#456292','M11 9Q82 14 148 9Q146 58 150 93C149 132 116 157 81 175Q7 145 11 88Z',cloudfront,-.038],
  sagemaker:['#685594','M8 11Q39 9 80 12L151 8Q145 36 149 74C147 130 130 147 82 174Q14 149 12 96Z',sagemaker,.027],
  bedrock:['#347d72','M12 9Q66 14 148 9Q153 60 147 98Q143 142 76 172C39 156 11 133 10 85Z',bedrock,.031]
}
function enamel(d,ground) {
  wash(d,ground,umber,4.1)
  g.save()
  g.clip(new Path2D(d))
  // Thin washes over the field run in different directions on each leaf.
  const lean=range(-.54,.58)
  for(let i=0;i<92;i++){
    const x=range(-28,185), y=range(-25,156), len=range(30,115)
    g.globalAlpha=range(.027,.092)
    const a=x+lean*len
    stroke('M'+x+' '+y+'Q'+(a+range(-12,12))+' '+(y+len*.68)+' '+a+' '+(y+len),
      rand()<.54?'#ffeabc':'#30151c',range(.6,10))
  }
  g.globalAlpha=1
  stroke(d,'#47221b5e',10)
  // A hairline of bole between the cut and the colour. Let it run out
  // towards the point, where the page is rubbed most by the reader.
  g.translate(80,82)
  g.scale(.921,.925)
  g.translate(-80,-82)
  stroke(d,'#392820a3',2.15)
  g.translate(-.94,-.94)
  stroke(d,'#ffe69cb3',1.46)
  g.restore()
  for(let j=0;j<18;j++){
    const x=19+j*6.46,y=14+range(-1.3,1.3)
    if(rand()>.3)stroke('M'+x+' '+y+'l-3 4','#46261d8e',.89)
  }
  g.save()
  g.translate(range(-2.5,2.6),range(-1.6,1.9))
  stroke(d,'#281a15ac',1.3)
  g.restore()
  // A dot of burnished ochre at the foot and two at the shoulders.
  for(const [x,y,r] of [[23,23,2.3],[136,22,2.1],[80,150,3.2]]) {
    spot(x+range(-1,1),y,r,gold,1.13)
  }
}
function wear(d) {
  g.save()
  g.clip(new Path2D(d))
  for(let i=0;i<920;i++){
    const x=rand()*160,y=rand()*180
    const k=i%26===0?2.1:i%8===0?1.25:.6
    g.globalAlpha=range(.17,.74)
    place(x,y,k,()=>wash('M-1 0L-.6 -1 1 -.4 .6 .8 -1 1Z',rand()<.64?'#fff8df':'#4c3625',null),rand()*Math.PI)
  }
  for(let i=0;i<65;i++){
    const x=range(7,150),y=range(7,172),len=range(2,16)
    g.globalAlpha=range(.1,.36)
    stroke('M'+x+' '+y+'l'+len+' '+range(-13,9),'#fff6df',range(.41,1.3))
  }
  g.restore()
}
// Warp the fibres together with the underdrawing. The largest marks are
// pools of faded colour, the smallest are dry brush and flecks of chalk.
function rub() {
  const pigment=g.getImageData(0,0,width,height).data
  const raw=Buffer.alloc(pigment.length)
  const grain=Float32Array.from({length:65536},()=>rand()-.5)
  function dye(x,y,p) {
    x/=p; y/=p
    const u=Math.floor(x),v=Math.floor(y), a=x-u,b=y-v
    const i=(v&255)*256,j=((v+1)&255)*256,l=u&255,r=(u+1)&255
    return (grain[i+l]*(1-a)+grain[i+r]*a)*(1-b)+(grain[j+l]*(1-a)+grain[j+r]*a)*b
  }
  const clamp=n=>Math.max(0,Math.min(255,Math.round(n)))
  for(let y=0,i=0;y<height;y++)for(let x=0;x<width;x++,i+=4){
    const dx=dye(x,y,45)*10+dye(x,y,14)*5+dye(x,y,4)*3.85
    const dy=dye(y,x,66)*10+dye(y,x,15)*5+dye(y,x,5)*4.3
    const j=(Math.round(y+dy)*width+Math.round(x+dx))*4
    if(!pigment[j+3]) continue
    const dark=dye(x,y,150)*60+dye(x,y,52)*45+dye(x,y,22)*36
    const grit=dye(x,y,9)*41+dye(x,y,4)*29+(rand()-.5)*70
    const loss=Math.max(0,dye(x+51,y-9,96)*.63+dye(x,y,26)*.53+dye(x,y,10)*.44-.029)
    const opacity=.96-Math.max(0,loss-.19)*.42
    for(let c=0;c<3;c++) {
      let v=pigment[j+c]
      const stain=dark*(.9-Math.abs(v-126)*.004)
      raw[i+c]=clamp(v+stain+grit*.86+loss*(245-v)*.62)
    }
    raw[i+3]=clamp(opacity*pigment[j+3])
  }
  return sharp(raw,{raw:{width,height,channels:4}})
}
async function paint(){
  for(const [id,[ground,d,draw,angle]] of Object.entries(cuts)){
    seed=Array.from(id).reduce((n,c)=>n*37+c.charCodeAt(0),62)>>>0
    const canvas=createCanvas(width,height)
    g=canvas.getContext('2d')
    g.scale(scale,scale)
    g.lineJoin=g.lineCap='round'
    enamel(d,ground)
    place(80,75,.99,()=>{g.translate(-80,-75);draw()},angle)
    wear(d)
    await rub().resize(320).webp({quality:86,alphaQuality:40,effort:6,smartSubsample:true})
      .toFile(path.resolve(__dirname,'../art/arms-aws-'+id+'.webp'))
  }
}
paint().catch(err=>{console.error(err);process.exitCode=1})

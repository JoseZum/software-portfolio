// Rebuild with Node, Sharp and @napi-rs/canvas. No map tiles or runtime map library.
// This is a 1,000-unit survey. Paths, fields, woods and towns are separate ink passes.
// Only the two finished WebPs are used by the reader. Live lettering is in pages.js.
const { createCanvas, Path2D, loadImage } = require('@napi-rs/canvas')
const sharp = require('sharp')
const path = require('node:path')
const art = path.resolve(__dirname, '../art')
const source = name => path.join(__dirname, 'itinerary', name)
const scale = 2
const size = 1000 * scale
const plate = createCanvas(size,size)
const g = plate.getContext('2d')
g.scale(scale,scale)
g.lineJoin = g.lineCap = 'round'

let seed = 1567
function rand() {
  seed = (Math.imul(seed,1664525) + 1013904223) >>> 0
  return seed / 4294967296
}
const choice = list => list[Math.floor(rand()*list.length)]
const between = (lo,hi) => lo + (hi-lo)*rand()
const clamp = (v,max=1) => Math.min(max,Math.max(0,v))
const ink = '#472d19'
function pen(d, fill, stroke, width=1) {
  const p = new Path2D(d)
  if(fill) { g.fillStyle=fill; g.fill(p) }
  if(stroke) { g.lineWidth=width; g.strokeStyle=stroke; g.stroke(p) }
}
function blob(x,y,w,h,col) {
  g.fillStyle=col
  g.beginPath()
  g.ellipse(x,y,w,h,0,0,Math.PI*2)
  g.fill()
}
function rule(x,y,u,v,col,line=1) {
  g.beginPath()
  g.moveTo(x,y)
  g.lineTo(u,v)
  g.lineWidth=line
  g.strokeStyle=col
  g.stroke()
}
function gradient(x,y,a,b,...inks) {
  const fill=g.createLinearGradient(x,y,a,b)
  inks.forEach((c,i)=>fill.addColorStop(i/(inks.length-1),c))
  return fill
}
function at(x,y,s,angle,draw) {
  g.save()
  g.translate(x,y)
  g.rotate(angle)
  g.scale(s,s)
  draw()
  g.restore()
}
const noise = Float32Array.from({length:256*256},()=>rand()-.5)
const mix = (a,b,f)=>a+(b-a)*f
const curve = x=>x*x*(3-2*x)
function wash(x,y,period) {
  x/=period; y/=period
  const ix=Math.floor(x),iy=Math.floor(y), ax=curve(x-ix),ay=curve(y-iy)
  const a=(iy&255)*256,b=((iy+1)&255)*256,l=ix&255,r=(ix+1)&255
  return mix(mix(noise[a+l],noise[a+r],ax),mix(noise[b+l],noise[b+r],ax),ay)
}
// Broken ground and light chalk on the upper side of the ridges.
function ground() {
  const layer=g.createImageData(size,size)
  const a=layer.data
  for(let j=0,i=0;j<size;j++) for(let k=0;k<size;k++,i+=4) {
    const x=k/scale,y=j/scale
    const hill=wash(x+y*.32,y,110)*.8+wash(x,y,48)*.34+wash(x,y,19)*.21
    const sun=wash(x-9+y*.32,y-11,110)-wash(x+8+y*.32,y+10,110)
    const grit=wash(x,y,6)*15+wash(x,y,2)*11
    a[i]=222+hill*61+sun*68+grit
    a[i+1]=221+hill*24+sun*60+grit
    a[i+2]=168+hill*30+sun*56+grit
    a[i+3]=255
  }
  g.putImageData(layer,0,0)
  // Follow the light along the contour of a hillside in feathered strokes.
  for(let i=0;i<7200;i++) {
    const x=rand()*1000, y=rand()*1000
    const a=wash(x+y*.12,y,136)*3
    const h=wash(x,y,42)
    const len=between(3,34)
    const v=len*Math.sin(a)
    const u=len*Math.cos(a)
    if(h<-.06)rule(x,y,x+u,y+v,'#6b45271a',between(.7,2.5))
    else rule(x,y,x+u,y+v,'#fffad139',between(.6,1.9))
  }
  for(let j=0;j<3500;j++) {
    const x=rand()*1000,y=rand()*1000,w=between(.8,5)
    rule(x,y,x+w,y+between(-1.6,.3),choice(['#72482d60','#fffaca95','#76643368']),between(.55,1.3))
    if(j%7===0) rule(x,y,x-1,y-3,'#65602b94',1)
  }
}
// Strips of tilled land. Each holding has its own direction and headland.
function holding(x,y,angle,w,h,rows) {
  at(x,y,1,angle,()=>{
    const a=between(-28,32)
    const edge=(u,v)=>v+Math.sin(Math.PI*u/w)*a*(.55+.4*v/h)
    const t=h/rows
    for(let i=0;i<rows;i++) {
      const x0=between(-20,15),x1=w+between(-24,15)
      const y0=t*i,y1=y0+t-2
      const stroke=(v)=>`M${x0} ${edge(x0,v)}Q${w/2} ${v+2*(edge(w/2,v)-v)} ${x1} ${edge(x1,v)}`
      pen(stroke(y0)+`L${x1} ${edge(x1,y1)}Q${w/2} ${y1+2*(edge(w/2,y1)-y1)} ${x0} ${edge(x0,y1)}Z`,
        choice(['#e1b067be','#f9e688df','#b4b863a6','#ffffbba1','#ddc780bf','#cad686bd']),'#77502e8a',.9)
      for(let y=y0+3;y<y1;y+=between(3,5)) {
        g.setLineDash([between(3,20),between(.1,4)])
        pen(stroke(y),null,choice(['#86623f56','#fff9c2a1','#96612a54']),between(.65,1.55))
        g.setLineDash([])
      }
      for(let x=x0;x<x1;x+=between(3,12)) {
        const v=edge(x,y0)
        rule(x,v,x+between(-2,1),v-2,'#644727ad',.9)
      }
    }
  })
}
const holdings = [
  [260,187,-.56,93,110,7],[171,258,-.13,94,79,4],[664,818,-.72,128,76,5],
  [95,302,.39,155,98,7],[168,368,-.18,96,77,5],[251,438,.62,103,75,6],
  [543,270,-.32,153,61,5],[656,296,.22,121,85,7],[746,207,.45,91,126,6],
  [783,873,.92,94,114,6],[220,842,.14,225,120,9],[443,888,-.43,128,113,7],
  [576,804,-.27,84,73,5],[807,460,-.64,128,60,4],[758,46,.16,160,94,7],
  [-10,142,.71,135,97,7],[125,193,.85,110,106,7],[62,351,-.37,155,90,6],
  [281,347,-.33,126,105,8],[371,193,-.25,134,98,6],[445,270,-.32,171,59,4],
  [509,115,-.62,140,106,7],[660,99,.04,122,125,8],[778,354,-.60,129,85,6],
  [707,467,-.17,151,66,4],[586,355,.31,86,98,5],[412,480,-.71,96,90,6],
  [47,520,.44,143,118,5],[115,685,.25,169,128,8],[65,888,-.97,154,79,6],
  [268,648,-.45,152,71,5],[443,797,-.3,132,114,8],[532,688,.65,131,74,5],
  [657,673,-.25,152,78,5],[801,712,.34,137,100,7],[735,844,-.78,99,58,5],
  [610,899,.49,155,92,6],[916,498,-.72,120,80,5],
]

// Each path below is also used to reserve its clearing in the forest mask.
const river='M940-30C873 62 976 127 891 164S949 208 911 298S1008 421 952 476C887 531 876 583 777 569S647 507 558 546C472 585 398 515 332 531S295 637 212 632C131 630 155 554 94 597S120 725 68 747S30 833-28 846'
const lake='M924 4C926 38 866 47 876 74S846 99 857 124Q861 140 891 147L886 167Q936 164 952 138Q977 152 981 126Q959 101 981 81Q955 68 945 41Q931 37 938 8Z'
const brooks=[
  'M-22 35Q26 67 29 125T90 194C197 267 53 287 78 345S50 416 82 461S179 504 119 595',
  'M348-10C349 49 435 39 460 112S546 66 574 173S677 109 703 145S803 192 882 175',
  'M998 960Q914 945 821 959C726 971 727 843 649 803S695 703 744 695S849 645 829 566',
  'M244 606Q240 681 348 616T497 585L528 553'
]
const tracks=[
  'M85 181Q203 154 214 206T305 238Q336 230 356 293L365 319',
  'M11 184C61 224 65 210 86 203L185 246',
  'M199 206C236 155 319 119 370 145Q409 166 404 199',
  'M425 386Q449 309 564 304L628 355Q737 343 759 298L832 232',
  'M160 265C211 249 221 299 275 300',
  'M700 437C769 459 825 460 837 383S873 317 874 228L897 202',
  'M248 735C183 718 187 678 117 698L67 701',
  'M231 650C288 655 246 675 328 704L480 775',
  'M454 622C444 643 335 626 326 718C324 736 363 827 401 853',
  'M404 848Q422 923 545 897L610 859',
  'M568 590Q540 677 568 714Q555 836 497 854',
  'M750 690C797 718 817 774 870 747L992 727',
  'M-11 253C44 258 108 306 165 269T254 300',
  'M152-10C101 87 210 167 189 241L239 258',
  'M257 278C244 197 365 236 407 189S577 212 651 121S720 59 781-20',
  'M647 118Q654 199 749 172T916 213L1022 184',
  'M350 320C366 293 322 255 398 196',
  'M527 371C572 316 551 236 660 264L718 362',
  'M732 434Q780 406 824 426T903 413Q928 376 1006 356',
  'M709 435Q788 509 741 577T739 702Q856 700 921 811L1030 826',
  'M760 703Q750 738 786 768T822 944L873 1010',
  'M185 281C130 377 236 398 231 479S324 561 231 673S176 719 211 771Q179 805 123 831L-25 902',
  'M433 342C354 359 364 427 308 438S222 450 223 490',
  'M158 810C193 829 217 877 288 874T263 1010',
  'M361 805C386 844 494 871 536 840S626 911 671 877Q679 837 753 792',
  'M532 841C556 796 629 772 590 736S644 686 732 708',
  'M205 773Q222 738 257 749L332 788',
  'M-10 459C52 497 75 407 131 451S214 407 235 476',
]
const pilgrimage='M249 282C263 333 313 328 352 310S414 271 453 309Q489 361 532 351C597 334 588 413 655 423Q708 433 727 412C760 467 652 439 622 485C607 513 552 489 563 555C574 609 494 596 497 647S566 728 477 758Q388 770 357 796'
function pathMask() {
  const ctx=createCanvas(1000,1000).getContext('2d')
  ctx.lineJoin='round'
  for(const [list,width] of [[[river],34],[brooks,14],[tracks,8],[[pilgrimage],13]]) {
    ctx.lineWidth=width
    for(const d of list) ctx.stroke(new Path2D(d))
  }
  ctx.fill(new Path2D(lake))
  return ctx.getImageData(0,0,1000,1000).data
}

// The rows of pollarded oaks and firs are overprinted back to front.
function tree(x,y,k,pine) {
  const shade=wash(x,y,73)+rand()*.45
  const bright=shade>.45
  const dark=shade<.06
  const crown=bright?'#adb277':dark?'#708259':'#879664'
  at(x,y,k,between(-.16,.16),()=>{
    blob(2.8,1,8,2.45,'#473819a4')
    rule(0,0,0,-8,'#4d321d',2)
    const hue=gradient(-6,-21,6,-6,bright?'#d3d392':'#b6c384',crown,crown,dark?'#354933':'#566037')
    if(pine){
      pen('M0-29L5-20 3-21 7-14 4-16 8-10 5-11 9-6 1-6-1-5-9-6-5-10-7-10-4-16-6-16-2-22-4-21Z',hue,'#4c3d2a',1.3)
      pen('M2-6L0-19M2-11L6-8M-2-12L-5-9M3-15L5-13',null,'#38452e',1.1)
    }else{
      g.scale(between(.91,1.13),between(.75,1.13))
      pen('M-3-4Q-9-4-9-10Q-12-14-8-17Q-9-22-5-22Q-4-26 0-24Q4-26 5-22Q10-22 9-18Q13-16 10-11Q11-6 6-6Q2-2-3-4Z',hue,'#3f3524',1.54)
      pen('M-7-15L-5-19-2-20M-4-14L-1-17 1-16M-2-22L1-23',null,'#e6deb886',1)
      pen('M1-7Q5-9 4-12M5-8Q9-13 6-15M-6-10Q-2-8 0-13M5-19L6-17',null,'#3c452ba0',1.25)
    }
  })
}
const woods=[
  // Masses of woodland on the hilltops, leaving the flood plain open.
  [36,12,260,136],[25,213,99,157],[321,12,205,93],[517,42,134,169],
  [864,87,81,146],[1003,291,162,179],[6,416,119,171],[115,516,194,86],
  [372,434,155,73],[96,894,107,129],[190,965,206,63],[915,994,273,181],
  [966,638,118,181],[698,634,165,63],[554,968,188,102],[562,754,87,84],
  [201,647,106,46],[379,602,76,46],[486,211,77,78],[610,284,67,77],[334,385,89,117],[462,730,81,48],[432,139,52,82],[16,29,196,224],[677,10,71,95],[956,637,92,116]
]
function forest(mask) {
  const trees=[]
  for(let y=0;y<1030;y+=5.55) for(let x=0;x<1010;x+=7.1) {
    const u=Math.round(x+between(-5,5)),v=Math.round(y+between(-5,5))
    const index=(v*1000+u)*4+3
    if(mask[index] || mask[index-5*4000])continue
    if([[247,255,85],[725,389,85],[354,721,136]].some(([a,b,r])=>((u-a)/r)**2+((v-b)/(.73*r))**2<1)) continue
    let d=10
    for(const [px,py,w,h] of woods) d=Math.min(d,((u-px)/w)**2+((v-py)/h)**2)
    d+=wash(u,v,36)*.92+wash(u,v,89)*1.06+wash(u,v,14)*.41+rand()*.21
    if(d<1||rand()<.035) {
      if(d<.92)blob(u,v-5,7,7,'#54552ec6')
      trees.push([u,v,d<1?between(.39,.63):between(.20,.42),wash(u,v,88)+rand()*.35>.64])
    }
  }
  for(const t of trees.sort((a,b)=>a[1]-b[1]))tree(...t)
}
function water() {
  for(const d of brooks) {
    pen(d,null,'#594026ba',7)
    pen(d,null,'#558e97',4.7)
    pen(d,null,'#afdbdd',1.3)
  }
  const blue=gradient(0,0,960,180,'#7c91ac','#9aa9c7','#708bad','#8094b1','#94a7bc')
  for(const [width,c] of [[37,'#6b644769'],[34,'#a8b575'],[31,'#5c4b39'],[28,'#d3c892'],[26,'#3d4b54'],[23,'#677e96'],[20,blue]]) {
    pen(river,null,c,width)
    pen(lake,c,c,width*.42)
  }
  // Short scalloped pen strokes run across the river, including the deep pools.
  g.save()
  const body = new Path2D(river).stroke({width:21}).op(new Path2D(lake),2)
  g.clip(body)
  for (let v=0;v<900;v+=3.4) {
    g.beginPath()
    g.moveTo(0,v)
    for(let u=0;u<1000;u+=11) g.quadraticCurveTo(u+5,v+between(1,5),u+11,v)
    g.strokeStyle=choice(['#d6e3e9a1','#dfecf06e','#2c435784'])
    g.lineWidth=between(.8,1.35)
    g.stroke()
  }
  g.restore()
}
function bridge(x,y,angle,k) {
  at(x,y,k,angle,()=>{
    pen('M-13-29L12-29 14 29-10 29Z','#966031',ink,2)
    for(let y=-28;y<29;y+=4.3) rule(-11,y,10,y+.4,choice(['#f4d699','#c49353','#e8c689']),3.6)
    for(const x of [-12,12]){
      rule(x,-28,x,27,'#502c19',3.9)
      rule(x-1.2,-29,x-1.2,27,'#ffdf97',1.5)
      for(let y=-29;y<=29;y+=14.4){
        blob(x,y,3.2,3,'#502c19')
        blob(x-.6,y-.9,2.1,1.9,'#f8cc7a')
      }
    }
  })
}
function roads() {
  for(const [size,tone] of [[4.6,'#785335a8'],[3.2,'#fff5cf'],[1.4,'#fff9ed']])
    for(const d of tracks)pen(d,null,tone,size)
  for(const [x,y,a] of [[86,462,-1.35],[266,581,-.12],[752,561,.29],[916,203,1.48],[644,800,-1.35],[923,398,1.04],[82,699,1.57]])
    bridge(x,y,a,.5)
  for(const [size,tone] of [[12,'#88633f6a'],[9.5,'#7f4425'],[7.5,'#fff6cf']])pen(pilgrimage,null,tone,size)
  bridge(564,546,-.16,.74)
  g.setLineDash([5.8,7.4])
  pen(pilgrimage,null,'#a13119',4.2)
  g.setLineDash([])
}
function farm(x,y,angle,k) {
  at(x,y,k,angle,()=>{
    pen('M-8-2L7-1 15 4 0 9-9 6Z','#53371d87')
    pen('M-8-2L-4-8 9-7 9 5-3 6-8 4Z','#fff1bc',ink,1.2)
    pen('M-7-3L-4-8 0-1 0 6-7 4Z','#bd975c',ink)
    pen('M-4-9L8-8 12-1-1 0Z',choice(['#b65027','#d77539','#e4ad5c','#8d4523']),ink,1.2)
    rule(0,-7,6,-6,'#ffca7a',1)
    rule(3,3,3,5,ink,2)
    rule(7,2,7,3,ink,1.7)
  })
}
function farms() {
  for(const [x,y,a] of [[110,264,.25],[150,456,.1],[219,470,-.27],[652,124,-.5],[842,405,.26],
    [730,706,-.41],[684,823,.2],[238,682,.59],[394,205,-.37],[492,337,-.31],[636,440,.3],
    [360,417,-.19],[795,765,-.23],[573,696,.34],[171,774,.26]]){
    at(x,y,1,a,()=>{
      for(let j=0;j<9;j++) {
        const u=(j-4)*13, v=(j%2?-1:1)*between(9,19)
        rule(u,0,u,v,'#aa8d56',1.1)
        farm(u,v,between(-.23,.23),between(.43,.86))
        if(rand()>.42)tree(u+10,v+2,.5,false)
      }
    })
  }
}

// A few raised banks with exposed stone. Light falls from the top left.
function ridge(x,y,angle,width) {
  at(x,y,1,angle,()=>{
    let v=0
    for(let u=0;u<width;u+=between(4,9)) {
      v=Math.sin(u*.046)*10+Math.sin(u*.14)*2
      const h=between(13,25)*Math.sin(Math.PI*u/width)
      pen(`M${u} ${v}l6 -5 5 4 5 ${h} -10 2Z`,
        gradient(u,v,u+4,v+h,'#fff2b6','#bda470','#746747'),'#6d543282',1.3)
      rule(u+7,v+2,u+12,v+h-1,'#49351ddb',1.1)
    }
  })
}
// The dappled edges are worked in layers from the light cloud bank inward.
// Small volutes, lead-grey undersides and a few white scallops follow the pen.
function mist() {
  const clouds=[]
  for(let i=0;i<6;i++) {
    const r=11+i*3.1
    for(let u=0;u<1040;u+=r*1.17) {
      for(let side=0;side<4;side++){
        const edge=58*Math.exp(-u/142)+103*Math.exp(-(1000-u)/115)
        const dist=10+edge+wash(u,113*side,55)*24-i*12
        if(dist<-r)continue
        const [x,y]=[[u,dist],[1000-dist,u],[1000-u,1000-dist],[dist,1000-u]][side]
        clouds.push([x,y,r*between(.86,1.4),i])
      }
    }
  }
  for(const [x,y,r,i] of clouds) {
    at(x,y,r/20,0,()=>{
      const grey=['#d2d2c2','#b4b7b2','#959b9c','#737780','#595960','#3d3b43'][i]
      const wash=gradient(0,-19,6,16,grey,grey,['#a09d8f','#92918c','#818080','#5f6268','#45464b','#282932'][i])
      pen('M-20 3Q-26-8-14-12Q-11-19 1-16Q8-23 15-13Q26-12 23 0Q26 10 16 12Q12 22 0 17Q-11 21-14 13Q-24 12-20 3Z',wash,'#312d2999',1.2)
      pen('M-16-6Q-5-16 3-8C17 9-4 16-8 6S5-7 3 4Q2 8-2 5M8 13Q17 11 17 1',null,'#30261e9a',1.04)
      pen('M-18 4Q-17 10-11 11Q-7 19 0 14Q9 19 13 12',null,'#fff8df65',1.15)
    })
  }
}
function border() {
  for(const [p,w,color] of [[3,6,'#332415'],[7,3,'#e4b86b'],[10,2,'#332415'],[15,1.2,'#ffe3a7ba']]){
    g.lineWidth=w
    g.strokeStyle=color
    g.strokeRect(p,p,1000-2*p,1000-2*p)
  }
  for(let n=0;n<4;n++) at([0,1000,1000,0][n],[0,0,1000,1000][n],1,n*Math.PI/2,()=>{
    pen('M0 0H111Q34 4 29 29Q4 34 0 111Z','#433526','#2a1c13',2)
    pen('M8 78Q11 20 31 20Q47 15 45 24Q41 32 32 25M78 8Q20 11 20 31Q15 47 24 45Q32 41 25 32',null,'#dba554',2.6)
    blob(17,17,9,9,'#301f15')
    blob(17,17,7,7,'#c28d41')
    blob(15,15,3,3,'#fff1a1')
  })
}
function shade(on) {
  g.shadowColor=on?'#1c1509bf':'transparent'
  g.shadowBlur=on?6:0
  g.shadowOffsetX=on?5:0
  g.shadowOffsetY=on?8:0
}
// Split tails with a rolled reverse. The ribbons leave the skyline unobstructed.
function ribbon(x,y,w,h) {
  g.save()
  g.translate(x,y)
  const a=w-47
  shade(true)
  pen(`M${a} 5C${a-6} -28 ${a+27} -49 ${a+52} -30Q${a+64} -42 ${a+81} -30L${a+64} 25Z`,
    gradient(a,-32,a+39,9,'#f7e0b9','#ac7952','#edcab1','#513627'),ink,2.1)
  pen(`M${a+59} 9Q${a+86} -6 ${a+88} -29C${a+78} -52 ${a+110} -75 ${a+125} -51L${a+118} -16Z`,
    gradient(w,-60,w+20,-12,'#fff9ee','#815944','#d6a679'),ink,2.3)
  shade(false)
  for(let i=0;i<4;i++)
    pen(`M${a+9+6*i} -27q18 2 17 35M${a+94+i*4} -51q11 6 5 12`,null,'#6c4c36',1.23)
  shade(true)
  const sheet=`M0 26Q1-2 27 0Q${a/2} 2 ${a+6} 1Q${a+126} 0 ${a+123} -52C${a+141} -16 ${a+68} 31 ${a-15} 38Q${a+51} 34 ${a+83} 15Q${a+60} ${h} ${a-33} ${h}L71 ${h}Q-4 ${h-5} 7 ${h+39}Q-10 ${h+26} 0 26Z`
  pen(sheet,gradient(0,0,0,h+31,'#fffde9','#fffdf5','#f7f2dc','#fff5d3','#ce9a68'),'#352416',2.8)
  shade(false)
  pen(`M${a-27} 37Q${a+22} 42 ${a+83} 15Q${a+60} 32 ${a-5} 44Z`,'#4d3725','#3b3024',1.4)
  pen(`M${a-9} 47Q${a+29} 49 ${a+69} 28M${a+89} -1Q${a+112} -8 ${a+120} -25`,null,'#886551',1.15)
  pen(`M7 ${h+39}Q-4 ${h+17} 32 ${h+4}L26 ${h+31}Q18 ${h+43} 7 ${h+39}Z`,
    gradient(2,h+13,28,h+40,'#734525','#e4b884','#ffe9c9'),ink,2.1)
  for(let i=0;i<4;i++) pen(`M4 ${h-7*i+12}q6 -20 43 -20M12 ${h+17+i*4}l11 8`,null,'#5a3726ac',1)
  g.restore()
}
async function shield(x,y,mark,width) {
  const logo=await loadImage(source(mark+'.png'))
  at(x,y,width/80,0,()=>{
    shade(true)
    const outline='M-39-34Q-16-29 0-36Q13-30 39-34L35 6Q32 30 0 46Q-32 30-35 6Z'
    pen(outline,gradient(-30,-30,25,29,'#fff6bd','#936329','#c59245','#75441b'),'#302317',2.4)
    shade(false)
    g.scale(.90,.9)
    pen(outline,gradient(-39,2,39,2,'#ba9a6b','#fffbde','#fff6d0','#dfc898'),'#513724',1.35)
    const w=mark==='tee'?42:65,h=w*logo.height/logo.width
    g.drawImage(logo,-w/2,-h/2-1,w,h)
    blob(0,32,2.2,2.2,'#734a20')
  })
}

// Slight plate registration errors, irregular edges and translucent pigments.
// Run at build time to keep the book's turn renderer down to a single texture.
function print() {
  const source=g.getImageData(0,0,size,size).data
  const out=Buffer.alloc(source.length)
  for(let y=0,i=0;y<size;y++) for(let x=0;x<size;x++,i+=4) {
    const dx=wash(x,y,12)*2.7+wash(x,y,5)*1.95+wash(x,y,43)*3
    const dy=wash(y+80,x,11)*2.4+wash(y,x,5)*1.8+wash(y,x,36)*2
    const shift = Math.min(1,Math.min(x,y,size-x,size-y)/80)
    const j=(Math.round(clamp(y+dy*shift,size-1))*size+Math.round(clamp(x+dx*shift,size-1)))*4
    const grain=wash(x,y,5)*14+wash(x,y,21)*12+wash(x,y,76)*20+rand()*14-7
    const light=(source[j]+2*source[j+1]+source[j+2])/4
    const shadow=wash(x+121,y+444,158)*12+wash(x,y,42)*5
    const edge=Math.min(1,Math.min(x,y,size-x,size-y)/179)
    for(let c=0;c<3;c++){
      const luma=mix(light,source[j+c],.79)
      out[i+c]=clamp((luma*.96+10+grain*.75+shadow)*(.82+.18*edge),255)
    }
    out[i+3]=source[j+3]
  }
  return sharp(out,{raw:{width:size,height:size,channels:4}})
}
async function build() {
  ground()
  for(const field of holdings)holding(...field)
  for(const a of [[284,102,.13,205],[823,251,.84,116],[294,490,.04,148],
    [772,583,.27,132],[93,580,-.52,95],[461,669,-.52,89],[484,506,-.44,88],[104,690,1.37,117]])ridge(...a)
  water()
  roads()
  forest(pathMask())
  farms()
  const towns=require('./itinerary/towns.cjs')
  for(const [id,x,y,w] of [['school',249,297,155],['hall',726,437,178],['castle',351,801,263]]) {
    const h=w*220/320
    const sprite=await loadImage(await sharp(Buffer.from(towns[id])).png().toBuffer())
    g.save()
    g.shadowColor='#37271960'
    g.shadowBlur=5
    g.shadowOffsetY=2
    g.drawImage(sprite,x-w/2,y-h,w,h)
    g.restore()
  }
  mist()
  border()
  // The raised slips sit above the landscape, matched to the coordinates
  // used by .itinerary li on both the live and pre-pressed leaves.
  ribbon(104,87,503,83)
  ribbon(482,200,423,86)
  ribbon(163,818,472,122)
  await shield(94,121,'tec',80)
  await shield(474,237,'tee',75)
  await shield(148,857,'upside',93)
  const via=await loadImage(source('datalitica.png'))
  g.drawImage(via,193,895,30,30)
  await print().resize(1552).webp({quality:81,alphaQuality:62,effort:6,smartSubsample:true})
    .toFile(path.join(art,'itinerary.webp'))
  await sharp(path.join(art,'itinerary.webp')).resize(1032).webp({quality:78,alphaQuality:58,effort:6,smartSubsample:true})
    .toFile(path.join(art,'phone/itinerary.webp'))
}
build().catch(error=>{console.error(error);process.exitCode=1})

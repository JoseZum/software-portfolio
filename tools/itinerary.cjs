// Rebuild with Node, Sharp and @napi-rs/canvas. No map tiles or runtime map library.
// This is a 1,000-unit survey. Paths, fields, woods and towns are separate ink passes.
// Only the two finished WebPs are used by the reader. Live lettering is in pages.js.
const { createCanvas, Path2D, loadImage } = require('@napi-rs/canvas')
const sharp = require('sharp')
const path = require('node:path')
const art = path.resolve(__dirname, '../art')
const source = name => path.join(__dirname, 'itinerary', name)
const scale = 3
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
    // The same cropped headland is shared across strips, like a furlong
    // bounded by two footpaths. The distant end can narrow to a wedge.
    const a=between(-31,37), left=between(-.4,.36), right=between(-.54,.36)
    const side=(u,v)=>u+(u?right:left)*v+(u?9:-7)*Math.sin(v*.04)
    const edge=(u,v)=>v+Math.sin(Math.PI*u/w)*a*(.55+.4*v/h)
    const t=h/rows
    for(let i=0;i<rows;i++) {
      const y0=t*i,y1=y0+t-1.5
      const x0=side(0,y0),x1=side(w,y0)
      const stroke=(v)=>`M${side(0,v)} ${edge(side(0,v),v)}Q${w/2} ${v+2*(edge(w/2,v)-v)} ${side(w,v)} ${edge(side(w,v),v)}`
      pen(stroke(y0)+`L${side(w,y1)} ${edge(side(w,y1),y1)}Q${w/2} ${y1+2*(edge(w/2,y1)-y1)} ${side(0,y1)} ${edge(side(0,y1),y1)}Z`,
        choice(['#d9a966a8','#ebd792da','#b0b176ac','#faf6be9b','#d6b678bc','#c2c191be']),'#79523688',.95)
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
  [107,300,.29,96,68,4],[161,397,-.25,118,74,5],[262,449,.58,82,61,4],
  [282,339,-.28,111,73,5],[376,196,-.32,110,100,5],[455,264,-.34,125,68,4],
  [518,108,-.54,127,78,4],[635,90,.08,100,81,6],[793,341,-.46,78,90,6],
  [695,469,-.18,140,55,4],[411,488,-.72,74,65,4],[88,505,.34,79,50,4],
  [142,666,.65,69,87,4],[105,853,-.95,84,69,5],[196,781,.28,60,107,5],
  [418,878,-.44,111,67,4],[489,803,-.15,95,61,4],[641,792,-.82,128,94,4],
  [696,689,-.27,110,67,4],[788,714,.26,101,91,6],[718,843,-.78,97,50,4],
]
const settlements = [['school',249,305,225],['hall',726,437,220],['castle',351,801,295]]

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
  'M143 248Q169 252 181 260M340 226Q364 233 379 213',
  'M616 365Q641 365 653 368M831 366Q838 389 834 403',
  'M475 691L517 684M465 770Q478 781 502 789',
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
// The surveyor follows the lower terraces, skirts the court and crosses
// the old ford. Enter the city by the south gate, clear of its outer wall.
const pilgrimage='M249 288Q248 308 270 314C307 335 349 304 365 306C398 306 409 274 451 299C470 311 468 332 502 340L543 351C586 359 575 398 624 415Q665 436 726 427C712 447 678 440 651 461L624 483C597 506 556 494 563 551C572 602 510 594 509 645Q507 662 518 687C532 725 486 742 464 773S374 830 351 791'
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
  const shade=wash(x,y,67)+rand()*.5
  const bright=shade>.47
  const dark=shade<.07
  const crown=pine?(dark?'#496053':'#72826a'):bright?'#b9b471':dark?'#77835d':'#919963'
  at(x,y,k,between(-.16,.16),()=>{
    blob(2.8,1,8,2.45,'#473819a4')
    rule(0,0,0,-8,'#4d321d',2)
    const hue=gradient(-6,-21,6,-6,bright?'#d3d392':'#b6c384',crown,crown,dark?'#354933':'#566037')
    if(pine){
      pen('M0-29L5-20 3-21 7-14 4-16 8-10 5-11 9-6 1-6-1-5-9-6-5-10-7-10-4-16-6-16-2-22-4-21Z',hue,'#4c3d2a',1.3)
      pen('M2-6L0-19M2-11L6-8M-2-12L-5-9M3-15L5-13',null,'#38452e',1.1)
    }else{
      g.scale(between(.83,1.23),between(.66,1.15))
      pen('M-3-4Q-9-4-9-10Q-12-14-8-17Q-9-22-5-22Q-4-26 0-24Q4-26 5-22Q10-22 9-18Q13-16 10-11Q11-6 6-6Q2-2-3-4Z',hue,'#3f3524',1.54)
      pen('M-7-15L-5-19-2-20M-4-14L-1-17 1-16M-2-22L1-23',null,'#e6deb886',1)
      pen('M1-7Q5-9 4-12M5-8Q9-13 6-15M-6-10Q-2-8 0-13M5-19L6-17',null,'#3c452ba0',1.25)
    }
  })
}
// Ink a different silhouette for each wood. The orchard at the ford, the
// high fir belt and the coppiced bank do not share a planting pattern.
const woods=[
  ['M-20 32Q195-17 274 32T462 76Q469 140 393 151Q327 107 267 119T103 159L65 222-12 234Z',.81,.23],
  ['M19 287Q109 229 77 341T137 426Q211 423 206 490T128 535Q67 490 17 516Z',.57,.09],
  ['M294 401Q327 401 363 369C421 320 389 399 437 427Q411 469 376 452T288 503L245 468Z',.69,.05],
  ['M406 96Q517 6 599 21Q601 85 548 107L512 185Q474 220 469 155Z',.59,.70],
  ['M535 227Q544 203 614 177T669 230Q622 252 636 321Q599 347 586 304T535 227Z',.42,.15],
  ['M729-17C867 34 849 120 943 148L1003 286 925 319Q848 318 855 224Q842 159 790 167T729-17Z',.8,.85],
  ['M981 372Q909 376 850 433T865 503Q899 488 939 457L1013 467Z',.61,.17],
  ['M584 601Q573 563 640 553T771 594Q813 634 728 643C661 652 598 697 631 715L564 733Q541 659 584 601Z',.76,.27],
  ['M104 641Q158 629 205 656T283 635Q291 611 260 606T167 571L102 610Z',.5,.05],
  ['M190 900C226 841 313 906 400 897L452 995 125 964 51 866Q67 785 128 788Z',.62,.58],
  ['M461 960Q568 882 548 831T570 756Q612 727 626 833T720 940L617 997Z',.44,.09],
  ['M882 543Q1006 529 1000 657L981 920 870 984Q760 958 778 888T880 817C929 740 814 673 882 543Z',.8,.76],
]
function forest(mask) {
  const trees=[]
  const clearings=[[348,419,29,20],[595,273,28,40],[655,608,30,24],[885,206,48,42],
    [162,502,45,26],[725,870,126,90],[495,414,93,46],[475,145,42,42]]
  const layer=createCanvas(1000,1000).getContext('2d')
  for(const [d,density,fir] of woods) {
    layer.fillStyle=`rgb(${Math.round(density*255)},${Math.round(fir*255)},0)`
    layer.fill(new Path2D(d))
  }
  const cover=layer.getImageData(0,0,1000,1000).data
  for(let i=0;i<27500;i++){
    const x=Math.floor(rand()*1000),y=Math.floor(rand()*1000)
    const p=(y*1000+x)*4
    if(mask[p+3] || mask[p+3-6*4000])continue
    if(settlements.some(([,u,v,w])=>((x-u)/(.46*w))**2+((y-v+.31*w)/(.31*w))**2<1))continue
    const u=Math.round(x+wash(x,y,51)*54+wash(x,y,15)*23)
    const v=Math.round(y+wash(y,x,55)*61+wash(y,x,18)*16)
    if(u<0||u>999||v<0||v>999)continue
    const k=(v*1000+u)*4
    const thicket=cover[k]/255
    const light=wash(x,y,48)*1.17+wash(y,x,22)*.61
    // Open glades below bare summits and leave the water meadows in grass.
    if(clearings.some(([a,b,w,h])=>((x-a)/w)**2+((y-b)/h)**2<1+.52*light))continue
    if(rand()>(thicket?thicket+light:.008+Math.max(0,light-.28)*.4))continue
    const fir=rand()<cover[k+1]/255
    const s=thicket?between(.33,.69)+wash(x,y,109)*.21:between(.18,.42)
    if(thicket+light>.69)blob(x,y-6,9,8,fir?'#465c41a1':'#69673c9a')
    trees.push([x,y,s,fir])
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
  // A double rut with a pale shoulder. Carry the rust ink down the slope in
  // washes of different widths. The deck is painted over it at the crossing.
  for(const [size,tone] of [[11,'#77533352'],[8.4,'#9c572f'],[6.6,'#ead29a'],[4.1,'#bb603d'],[1.6,'#993a26']])
    pen(pilgrimage,null,tone,size)
  bridge(564,546,-.16,.74)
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
  for(const [x,y,a] of [[130,371,.6],[220,473,-.27],[657,127,-.5],[840,410,.26],
    [763,708,-.41],[684,823,.2],[399,204,-.37],[493,328,.38],
    [805,766,-.23],[162,779,-.59]]){
    at(x,y,1,a,()=>{
      const count=3+Math.floor(rand()*5)
      for(let j=0;j<count;j++) {
        const u=(j-count/2)*13, v=(j%2?-1:1)*between(9,19)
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
// Hills engraved in fans, with a light brow and a broken lip on the far side.
function hill(x,y,w,h,angle) {
  at(x,y,1,angle,()=>{
    const brow=t=>h*(-Math.sin(t*Math.PI)*.79+.055*Math.sin(t*14)+.034*Math.sin(t*31))
    for(let u=0;u<w;u+=between(2.5,5)){
      const t=u/w,v=brow(t),length=Math.sin(t*Math.PI)*h*between(.83,1.43)
      const dx=(t-.42)*length
      rule(u-1,v-2,u+dx*.3,v-length*.38,'#fff9ca87',between(1,3))
      const d=`M${u} ${v}q${dx*.28+2} ${length*.61} ${dx+9} ${length}`
      pen(d,null,gradient(u,v,u+dx,v+length,'#69401a82','#7b572942','#935e2100'),between(1.5,3.5))
      if(rand()<.72)rule(u,v,u+4,brow((u+4)/w),'#765931a0',1.2)
      if(rand()<.31)rule(u+2,v+1,u+6+dx*.3,v+length*.53,'#5342258a',.96)
    }
  })
}

// Small folded pennons, painted flush to the paper. The flowing spine is
// unruled so the name & year can be typeset in either language.
async function pennon(cx,top,w,mark) {
  const left=cx-w/2
  at(left,top,1,0,()=>{
    const a=w-13
    pen(`M${a-27} 17q48 -18 44 -33q17 -2 26 3l-11 14 9 6q-18 2 -27 29l-32 14Z`,
      gradient(a-9,21,a+31,4,'#67452e','#c69561','#f1d498'),'#473221',1.65)
    pen(`M${a+18} -16q12 6 -7 32l-11 5Z`,'#674024',ink,1.45)
    pen('M13 36Q6 66 -10 81L6 78 9 87Q24 77 31 52Z','#dcb481',ink,1.6)
    pen(`M23 3Q77 -1 ${w*.68} 2Q${w} 5 ${w+5} -15Q${w+11} 20 ${w-4} 56C${w-22} 72 ${w*.67} 65 ${w*.45} 65Q44 63 15 72Z`,
      gradient(-5,3,4,80,'#d1aa72','#fff6d6','#fcf0cc','#f7e9bd','#d7b07a'),'#50341d',1.8)
    pen(`M44 6Q${w*.46} 3 ${w*.74} 6T${w} -3`,null,'#fffdeb',2.3)
    pen(`M${w-9} 15q-1 22 -9 38m15 -44q-1 28 -11 46M30 19l-4 47`,null,'#91704e7b',1.25)
    pen(`M48 64Q${w*.5} 60 ${w*.7} 63T${w-5} 56`,null,'#81532d92',1)
  })
  await shield(left+23,top+32,mark,55)
}
async function shield(x,y,mark,width) {
  const logo=await loadImage(source(mark==='upside'?'upside-flame.svg':mark+'.png'))
  at(x,y,width/80,0,()=>{
    const outline='M-39-34Q-16-29 0-36Q13-30 39-34L35 6Q32 30 0 46Q-32 30-35 6Z'
    pen(outline,gradient(-30,-30,25,29,'#fff6bd','#936329','#c59245','#75441b'),'#302317',2.4)
    g.scale(.90,.9)
    pen(outline,gradient(-39,2,39,2,'#ba9a6b','#fffbde','#fff6d0','#dfc898'),'#513724',1.35)
    const w=mark==='tee'?42:mark==='upside'?34:65,h=w*logo.height/logo.width
    g.drawImage(logo,-w/2,-h/2-1,w,h)
    blob(0,32,2.2,2.2,'#734a20')
  })
}

// Temper the tile reds and the slate against the meadow already laid down.
// Feather just the roads and garden plots at the fringe. Shadows belong to
// the masonry in the town plan, never to the rectangular plate as a whole.
async function settlement(svg,cx,gate,w) {
  const h=w*220/320, x=cx-w/2, y=gate-h
  const raw=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({resolveWithObject:true})
  const {width,height}=raw.info
  const tile=raw.data, earth=[25,22,16]
  for(let v=0,i=0;v<height;v++) for(let u=0;u<width;u++,i+=4) {
    if(!tile[i+3])continue
    const px=x+u*w/width, py=y+v*h/height
    const light=(tile[i]+tile[i+1]*2+tile[i+2])*.25
    const rim=curve(clamp(Math.min(u,v*1.9,width-u,height-v)/58))
    const dry=wash(px,py,19)*15+wash(px+92,py,5)*9
    for(let c=0;c<3;c++){
      const pigment=mix(light,tile[i+c],.85)
      tile[i+c]=clamp(pigment*.875+earth[c]+dry,255)
    }
    tile[i+3]*=(.94+.045*wash(px,py,35))*(.34+.66*rim)
  }
  const png=await sharp(tile,{raw:{width,height,channels:4}}).png().toBuffer()
  g.drawImage(await loadImage(png),x,y,w,h)
}

// Share trees and small hedges between the estates and the adjacent fields.
// Break the edge of the enclosing wall without hiding the entries or spires.
function gardens() {
  for(const [x,y,count,angle] of [[161,262,6,.4],[302,188,5,.55],[269,290,4,-.28],
    [644,375,5,.37],[780,415,6,-.57],[698,416,3,.11],[804,345,4,-.39],
    [239,732,4,.96],[372,777,6,-.45],[428,738,6,-.55],[289,639,5,-.14],[453,700,3,.3]]){
    for(let j=0;j<count;j++){
      const d=j*between(5.4,8.2)
      tree(x+d*Math.cos(angle),y+d*Math.sin(angle)+between(-5,5),between(.29,.51),false)
    }
  }
}

// Slight plate registration errors, irregular edges and translucent pigments.
// Run at build time to keep the book's turn renderer down to a single texture.
function print() {
  const source=g.getImageData(0,0,size,size).data
  const out=Buffer.alloc(source.length)
  for(let y=0,i=0;y<size;y++) for(let x=0;x<size;x++,i+=4) {
    // A little drift in the broader strokes, less than one roof tile.
    const dx=wash(x,y,19)*1.4+wash(x,y,7)*.66+wash(x,y,63)*2
    const dy=wash(y+80,x,16)*1.3+wash(y,x,7)*.67+wash(y,x,57)*1.8
    const j=(Math.round(clamp(y+dy,size-1))*size+Math.round(clamp(x+dx,size-1)))*4
    const grain=wash(x,y,6)*15+wash(x,y,31)*12+wash(x,y,113)*21+rand()*12-6
    const light=(source[j]+2*source[j+1]+source[j+2])/4
    const shadow=wash(x+183,y+666,237)*12+wash(x,y,63)*5
    // Lift the brush at an uneven outer contour. Real transparency lets
    // the leaf's own stains and grain show through as the wash runs out.
    const u=x/scale,v=y/scale
    const a=(u-505)/489, b=(v-506)/484
    const rim=1-Math.pow(Math.abs(a)**3.1+Math.abs(b)**3.1,1/3.1)
    const fray=wash(u,v,140)*.21+wash(v,u,61)*.145+wash(u,v,26)*.075+wash(u,v,7)*.046
    const taper=curve(clamp(Math.min(u,v,1000-u,1000-v)/76))
    const recess=.13*Math.exp(-(((u-490)/94)**2+((v-14)/87)**2))
      +.14*Math.exp(-(((u-29)/93)**2+((v-651)/126)**2))
      +.19*Math.exp(-(((u-649)/109)**2+((v-961)/99)**2))
      +.19*Math.exp(-(((u-953)/112)**2+((v-298)/159)**2))
    const opacity=taper*curve(clamp((rim+.063+fray-recess)/.216))
    for(let c=0;c<3;c++){
      const luma=mix(light,source[j+c],.72)
      out[i+c]=clamp(luma*.94+14+grain*.74+shadow,255)
    }
    out[i+3]=Math.round(source[j+3]*opacity)
  }
  return sharp(out,{raw:{width:size,height:size,channels:4}})
}
async function build() {
  ground()
  for(const field of holdings)holding(...field)
  for(const a of [[334,95,130,39,-.24],[428,179,119,57,-.41],[713,174,121,37,.24],
    [378,401,107,42,.22],[418,426,139,64,.05],[304,475,107,39,-.18],
    [521,710,105,42,-.48],[628,630,129,49,.18],[763,864,153,59,-.34],
    [637,898,178,52,.23],[125,533,96,32,-.21]])hill(...a)
  for(const a of [[430,170,-.34,80],[815,229,.93,96],[321,487,.04,117],
    [772,592,.27,99],[93,569,-.52,68],[458,449,-.32,78],[104,699,1.37,103]])ridge(...a)
  water()
  roads()
  forest(pathMask())
  farms()
  const towns=require('./itinerary/towns.cjs')
  for(const [id,x,y,w] of settlements) await settlement(towns[id],x,y,w)
  gardens()
  // Centre, top and width on the 1,000-unit sheet, matched by .itinerary li.
  await pennon(249,77,176,'tec')
  await pennon(691,203,326,'tee')
  await pennon(351,815,290,'upside')
  // Never resize from an already compressed print. Keep the ink lines crisp
  // enough to see the lancets and the clock when magnified.
  const master=print()
  const { phoneCuts }=await import('../assets.js')
  const [phoneWidth,quality,alphaQuality]=phoneCuts.itinerary
  await master.clone().resize(2560).webp({quality:88,alphaQuality:72,effort:6,smartSubsample:true})
    .toFile(path.join(art,'itinerary.webp'))
  await master.clone().resize(phoneWidth).webp({quality,alphaQuality,effort:6,smartSubsample:true})
    .toFile(path.join(art,'phone/itinerary.webp'))
}
build().catch(error=>{console.error(error);process.exitCode=1})

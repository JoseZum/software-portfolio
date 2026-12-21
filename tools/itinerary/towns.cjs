// Three town plans for the itinerary. Survey coordinates run 0..320 east and
// 0..220 south. Heights lean a little north, as in an oblique bird's-eye print.
// Keep the same southern exit on every plate so the road meets the gate.
let seed
const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const pick=a=>a[Math.floor(rnd()*a.length)]
const ink='#4b2b1a'
const tiles=[
  ['#cd6742','#903521','#f29960'], ['#ae4220','#762d22','#de7843'],
  ['#b85336','#762f1b','#e08b62'], ['#913523','#6d2d1a','#cc6241'],
  ['#ba6f35','#894525','#e7b075'], ['#a37b58','#68472d','#e3b47c'],
  ['#667789','#35485b','#a0adb0']
]
let yard,lanes,dark,buildings
const line=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]]
const z=(p,h)=>[p[0]-.139*h,p[1]-.62*h]
const string=pts=>pts.map(([x,y])=>x.toFixed(2)+' '+y.toFixed(2)).join(' ')
function draw(pts,fill,stroke,width,closed=true,opacity=1){
  return `<path d="M${string(pts)}${closed?'Z':''}" fill="${fill}" stroke="${stroke}" stroke-width="${width}" opacity="${opacity}"/>`
}
const poly=(pts,fill,width=.62,stroke=ink)=>draw(pts,fill,stroke,width)
const trace=(pts,pen=ink,size=.5,alpha=1)=>draw(pts,'none',pen,size,false,alpha)
const tint=(pts,c,alpha=1)=>draw(pts,c,'none',0,true,alpha)
const dots=(centre,r,n=12,a=0,b=.89)=>Array.from({length:n},(_,i)=>[centre[0]+r*Math.cos(a+i*2*Math.PI/n),centre[1]+b*r*Math.sin(a+i*2*Math.PI/n)])
const loop=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
function emit(y,body){buildings.push([y,body])}
function shadow(pts,h){
  const offset=[h*.40,h*.24]
  dark+=tint(pts.concat(pts.slice().reverse().map(p=>add(p,offset))),'#3a2517',.33)
}
function masonry(a,b,h,n=1,arcade=false){
  const l=Math.hypot(a[0]-b[0],a[1]-b[1]),light=a[0]<b[0]
  const fill=light?pick(['#fff9db','#fff2ce','#ffe5b8']):pick(['#caa272','#ae8451','#dbae79'])
  let s=poly([a,b,z(b,h),z(a,h)],fill,.57)
  s+=tint([z(a,h),z(b,h),z(b,h*.82),z(a,h*.82)],'#63442f',.45)
  const count=Math.max(1,Math.floor(l/(arcade?5.8:5)))
  for(let j=0;j<n;j++) {
    for(let i=0;i<count;i++){
      const base=line(a,b,(i+.5)/count)
      if(arcade && j===0){
        const left=line(a,b,(i+.17)/count), right=line(a,b,(i+.83)/count)
        s+=poly([left,z(left,h*.53/n),z(base,h*.8/n),z(right,h*.53/n),right],'#513220',.48)
        s+=trace([z(left,h*.51/n),z(base,h*.69/n),z(right,h*.51/n)],'#aa7649',.58)
      } else s+=trace([z(base,(j+.28)*h/n),z(base,(j+.53)*h/n)],'#493026',Math.min(h/n*.22,1.47))
    }
    if(j>0) s+=trace([z(a,h*j/n),z(b,h*j/n)],'#734722',.52)
  }
  return s
}
function house(x,y,length,depth,angle,h=5,k=5,pigment=0,levels=1,arc=false) {
  const c=Math.cos(angle),s=Math.sin(angle)
  const spot=(u,v)=>[x+c*u-s*v,y+s*u+c*v]
  const rect=(a,b)=>[spot(-a,-b),spot(a,-b),spot(a,b),spot(-a,b)]
  const corners=rect(length/2,depth/2),eaves=rect(length/2+.65,depth/2+.65).map(q=>z(q,h))
  const [a,b,d,e]=eaves
  const r=length/2-Math.min(length*.26,depth*.37)
  const left=z(spot(-r,0),h+k), right=z(spot(r,0),h+k)
  const [tile,shade,light]=tiles[pigment]
  const sunny=c<-.3||s<-.4
  let output=''
  for(let i=0;i<4;i++) {
    const from=corners[i],to=corners[(i+1)%4]
    if((to[0]-from[0])*.62-(to[1]-from[1])*.139<0){
      shadow([from,to],h+k)
      output+=masonry(to,from,h,levels,arc)
    }
  }
  output+=poly([a,b,right,left],sunny?shade:tile,.59)+poly([e,d,right,left],sunny?tile:shade,.59)
    +poly([a,left,e],light,.55)+poly([b,right,d],shade,.55)
  if(length>10){
    output+=trace([a,b],light,.58)
    for(let i=1;i<Math.ceil(length/2.6);i++) {
      const t=i/Math.ceil(length/2.6),l=line(left,right,t)
      output+=trace([line(e,d,t*.88+.06),l],ink,.32,.54)
      output+=trace([line(a,b,t*.87+.05),line(l,line(a,b,t),.2)],light,.42,.76)
    }
  }
  output+=trace([left,right],ink,.89)+trace([z(left,.36),z(right,.36)],light,.47)
  if(length>15&&depth>8) {
    const chimney=line(left,right,.73)
    output+=trace([chimney,z(chimney,5)],ink,2.5)+trace([chimney,z(chimney,4)],'#fad5a5',1.22)
  }
  emit(y+depth*.12,output)
}
function tower(x,y,r,h,roofHeight,material=2) {
  const foot=dots([x,y],r),top=foot.map(a=>z(a,h))
  const [tile,shade,light]=tiles[material]
  let art=''
  for(let i=0;i<7;i++){
    const a=foot[i],b=foot[i+1],u=top[i],v=top[i+1]
    if(i<4) shadow([a,b],h+roofHeight*.6)
    art+=poly([a,b,v,u],i<2?'#ba8859':i===2?'#efd1a1':'#ffefd1',.43)
    if(i%2===1||r>7)art+=trace([z(line(a,b,.5),h*.35),z(line(a,b,.5),h*.71)],ink,Math.min(1.53,r*.22))
  }
  art+=trace(top.slice(0,7).map(p=>z(p,-1.3)),ink,.72)
  const rim=dots(z([x,y],h),r*1.13), point=z([x,y],h+roofHeight)
  art+=poly(rim,tile,.74)
  for(let i=0;i<7;i++){
    art+=poly([rim[i],point,rim[i+1]],i<3?shade:i<5?tile:light,.38)
  }
  art+=trace([point,z(point,5)],ink,1.03)+poly(dots(z(point,4.8),1.23,6),'#ffcd68',.54)
  emit(y+r*.45,art)
}
function wall(pts,height=7){
  for(let i=1;i<pts.length;i++){
    const a=pts[i-1],b=pts[i],l=Math.hypot(b[0]-a[0],b[1]-a[1])
    const u=z(a,height),v=z(b,height)
    shadow([a,b],height)
    let s=poly([a,b,v,u],b[0]>a[0]?'#d6b17b':'#f8dfb5',.71)
    s+=trace([u,v],ink,3.74)+trace([u,v],'#ffedba',2.54)
    const count=Math.ceil(l/4)
    for(let k=0;k<count;k++){
      const p=line(u,v,(k+.5)/count)
      s+=trace([p,z(p,2.8)],ink,2.09)+trace([p,z(p,2.5)],'#f3d2a4',1.3)
      if(k%2)s+=trace([z(p,-2),z(p,-height*.8)],ink,.61)
    }
    emit((a[1]+b[1])/2,s)
  }
}

function plot(pts,colour,rows=0){
  yard+=draw(pts,colour,'#774d2c',.67,true,.72)
  for(let j=1;j<rows;j++){
    const a=line(pts[0],pts[1],j/rows),b=line(pts[3],pts[2],j/rows)
    yard+=trace([a,b],j%2?'#786f3b':'#f9de97',.85,.69)
    if(j%3===0)yard+=loop(6,k=>tint(dots(line(a,b,(k+.4)/6),.95,5),'#4f542f',.85))
  }
}
function tree(x,y,r=3){
  const oval=dots([x,y],r,9).map(([a,b])=>[a+r*(rnd()-.5)*.32,b+r*(rnd()-.5)*.38])
  const leaf=pick(['#778045','#819252','#617440','#697742','#8a9252'])
  dark+=tint(dots([x+1.9,y+2.4],r*1.18,8),'#342e16',.36)
  emit(y,poly(oval,leaf,.6,'#433e20')+tint(oval.slice(0,4),'#344327',.78)+trace(oval.slice(5,8),'#d1b85b',.75))
}
function copse(x,y,num,w,h) {
  for(let i=0;i<num;i++)tree(x+rnd()*w,y+rnd()*h,1.6+rnd()*2.7)
}
function road(pts,w=5.2){
  function taper(from,to){
    if((from[1]>205 && Math.abs(from[0]-160)<3) || (from[0]>45 && from[0]<254 && from[1]>42 && from[1]<183)) return
    const len=Math.hypot(to[1]-from[1],to[0]-from[0])
    const end=line(from,to,Math.min(14/len,.7))
    const v=[(to[1]-from[1])/len,(from[0]-to[0])/len]
    const edge=k=>add(end,v.map(u=>u*w*k))
    lanes+=draw([edge(-.45),from,edge(.45)],'#f2d9a4','#917041',.55,true,.72)
    from[0]=end[0];from[1]=end[1]
  }
  taper(pts[0],pts[1]);taper(pts.at(-1),pts.at(-2))
  yard+=trace(pts,'#775633',w+1.8,.73)
  lanes+=trace(pts,'#f6dda4',w,.92)+trace(pts,'#fff1bf',w*.4,.79)
}
function row(a,b,count,size=1,space=0,colour){
  const l=Math.hypot(b[0]-a[0],b[1]-a[1]),angle=Math.atan2(b[1]-a[1],b[0]-a[0])
  for(let i=0;i<count;i++){
    const [x,y]=line(a,b,(i+.49+(rnd()-.5)*.15)/count)
    const u=(rnd()-.5)*1.55
    const rot=angle+(rnd()-.5)*.18
    const w=(.68+.26*rnd())*l/count
    const d=(8+4*rnd())*size
    const t=colour??pick([0,0,1,1,2,3,4,4,5])
    const deep=space+rnd()*2
    const px=x+u-Math.sin(rot)*deep, py=y+Math.cos(rot)*deep
    if(rnd()<.4)house(px,py,d,w,rot+Math.PI/2,4.8*size,5.7*size,t)
    else house(px,py,w,d,rot,5.7*size,5*size,t)
  }
}
function precinct(pts){
  yard+=poly(pts,'#d6be8d',1,'#816848')
  yard+=trace(pts.concat([pts[0]]),'#f3d893',.84)
}

// Tracery is drawn on the front plane. Tall lancets catch light on the sill.
function lancet(x,y,r,h) {
  const arch=[[x-r,y],[x-r,y-h*.65],[x-r*.7,y-h*.85],[x,y-h],[x+r*.7,y-h*.85],[x+r,y-h*.65],[x+r,y]]
  return poly(arch,'#302a27',.8)+trace([[x,y-1],[x,y-h*.74]],'#e8c792',.8)
    +trace([[x-r-1,y],[x+r+1,y]],'#ffecc2',1.1)
}

// Project the two west fronts in the same direction as the sloping roofs.
function elevation(shear,art){
  return `<g transform="matrix(${shear})">${art}</g>`
}
function ashlar(x,y,w,h){
  let stones=''
  for(let j=1;j<h/3;j++) {
    const u=y+j*3
    stones+=trace([[x,u],[x+w,u]],'#7c5239',.52,.52)
    for(let i=0;i<w/7;i++) {
      const a=x+i*7+(j%2?4:1)
      if(a>x+w-1)continue
      stones+=trace([[a,u],[a,u-3]],ink,.47,.44)
      if(rnd()<.22)stones+=trace([[a,u-2],[a+Math.min(5,x+w-a),u-2]],'#a06335',1.57,.27)
    }
  }
  return stones
}
function school(){
  plot([[25,110],[47,68],[78,83],[61,128]],'#abb26c',11)
  plot([[182,41],[260,25],[286,65],[222,69]],'#b8a760',19)
  plot([[240,164],[271,108],[294,137],[266,177]],'#c9ad62',8)
  plot([[47,158],[88,169],[81,196],[32,181]],'#bab064',13)
  road([[14,139],[66,144],[90,159],[127,177],[159,175],[228,152],[258,118],[292,107]],4)
  road([[160,220],[159,207],[168,190],[171,157],[153,116],[118,44],[85,38]],7)
  road([[128,173],[100,197],[79,204]],3)
  road([[214,67],[230,54],[273,46]],3.6)
  road([[114,163],[114,167],[139,174],[161,191]],6)
  road([[164,192],[197,184],[238,188],[266,182]],3)
  copse(53,40,12,28,16)
  copse(230,60,19,30,17)
  copse(255,91,17,25,24)
  copse(195,174,9,18,18)
  copse(46,126,18,27,13)
  row([42,155],[69,161],2,1.3,0,5)
  row([41,67],[54,44],2,1.15,0,4)
  row([241,87],[275,76],2,1.1,0,5)
  row([211,174],[248,151],2,1.19,0,4)
  row([107,182],[150,196],2,.95,0,6)
  row([265,108],[287,102],1,1.02)
  // The scholars' lawn and the arcaded cloister wing beside the chapel.
  precinct([[103,82],[214,51],[253,127],[137,167]])
  lanes+=poly([[117,89],[203,68],[228,123],[145,146]],'#829852',1)
  road([[125,92],[220,117]],3)
  road([[195,76],[148,138]],3)
  lanes+=poly(dots([170,106],8,9),'#4b7e82',2.1,'#efdbac')
  house(161,69,117,19,-.264,18,14,6,2,true)
  house(232,94,91,20,1.09,19,15,6,2)
  house(188,148,121,17,-.323,21,12,6,1,true)
  tower(216,67,10,32,38,6)
  tower(248,133,8,22,26,6)
  tower(175,157,9,25,28,6)
  // Capped buttresses break the rhythm of the long gallery.
  for(const [x,y] of [[192,155],[211,149],[230,142]]){
    emit(y+7,poly([[x-3,y],[x-5,y-20],[x,y-18],[x+1,y]],'#f6dda6',.8)
      +poly([[x-6,y-20],[x-5,y-31],[x+1,y-19]],'#435061',.9)
      +trace([[x-2,y],[x-3,y-18]],'#ac7e48',1.2))
  }
  // Steep lead roofs over a cruciform nave, flanked by the two west spires.
  house(100,103,104,32,1.27,27,19,6,2,true)
  house(96,93,85,25,-.31,26,22,6,1,true)
  tower(111,89,10,55,60,6)
  tower(86,65,7,23,22,6)
  const blue='#273b50',stone='#ffe9bc'
  const west='1 -.21 .15 1 -22 28'
  const facade=poly([[83,156],[82,117],[111,87],[134,117],[138,156]],stone,1.5)
    +trace([[83,119],[111,87],[135,118]],blue,4.3)
    +trace([[85,119],[111,92],[132,119]],'#c9a273',1.7)
    +ashlar(88,115,44,40)
    +trace([[100,155],[100,137],[103,130],[111,125],[119,130],[122,137],[122,155]],ink,1.2)
    +tint([[100,155],[100,137],[103,130],[111,125],[119,130],[122,137],[122,155]],'#c48d52',.76)
    +lancet(111,155,8,25)+lancet(111,108,2,9)
    +trace([[101,137],[101,154],[121,154],[121,137]],'#694431',1.4)
    +poly(dots([111,117],9,16,0,1),blue,1.7)
    +loop(8,i=>trace([[111,117],dots([111,117],8,8,0,1)[i]],stone,1))
    +poly(dots([111,117],4,8),blue,1.1,stone)
  shadow([[81,168],[147,151]],55)
  emit(157,elevation(west,facade))
  for(const [x,y] of [[86,155],[136,155]]) {
    const spire=[[x-12,y-50],[x-7,y-61],[x-1,y-104],[x+6,y-61],[x+12,y-50]]
    const apex=[x-1,y-104]
    const side=poly([[x-10,y],[x-17,y-7],[x-17,y-58],[x-10,y-52]],'#b28756',1)
    const face=poly([[x-10,y],[x-10,y-52],[x+10,y-52],[x+10,y]],stone,1)
    const shaft=side+face+ashlar(x-10,y-52,20,52)
      +tint([[x+5,y],[x+5,y-52],[x+10,y-52],[x+10,y]],'#a1754e',.55)
      +trace([[x-10,y-50],[x-10,y]],'#f8efce',1.8)
      +lancet(x,y-6,3,18)+lancet(x-4,y-33,2.6,13)+lancet(x+4,y-33,2.6,13)
      +trace([[x-11,y-29],[x+11,y-29]],ink,1.5)
      +trace([[x-11,y-27],[x+11,y-27]],'#b5884f',1.4)
      +poly(spire,blue,1.3)+tint([spire[0],spire[1],apex,[x,y-50]],'#7292a3')
      +loop(5,i=>trace([[x-7+i*3.5,y-51],apex],i%2?ink:'#d2cfad',.78))
      +trace([[x-9,y-51],[x-6,y-58],[x,y-51],[x+5,y-58],[x+9,y-51]],ink,1)
      +trace([[x-7,y-59],apex,[x+5,y-59]],'#ffdc90',1.25)
      +trace([[x-1,y-101],[x-1,y-111]],ink,1.6)+poly(dots([x-1,y-111],2.3,7),'#ffd676')
      +loop(2,i=>{
        const a=x+(i?10:-10)
        return poly([[a-2,y-45],[a,y-67],[a+2,y-45]],stone,1)
          +poly([[a-2,y],[a-1,y-41],[a+1,y-41],[a+3,y]],stone,.8)
          +trace([[a-1,y-26],[a+1,y-26]],ink,1.5)
      })
    emit(158,elevation(west,shaft))
  }
}
function hall(){
  plot([[20,99],[48,53],[84,65],[44,114]],'#c9a75a',12)
  plot([[31,143],[67,152],[55,182],[20,166]],'#c5bd7c',13)
  plot([[247,40],[282,52],[264,90],[230,74]],'#d39757',12)
  plot([[243,154],[285,135],[297,165],[258,187]],'#b5a664',14)
  precinct([[32,125],[57,90],[120,54],[211,53],[261,93],[290,118],[260,155],[192,188],[127,187],[54,153]])
  road([[160,219],[155,185],[155,120],[119,67],[126,42],[93,13]],6)
  road([[7,128],[66,132],[129,153],[194,151],[257,126],[297,114]],6)
  road([[31,24],[77,86],[109,67],[170,45],[251,65],[310,91]],4)
  road([[77,194],[123,159],[233,149],[256,157],[280,186]],4)
  copse(69,41,15,31,21)
  copse(250,75,18,36,16)
  copse(23,108,9,18,19)
  copse(104,174,15,15,16)
  copse(217,160,13,18,17)
  row([64,70],[98,41],2,1.31)
  row([31,102],[65,78],2,1.23)
  row([21,139],[67,147],3,1.07)
  row([68,153],[108,172],3,1.17)
  row([92,188],[138,195],3,.91)
  row([166,191],[208,183],3,1.12)
  row([179,37],[221,46],2,1.08)
  row([237,56],[282,71],3,1.13)
  row([265,99],[295,97],2,1.29)
  row([251,143],[296,128],3,1.11)
  // Public square. Fan the paving out from the centre of the broad stairs.
  const arc=r=>dots([156,109],r,40,0,.8).slice(2,19)
  lanes+=poly(arc(90),'#f6dfb6',1,'#7f552c')
  for(let r=35;r<=90;r+=9) lanes+=trace(arc(r),'#a67246',1.25)
  for(let i=0;i<17;i++)lanes+=trace([arc(35)[i],arc(90)[i]],'#ae7547',.8)
  for(let i=0;i<10;i++){
    const a=121-i*1.5,b=191+i*1.5,y=123+i*3
    lanes+=trace([[a,y],[b,y]],ink,3.2)+trace([[a,y],[b,y]],'#ffebc0',2.2)
  }
  for(const x of [65,237]){
    row([x,126],[x+23,126],2,1.08,0,4)
    for(let i=0;i<5;i++)tree(x+8+((i-2)*5),138+Math.sin(i)*4,4)
  }
  // The palace of the council: tile-roofed loggia with an open arcade.
  house(155,100,176,36,0,33,22,0,2,true)
  house(73,111,45,36,.04,29,21,0,2,true)
  house(239,111,45,36,-.04,29,21,0,2,true)
  const portico=poly([[117,120],[117,91],[195,91],[195,120]],'#ffefc6',1)
    +ashlar(117,91,78,28)
    +tint([[117,94],[195,94],[195,100],[117,102]],'#935e32',.5)
    +loop(7,i=>lancet(123+11*i,120,4.3,21))
    +loop(8,i=>trace([[115+i*11,106],[120+i*11,106]],ink,1.35))
    +poly([[110,93],[156,66],[202,93]],'#c75231',1.5)
    +poly([[118,91],[156,70],[194,91]],'#f9d69d',1)
    +trace([[111,94],[201,94]],ink,3)+trace([[111,94],[201,94]],'#ffe9b9',1.5)
  // A tall square campanile carries the tribunal clock, crowned by a copper dome.
  const clock=[156,52]
  const towerBody=poly([[136,78],[126,69],[126,26],[136,31]],'#b37e53',1)
    +poly([[136,81],[136,28],[176,28],[176,81]],'#f4cb8d',1.5)
    +ashlar(136,28,40,53)+ashlar(126,34,10,34)
    +tint([[168,28],[175,28],[175,81],[168,81]],'#b07744',.52)
    +trace([[135,69],[177,69]],ink,2)+poly(dots(clock,14.5,24,0,1),'#37312b',2)
    +poly(dots(clock,11.5,24,0,1),'#ffe1a0',.7)
    +poly(dots(clock,7,24,0,1),'#fff2ca',.62)
    +loop(12,i=>trace([dots(clock,9,12,0,1)[i],dots(clock,11.4,12,0,1)[i]],ink,1))
    +trace([[149,48],clock,[160,43]],ink,2.5)
    +poly([[130,33],[135,28],[177,28],[182,33]],'#893f29',1.5)
    +loop(8,i=>poly([[136+i*5,31],[139+i*5,31],[140+i*5,36],[137+i*5,36]],'#ffdf9a',.8))
    +poly([[138,28],[138,19],[144,12],[156,8],[168,12],[174,19],[174,28]],'#5c8068',1.4)
    +loop(5,i=>trace([[156,8],[142+i*7,17],[140+i*8,28]],'#ebbd68',1))
    +trace([[156,9],[156,2]],ink,1.4)+poly(dots([156,3],2.6,7),'#f9c249')
  const crest=poly([[149,77],[163,77],[162,86],[156,90],[150,86]],'#a83d24',1)
    +trace([[150,79],[161,85]],'#fff0c8',2.3)
  emit(126,elevation('1 -.055 .12 1 -14 10',towerBody+portico+crest))
  for(const x of [108,204]) {
    emit(154,poly([[x-4,154],[x-3,130],[x+3,130],[x+4,154]],'#ffedc5',1.3)
      +poly(dots([x,129],5,8),'#e7a94d',1))
  }
}
function castle(){
  const outer=[[26,91],[43,65],[82,34],[125,27],[153,39],[182,26],[224,41],[251,58],[272,85],[293,108],[267,149],[223,162],[205,182],[177,197],[140,197],[109,177],[77,181],[49,169],[32,140],[42,118],[26,91]]
  precinct(outer)
  plot([[27,51],[62,19],[77,32],[38,57]],'#b8a661',13)
  plot([[185,15],[243,14],[265,36],[245,49]],'#ada961',12)
  plot([[258,158],[289,134],[307,160],[278,181]],'#bf995f',13)
  plot([[51,178],[92,188],[89,209],[35,203]],'#aba155',13)
  road([[8,110],[27,100],[87,92],[134,90],[181,103],[214,113],[263,119],[297,103],[316,104]],7)
  road([[159,219],[160,193],[191,150],[217,114],[232,83],[237,46],[257,18],[276,2]],6)
  road([[143,2],[148,35],[137,88],[128,123],[104,157],[78,181],[55,215]],4)
  road([[31,24],[56,58],[74,94],[68,130],[42,149],[14,169]],3.5)
  road([[171,9],[180,42],[192,58],[185,110],[167,177],[154,192]],3.8)
  road([[67,135],[102,139],[187,151],[224,153],[263,158],[311,193]],4.4)
  road([[56,79],[99,68],[165,63],[222,71],[262,93],[296,88],[314,66]],4)
  copse(35,164,8,19,10)
  copse(183,42,6,11,16)
  copse(275,177,10,33,10)
  copse(79,115,6,17,16)
  copse(256,36,8,31,20)
  copse(89,25,9,42,9)
  copse(234,121,12,23,22)
  for(const [x,y,u,v,n] of [
    [44,81,118,45,7],[79,55,131,38,5],[12,78,22,98,2],[55,87,135,80,7],[99,60,137,54,3],
    [80,73,138,63,5],[35,110,71,102,4],[40,125,62,121,2],[50,138,66,132,2],
    [74,109,124,101,4],[86,128,121,121,3],[97,110,119,111,2],[54,156,98,164,4],
    [72,146,94,149,2],[74,173,117,174,4],[113,164,159,176,4],[118,155,171,161,5],
    [96,195,117,198,2],[195,190,226,174,3],
    [225,185,266,169,3],[258,188,286,182,2],[201,140,233,145,3],[218,125,239,128,2],
    [249,133,265,131,2],[213,106,261,104,4],[235,91,261,96,3],[248,71,267,94,2],
    [152,43,176,43,2],[155,53,177,55,2],[190,44,223,55,3],[193,60,223,64,3],
    [183,75,219,77,3],[194,92,222,97,3],[136,125,160,134,2],[138,134,175,142,3],
    [149,79,174,84,2],[50,35,93,18,4],[146,14,171,14,2],[249,45,283,76,3],
    [265,61,294,88,3],[282,126,307,111,3],[300,126,311,145,2],[9,128,24,151,2],
    [12,143,19,155,1],[22,185,49,161,3],[20,65,37,51,2],[96,34,117,32,2]
  ])row([x,y],[u,v],n,.78)
  // The citadel, chapel precinct and keep stand above the market.
  house(156,111,65,22,.22,28,24,4,2)
  house(143,109,23,13,1.21,19,12,0,2)
  tower(136,119,10,31,26,1)
  tower(169,118,12,49,44,6)
  tower(186,119,7,24,20,0)
  house(115,60,34,11,-.26,11,9,1)
  tower(128,57,4,18,16,6)
  tower(198,151,7,23,21,6)
  tower(65,98,5,12,12,0)
  house(221,154,25,12,-.15,8,8,1)
  house(243,75,24,13,.92,8,9,3)
  // An outer ditch in shadow, pale curtain walls and broad, roofed bastions.
  yard+=trace(outer,'#433221',15,.66)+trace(outer,'#647665',12,.82)+trace(outer,'#a9a876',7,.8)
  wall(outer,13)
  for(let i=1;i<outer.length;i++){
    const [x,y]=outer[i], r=i%3===0?8:6
    tower(x,y,r,18,18,i%4===1?6:2)
  }
  // Pennons fly from the keep and two of the higher turrets.
  for(const [x,y] of [[156,61],[72,159],[262,127]]) {
    emit(y+63,trace([[x,y],[x,y-14]],ink,1.12)
      +poly([[x,y-13],[x+6,y-14],[x+11,y-12],[x+19,y-13],[x+12,y-8],[x+6,y-9],[x,y-7]],'#b63724',.9)
      +trace([[x+1,y-10],[x+6,y-12],[x+11,y-10]],'#ffde86',.9))
  }
  // The south barbican projects over the ditch. Stone keeps catch the light.
  for(const [x,y] of [[160,202],[233,55]]){
    tower(x-13,y,8.2,23,18,1)
    tower(x+13,y,8.2,23,18,1)
    house(x,y,17,10,0,16,11,2)
    emit(y+7,poly([[x-5,y+5],[x-5,y-2],[x-1,y-7],[x+4,y-2],[x+5,y+5]],'#36261a',1))
  }
}
function plate(plan){
  seed=284
  yard=lanes=dark=''
  buildings=[]
  plan()
  const paint=buildings.sort((a,b)=>a[0]-b[0]).map(it=>it[1]).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 220" width="960" height="660" stroke-linejoin="round" stroke-linecap="round">${yard}${lanes}${dark}${paint}</svg>`
}
module.exports={school:plate(school),hall:plate(hall),castle:plate(castle)}

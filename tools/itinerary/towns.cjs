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
function tower(x,y,r,h,roofHeight,material=2,dome=false) {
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
  for(let i=0;i<12;i++){
    const a=rim[i],b=rim[(i+1)%12]
    const u=dome?add(point,[(a[0]-point[0])*.69,(a[1]-point[1])*.22]):point
    const v=dome?add(point,[(b[0]-point[0])*.69,(b[1]-point[1])*.22]):point
    if(i<7||dome)art+=poly([a,u,point,v,b],i<3?shade:i<5?tile:light,.38)
    if(dome)art+=trace([a,u,point],'#e8ce8e',.83)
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
    if(from[1]>205||!(from[0]<25||from[0]>291||from[1]<18||from[1]>201)) return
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
function causeway(x,y){
  tower(x-9,y,4.5,9.5,10.5,1)
  tower(x+9,y,4.5,9.5,10.5,1)
  house(x,y,11.3,6.3,0,10,5,2)
  emit(y+4,poly([[x-3,y+4],[x-3.2,y],[x,y-2],[x+2.6,y],[x+3,y+4]],'#381e15',.36))
}
function graveyard(pts){
  yard+=poly(pts,'#d6be8d',1,'#816848')
  yard+=trace(pts.concat([pts[0]]),'#f3d893',.84)
}

function school(){
  plot([[30,104],[88,80],[111,122],[54,151]],'#b6b76b',17)
  plot([[21,105],[24,83],[75,59],[84,78]],'#eec47c',6)
  plot([[143,37],[214,51],[210,29],[157,13]],'#a7a355',21)
  plot([[202,154],[236,127],[265,178],[236,192]],'#c9ad62',8)
  plot([[82,158],[105,147],[137,193],[103,200]],'#bab064',9)
  plot([[219,65],[265,39],[291,66],[251,82]],'#d0ab67',9)
  road([[3,148],[39,158],[89,151],[126,169],[159,164],[183,152],[248,121],[270,122],[316,100]])
  road([[160,220],[157,206],[159,164],[149,112],[129,47],[115,37],[92,4]],9)
  road([[70,154],[44,91],[34,79],[22,45]],3)
  road([[66,142],[96,130],[83,74],[130,48],[184,60],[221,55],[267,25],[292,5]],4)
  road([[205,140],[212,93],[271,74],[312,54]],3.6)
  road([[159,194],[192,183],[207,157],[240,137],[280,144],[300,170]],4)
  copse(28,61,10,20,14)
  copse(197,60,13,25,19)
  copse(255,112,9,29,5)
  copse(195,174,9,16,19)
  copse(68,141,9,27,9)
  copse(95,39,13,29,11)
  row([9,139],[39,148],2,1.31)
  row([49,137],[33,94],3,1.06)
  row([28,83],[69,63],3,1.02)
  row([88,59],[117,42],2,1.38)
  row([136,42],[206,55],4,1.2)
  row([229,60],[266,36],3,1.07)
  row([227,97],[287,75],4,1.17)
  row([243,129],[298,117],4,.98)
  row([218,145],[249,125],2,1.12)
  row([167,181],[203,163],2,1.1)
  row([67,163],[95,154],2,.92)
  row([29,175],[62,164],2,1.15)
  row([86,144],[112,159],2,.93)
  // Collegium. The upper and lower galleries join two perpendicular dormitories.
  const quadrangle=[[85,81],[181,59],[219,124],[125,154]]
  graveyard(quadrangle)
  lanes+=poly([[116,92],[169,79],[193,117],[137,133]],'#a8a864',1)
  road([[124,90],[181,119]],3)
  road([[169,86],[130,126]],3)
  lanes+=poly(dots([151,106],7,9),'#4b7e82',2.1,'#efdbac')
  house(133,76,96,17,-.242,13,14,1,2)
  house(106,113,81,17,1.07,13,12,0,1)
  house(195,97,75,17,1.11,13,12,1,2)
  house(168,136,92,16,-.31,14,11,2,1,true)
  tower(89,85,7,17,18,1)
  tower(179,69,11,31,39,6)
  tower(210,133,8.5,20,18,1)
  tower(127,148,7,17,20,2)
  causeway(161,146)
  house(270,149,21,15,.2,7,7,3)
  tower(281,144,5,9,13,0)
}
function hall(){
  plot([[33,102],[64,52],[99,59],[76,99]],'#c9a75a',12)
  plot([[73,150],[117,166],[105,201],[57,186]],'#c5bd7c',13)
  plot([[253,31],[288,71],[247,74],[228,41]],'#d39757',12)
  plot([[189,149],[248,131],[265,163],[200,193]],'#b5a664',14)
  plot([[86,39],[122,11],[153,28],[130,59]],'#afbb70',13)
  graveyard([[29,114],[43,91],[102,70],[145,42],[211,53],[265,92],[280,114],[240,147],[185,182],[113,167],[86,157]])
  road([[155,4],[150,27],[167,51],[183,69],[188,81],[153,126],[134,156],[131,178],[156,195],[160,219]],6)
  road([[4,149],[64,119],[121,128],[172,157],[233,140],[260,115],[316,128]],5)
  road([[32,11],[43,53],[105,70],[145,90],[179,122],[242,107],[260,77],[307,50]],4.1)
  road([[48,184],[61,142],[72,98],[138,52],[195,31],[233,19],[252,1]],3.5)
  road([[277,202],[275,155],[246,126],[215,72],[207,49],[191,36]],3.9)
  road([[95,119],[107,80],[206,90],[215,137],[160,153],[103,127],[85,126]],3.7)
  copse(120,39,11,29,14)
  copse(268,95,14,30,16)
  copse(33,109,8,24,9)
  copse(106,158,9,19,24)
  copse(188,165,13,12,24)
  row([63,63],[86,72],2,1.2)
  row([16,154],[50,138],3,1.09)
  row([30,92],[68,89],2,1.13)
  row([86,102],[80,121],2,.88)
  row([64,160],[126,171],4,1.17)
  row([73,134],[119,146],3,.91)
  row([83,73],[119,44],3,1.28)
  row([167,41],[223,20],4,1.22)
  row([147,55],[201,49],3,1.07)
  row([225,45],[249,80],3,1.13)
  row([225,81],[243,101],2,.91)
  row([252,103],[282,75],3,.97)
  row([251,133],[296,134],3,1.11)
  row([201,152],[246,141],3,.94)
  row([155,172],[192,158],3,1.02)
  row([170,193],[211,184],3,.94)
  // Council court. The public stair leads through a colonnade to the dome.
  lanes+=poly([[98,87],[203,78],[216,134],[164,154],[102,133]],'#f3d799',.84)
  for(let i=0;i<5;i++)lanes+=trace([[128,132+i*3],[177,136+i*3]],'#ae7547',1.22)
  house(157,84,99,22,-.078,12,14,1,2)
  house(110,109,59,16,1.43,13,12,3)
  house(204,106,62,16,1.52,14,12,2)
  house(156,110,80,25,.088,18,11,1,1,true)
  tower(158,113,21,27,31,6,true)
  tower(151,80,4.2,13,9,4)
  house(157,126,85,13,.086,15,8,2,1,true)
  tower(113,132,6.7,20,17,6)
  tower(201,135,6.4,21,16,6)
  wall([[49,111],[72,80],[112,52],[149,44]])
  wall([[191,43],[221,51],[259,84]])
  wall([[282,130],[252,150],[205,165],[174,183]])
  wall([[118,178],[86,168],[65,154]])
  tower(47,114,4,11,9,1)
  tower(263,86,4,11,11,1)
  tower(174,182,4,9,8,2)
  tower(116,179,5,9,8,1)
}

function castle(){
  const outer=[[26,90],[43,65],[81,39],[124,29],[154,26],[214,36],[245,54],[268,72],[279,99],[274,128],[257,153],[212,173],[185,190],[151,196],[101,184],[68,173],[41,149],[26,117],[26,90]]
  graveyard(outer)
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
    [119,188,144,187,2],[96,195,137,202,4],[165,201,203,194,3],[189,181,226,166,3],
    [217,187,266,169,4],[243,193,286,182,3],[201,140,233,145,3],[218,125,239,128,2],
    [249,133,265,131,2],[213,106,261,104,4],[235,91,261,96,3],[248,71,267,94,2],
    [152,43,176,43,2],[155,53,177,55,2],[190,44,223,55,3],[193,60,223,64,3],
    [183,75,219,77,3],[194,92,222,97,3],[136,125,160,134,2],[138,134,175,142,3],
    [149,79,174,84,2],[50,35,93,18,4],[146,14,171,14,2],[249,45,283,76,3],
    [265,61,294,88,3],[282,126,307,111,3],[300,126,311,145,2],[9,128,24,151,2],
    [12,143,19,155,1],[22,185,49,161,3],[20,65,37,51,2],[96,34,117,32,2]
  ])row([x,y],[u,v],n,.78)
  // The citadel, chapel precinct and clock tower stand above the market.
  house(156,111,53,15,.22,14,11,1,2)
  house(143,109,23,13,1.21,19,12,0,2)
  tower(139,119,7,22,22,1)
  tower(169,118,7,32,27,6)
  tower(181,118,5,18,14,0)
  house(115,60,34,11,-.26,11,9,1)
  tower(128,57,4,18,16,6)
  tower(198,151,5,17,15,6)
  tower(65,98,5,12,12,0)
  house(221,154,25,12,-.15,8,8,1)
  house(243,75,24,13,.92,8,9,3)
  wall(outer,7.2)
  for(const [x,y] of outer.slice(1))tower(x,y,3.6,9,9,2)
  causeway(160,196)
  causeway(229,49)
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

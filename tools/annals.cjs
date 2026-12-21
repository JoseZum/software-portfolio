// Field of the lists and the problem table. The rankings and notes are live
// type in the two unpainted margins, not lettering baked into the scenes.
module.exports = function annals({d,line,at,mirror,spot,faint,wash,loop,rnd,ink,pale,stone,gold,brass,blue,grey,tree}) {
  const azure='#324864', lapis='#506180', wine='#872e26', red='#963c30'
  const green='#465f50', saffron='#ba8549', flesh='#edcfa7', rose='#b77756', hair='#66422e'
  const sienna='#c58960'
  const lozenge=(color=brass)=>d('M0 -6L2 -1 6 0 2 1 0 6 -2 1 -6 0 -2 -1Z',color,ink,.65)
  const star=(x,y,s)=>at(x,y,s,lozenge())
  const capShape=cap=>
      cap==='bonnet'?d('M-20 4Q-22 -7 -28 -10Q-22 -29 -1 -28Q12 -27 20 -16Q26 -10 17 -6Q7 -12 -20 4Z','#363341')+
        line('M-22 -3Q-6 -18 16 -11M-18 -15L-6 -23',grey,2)+spot(8,-14,3,gold):
      d('M-20 -3Q-18 -22 -22 -28Q-4 -38 15 -29L18 -9 -4 -4Z',cap)+
        wash('M-15 -29L-7 -12 4 -16 1 -32Z',pale,.17)+
        d('M-24 -1Q-5 -16 20 -13L19 -6Q1 -8 -20 6Z',cap)+
        line('M-21 1Q-3 -12 19 -10',brass,1.6)
  const head=(x,y,s,angle,left,cap,locks=hair)=>{
    const face=d('M-13 7L8 13 5 30 -16 29Z',flesh)+
      d('M-17 12Q-28 1 -20 -14Q-6 -29 12 -17L7 9Q0 13 -3 24L-10 19 -21 21 -17 16 -24 13Z',locks)+
      d('M-12 -5Q-1 -19 15 -13Q19 -10 18 1L22 7 17 8Q17 21 10 23Q1 23 -7 11Q-14 9 -14 4Q-14 2 -9 3Z',flesh,ink,1.55)+
      wash('M-10 -6Q-4 -13 13 -12L0 -8 -4 2Q-4 17 12 21Q1 23 -6 12L-10 8Z',rose,.5)+
      line('M3 -4Q7 -7 12 -4M14 -3L13 6 16 7M3 0Q7 -2 11 0Q7 3 4 1M-11 6L-9 7',ink,1.25)+
      spot(8,.3,1.25,ink,ink,.4)+line('M10 11Q13 10 16 11M12 14L15 14',wine,1.3)+
      faint(.44,spot(4,6,3.4,rose,'none'))+
      d('M-18 -6L2 -13Q3 -7 -6 -4L-3 -3 -10 3Q-19 0 -15 10Q-20 7 -21 15L-23 4Z',locks)+
      line('M-19 -5Q-17 0 -11 -4M-18 9L-20 14M-16 11Q-16 15 -12 15',brass,1.35)+capShape(cap)
    return at(x,y,s,left?mirror(face):face,angle)
  }
  const hand=d('M-4 -5L5 -7 11 -5 21 -6Q26 -4 20 -2L10 0 15 1Q18 4 13 5Q12 9 6 9L-5 6Z',flesh,ink,1.45)+
    line('M8 2L15 2M8 5L13 5',hair,1)
  function fingers(x,y,s,a=0,skin=flesh){
    return at(x,y,s,d('M-6 5L-7 -3Q-6 -10 -2 -7Q5 -12 9 -6Q13 1 6 5L3 8H-4Z',skin)+
      line('M-3 -6L-1 0M1 -7L3 -2M5 -7L7 -3M-4 4L4 1',hair,1),a)
  }
  function quill(x,y,s,a){
    return at(x,y,s,d('M1 -10Q-3 -23 9 -36L15 -39 12 -40Q22 -48 26 -50Q26 -39 18 -33L23 -35Q20 -22 1 -10Z',pale)+
      line('M-4 5Q7 -23 23 -45M3 -18L10 -23M11 -31L11 -36',ink,1.1),a)
  }
  // Two counting frames. The counters sit at either end of each wire.
  function abacus(x,y,s,angle,rows){
    const row=(n,i)=>at(0,8+i*7.7,1,line('M2 0H68',stone,1.26)+
      loop(6,j=>at(j<n?9+j*6.5:61-(5-j)*6.5,0,1,
        d('M-2.8 0Q-3 -5 0 -4Q3 -4 2.8 0Q3 4 0 4T-2.8 0Z',j<3?'#d5ac6a':'#b05638',ink,1)+
        line('M-1 -2L1 -2',pale,.8))))
    return at(x,y,s,d('M0 1H69V47H0Z','#ab7744',ink,1.95)+
      d('M4 4H66V42H4Z','#45362a')+rows.map(row).join('')+
      line('M0 44H68M2 3V43',brass,1.5),angle)
  }
  // A gnomon wraps the old square on two sides. The j-th layer has
  // j points along the bottom and j-1 more up the right edge.
  function diagram(){
    const dyes=['#94362a','#334c6c','#a36624','#35594d']
    const digits=['M-4 -2L1 -6V7M-4 7H5','M-5 -5Q9 -9 0 0Q11 5 -4 8',
      'M5 -6L-3 -6 -5 0Q8 -3 5 4Q3 9 -5 7','M-5 -5L6 -6 -1 8M-2 1H6']
    const n=line('M-6 -4L-4 -5 -4 5Q2 -9 5 -3L4 5 8 3',ink,2.1)
    const pitch=24
    return at(-50,-49,1,loop(4,i=>{
      const r=(i+1)*pitch, c=dyes[i]
      const boundary='M0 '+r+'H'+r+'V0'
      const inside=i*pitch
      const band=boundary+'H'+inside+'V'+inside+'H0Z'
      const dot=(x,y)=>at(x*pitch+12,y*pitch+12,1,spot(0,0,5.55,c,ink,1.05)+
        line('M-3 -2L-1 -3',brass,1.12))
      return wash(band,c,.14)+line(boundary,c,1.9)+
        loop(i+1,j=>dot(j,i))+loop(i,j=>dot(i,j))+
        at(124,12+i*pitch,1,(i?line('M-20 0H-12M-16 -4V4',c,2):'')+line(digits[i],c,2.8))
    })+line('M0 96L0 0 96 0M-7 -1H-13V33Q-13 44 -17 48Q-13 51 -13 60V96H-7M1 102V106H35Q43 106 48 110Q51 106 60 106H96V102',ink,1.45)+
      at(-27,48,1,n)+at(49,116,1,n))
  }
  function reckoning(){
    // Pen-drawn limits above and below the sigma, not part of the summand.
    const k=line('M0 -7L-1 7M-1 2L7 -4M1 1L7 7',ink,2.1)
    const n=line('M-5 -3L-3 -5 -4 6Q1 -7 5 -4L4 5 7 3',ink,2.2)
    const two=line('M-4 -4Q-2 -10 4 -6Q8 -3 -5 6L3 6 6 4',ink,2.25)
    return line('M19 -6V-9H3L12 -1 3 8H19L20 5',wine,2.56)+
      at(11,-15,.69,n)+at(1,14,.58,k)+line('M8 13H14M8 16H14M17 12L19 10V18',ink,1.42)+
      line('M32 -9Q23 -1 31 10M80 -9Q89 1 80 10',ink,2.12)+
      at(42,0,1,two)+at(53,0,1,k)+line('M63 1H69M72 -4L75 -6V6M72 6H78M90 -2H100M90 3H100',ink,2.13)+
      at(110,0,1.1,n)+at(122,-8,.72,two)
  }
  function table(){
    return d('M75 224L79 263 65 268 66 271H105L103 266 97 263 99 226M267 221V262L259 267V271H296V266L286 262 290 223Z','#855134')+
      d('M67 186L290 185 327 236 324 249 40 248 39 236Z','#74462e',ink,2.2)+
      d('M67 186L288 184 327 236 39 236Z','#bc8a54',ink,2.1)+
      line('M42 239L325 240M64 205L143 204M307 212L288 211M71 226L133 226M273 218L287 217M84 250V265M272 251V264',brass,1.65)+
      // The near edge of the unfurled proof falls over the trestle.
      d('M117 186Q110 184 106 191L118 227 115 262Q114 275 131 273Q183 268 242 276L243 235 238 186Z',pale,ink,1.85)+
      d('M109 192Q110 182 120 187L134 225Q125 219 117 225Z',stone)+
      d('M224 189Q237 179 241 190L253 223Q249 215 237 222Z',stone)+
      d('M114 264Q119 269 123 262Q124 271 135 271L242 275 243 268Q187 265 121 266L114 264Z',stone)+
      line('M138 193H153M135 199L153 198M137 204L148 203M138 209L154 208M141 215H157M144 220L151 220M208 216H226M212 220H230M209 232L234 233',hair,1.4)+
      '<g transform="translate(181 207) skewX(14) scale(1 .77)">'+
        loop(4,i=>at(-22,-23,1,line('M0 '+(12*(i+1))+'H'+(12*(i+1))+'V0',i%2?blue:wine,1.76)))+
        line('M0 25L-22 25V-23H26',ink,1.6)+'</g>'+
      at(125,245,.88,reckoning(),1.2)+
      d('M97 196L93 192H107L105 197 111 202 108 208H90L89 203Z',azure)+line('M93 196L105 196M94 203L98 200',gold,2.2)+
      quill(98,192,.72,-48)+
      abacus(255,212,.83,7,[2,5,1,3,0])
  }
  function scholarLeft(){
    return d('M15 253L19 173 14 170 13 166 25 157H50V261Z','#97532e')+
      d('M11 258Q28 222 29 177Q29 150 43 137Q67 129 88 153L94 188 79 199L64 240 63 257Q40 268 11 258Z',lapis,ink,2.2)+
      wash('M46 150Q27 186 36 212L20 256 57 258 45 231 68 258 62 170Z',azure,.73)+
      line('M22 254Q39 205 41 179M41 234L44 252M56 242L54 209M35 250L41 226','#92b0c3',2.6)+
      line('M15 254Q33 261 63 253',gold,3.4)+
      d('M39 128Q68 144 86 136L94 159L81 172Q60 143 33 155L20 160Q35 145 39 128Z',red)+
      line('M40 142L78 157M30 152Q52 142 68 155',saffron,2)+
      head(59,126,.98,24,false,wine,'#67432d')+
      d('M55 159Q46 161 47 183Q42 210 67 212Q91 209 119 185L109 170Q79 182 74 179L68 165',lapis,ink,2.1)+
      wash('M54 199Q72 201 101 180L110 186Q73 217 56 205Z',azure,.74)+
      line('M56 185L73 181 64 190 89 182M65 206L89 194M61 166L63 178','#9db2ca',2.1)+
      d('M102 172L112 167 123 182 112 191Z',gold)+
      at(121,174,.96,hand,22)
  }
  // Keep the quill and the scribe's line of sight on the same diagonal.
  function scribeProfile(){
    const dark='#292126', highlight='#e9ae78'
    const face=d('M-15 3L6 13 5 30 -16 29Z',sienna)+
      wash('M-14 10L4 24 5 17Z','#8f4d33',.78)+
      d('M-14 -9Q-4 -19 15 -12Q18 -6 17 -1L22 6Q22 7 17 8L17 13 16 15Q17 22 11 23Q5 24 -3 17L-9 11Q-15 10 -15 3Q-14 0 -10 3Z',sienna,ink,1.58)+
      wash('M-8 -5L11 -10 0 -5 -3 1Q-6 14 9 21L2 19 -8 10Z','#903f29',.43)+
      line('M15 -5L15 -1 19 5M8 19Q12 21 14 18M1 5L6 4',highlight,1.31)+
      line('M-12 5L-10 8M13 7L16 7',hair,1.3)+
      d('M0 -3Q5 -7 12 -5L13 -3Q5 -4 0 -3Z',dark,dark,.78)+
      d('M2 0Q7 -2 11 0Q7 3 2 0Z',pale,ink,1.14)+spot(8,.56,1.3,dark,dark,.44)+
      d('M4 13Q7 8 15 8L18 11Q10 10 4 13Z',dark,dark,1.12)+
      line('M10 13H16M12 15L15 15','#713421',1.1)
    const locks=d('M-21 -5L5 -12C2 -5 -6 -7 -6 -1L-8 6 -10 3C-16 -2 -17 8 -11 11L-14 16 -19 14 -19 17Q-25 10 -21 -5Z',dark,ink,1.4)+
      line('M-15 0Q-8 -1 -6 -5M-19 5Q-20 10 -16 12M-19 -1L-15 -4','#78604a',1.34)
    return at(300,115,1.04,mirror(face+locks+capShape(green)),-25)
  }
  function scholarRight(){
    return d('M273 166Q278 141 312 134Q355 134 352 193Q354 236 362 250Q345 264 316 259L305 213 278 187Z',green,ink,2.4)+
      wash('M340 153Q340 199 351 242L333 232 331 202 313 222 335 253 318 255 298 202Z','#243e39',.67)+
      line('M340 173L345 216M319 212L329 243M350 226L354 246M342 230L349 244','#aab67a',2.4)+
      d('M284 147L307 132 332 141Q328 160 289 173L279 174Z',saffron)+line('M289 158Q312 151 317 139',pale,2)+
      scribeProfile()+
      d('M323 156Q339 165 329 194Q329 209 305 209Q282 206 251 190L256 171 287 176 300 172 308 164',green,ink,2.2)+
      wash('M326 166Q324 206 284 193L254 182 251 191Q333 232 326 166Z','#192c2b',.4)+
      line('M318 165L312 183 296 177M303 184L274 179M315 196L292 202','#acc68f',2.3)+
      d('M252 170L265 171 259 196 246 191Z',saffron)+line('M260 174L255 191',pale,2)+
      quill(224,199,1.21,13)+fingers(239,182,1.24,-18,sienna)
  }
  function geometerProfile(){
    const skin='#e1ad85', chestnut='#3c2d26'
    const locks=d('M-17 12Q-28 1 -20 -14Q-6 -29 12 -17L7 9Q0 13 -3 24L-10 19 -21 21 -17 16 -24 13Z',chestnut)+
      line('M-19 6L-20 13M-16 10Q-17 15 -11 16M-12 13L-9 17','#916747',1.23)
    const face=d('M-12 -6Q0 -20 15 -13Q19 -9 17 -1L21 5Q22 8 17 8L17 12Q16 15 16 18Q14 23 9 23Q4 23 -4 16L-9 11Q-15 10 -15 4Q-14 0 -10 3Z',skin,ink,1.5)+
      wash('M-9 0Q-7 -9 11 -11L-1 -5 -4 4Q-3 13 2 18L-7 12Z',rose,.55)+
      wash('M-5 10Q1 18 7 18L16 16Q15 23 9 23Q3 23 -5 15Z','#70554a',.34)+
      line('M-3 13L-2 15M1 16L2 18M5 19L6 21M9 20L10 21M13 19L13 20','#785443',.82)+
      line('M-12 5Q-11 4 -10 7M13 -3L15 2 17 5M13 7L16 7',hair,1.04)+
      line('M16 -5L17 0 20 5M4 5L8 4','#f6d19a',1.38)+
      d('M-.5 -2.8Q4 -6.6 10 -5.3L12 -2.7Q6 -4.5 -.5 -2.8Z',chestnut,chestnut,.86)+
      d('M.5 .3Q6 -3.6 12 .4Q7 5 .5 .3Z',pale,ink,1.01)+
      spot(7.05,.48,2.15,'#839f68','#394634',.54)+spot(7.35,.7,.94,'#23201c','none')+
      spot(6.33,-.4,.53,pale,'none')+line('M1 .15Q6 -3.3 12 .35',ink,.89)+
      line('M8 11Q11 12 13 11L17 12M11 14L15 14','#893e34',1.26)+
      d('M-20 -4L7 -12Q10 -9 8 -6L6 -9Q3 -6 -4 -5L-9 -1 -10 5Q-13 0 -16 5L-17 11Q-22 8 -20 -4Z',chestnut,ink,1.3)+
      line('M-17 0Q-10 -1 -9 -5M-6 -7L-9 -3','#956f50',1.2)
    return at(172,94,1.03,d('M-13 7L8 13 5 30 -16 29Z',flesh)+locks+face+capShape('bonnet'),30)
  }
  function school(){
    return d('M109 192Q117 124 129 117L154 105 200 105 224 112Q239 113 246 136L263 183L232 205 152 210Z','#4c403b',ink,2.2)+
      d('M118 187Q119 142 145 118L179 152 210 109Q235 128 241 185Z','#73604a')+
      line('M135 157L154 173 150 141M204 146L217 179M224 138L230 160M168 170L163 147','#c6a778',2.6)+
      d('M146 108L146 125 176 145 211 124 202 106Z',stone)+line('M150 114L175 139 204 116',pale,3.5)+
      line('M173 146L169 181M131 136L126 150 130 170M237 142L225 128','#392e28',1.45)+
      loop(3,i=>spot(178-i,149+i*9,1.9,brass)) +
      geometerProfile()+
      table()+
      d('M211 139Q235 135 247 160Q253 177 231 181L185 165 191 147 219 153Z','#79654e')+
      line('M220 153L233 161 218 159M224 174L204 166','#c6a778',1.9)+
      d('M189 144L201 148 195 171 181 166Z',gold)+
      line('M161 210L179 152 200 213',ink,5.2)+line('M162 207L179 151 198 208',gold,2.5)+
      spot(179,152,5,brass)+fingers(182,159,1.11,24)+
      scholarLeft()+scholarRight()+abacus(52,212,.91,-4,[4,2,6,1,3])+
      // The team name sits on the strip of unpainted silk.
      line('M20 152L20 5M20 9L343 7',ink,5)+line('M20 152V5M20 8L343 6',gold,2)+
      spot(20,6,4.8,gold)+spot(343,6,3,brass)+
      d('M39 10Q127 16 198 10T326 11L325 24 351 20 338 39 352 61 284 56Q223 47 155 53Q62 57 39 49Z',azure,ink,2)+
      d('M322 24L305 52 325 42Z','#182f4c')+
      line('M42 15Q103 20 184 15T321 15M42 45Q105 54 169 48T304 48L320 16M327 29L344 26 332 39 344 55 318 52',gold,2.1)+
      loop(6,i=>at(55+i*49,6,1,d('M0 -1H8L7 11H0Z',red)+line('M4 0V11',gold)))+
      d('M64 16Q116 19 181 15T290 14L281 48Q235 44 170 49T68 47Z',pale,gold,1.8)+
      star(55,31,1.32)+star(295,29,1.22)
  }
  // The day after the tournament. Across the empty lists the three
  // crossbars descend by place, with the BILO colours at the second.
  function field(){
    const pavilion = (x,y,s,accent) => at(x,y,s,
      d('M-44 0L-35 -33Q-14 -47 0 -81Q9 -54 34 -35L43 -2L8 1 -5 -1Z',stone)+
      d('M-32 -32Q-17 -44 0 -81L-5 -32 -14 -1H-27Z',pale)+
      d('M-4 0L2 -33 13 0Z',ink)+
      wash('M0 -80L3 -33 15 -1 31 0 18 -33Z',accent,.83)+
      d('M-39 -35Q0 -30 38 -36L38 -27Q0 -21 -39 -27Z',accent)+
      line('M-35 -32Q2 -28 36 -33M-36 -4L-30 -23M28 -14L32 -5',pale,1.7)+
      line('M-34 -33L-59 -2M33 -32L55 0M0 -83V-89',ink,1.15)+spot(0,-84,3.2,brass))
    const post=(x,y,s)=>at(x,y,s,d('M-3 3L-4 -32 0 -38 4 -33 4 2Z','#956f49')+
      line('M-1 1L-2 -31',stone)+spot(1,-25,1.2,ink)+spot(1,-9,1,ink))
    const hills=wash('M19 307L71 278 102 281 198 253 232 264Q266 225 324 223L338 204 390 218 436 194 498 221 556 213 579 254 554 309Z','#939c79',.38)+
      faint(.68,line('M74 287Q159 258 234 268Q261 235 299 235L334 206 354 223Q404 206 427 217Q462 195 501 224L563 214M141 278L197 265 224 272M515 231L554 221',hair,1.16))+
      faint(.58,loop(27,i=>tree(204+i*13.7,262+5*Math.sin(i*.43)+rnd()*6,.29+rnd()*.35,i%4?'#717d53':'#405849')))+
      wash('M23 292Q99 277 182 280T329 248Q520 248 565 269L574 276 569 281 582 299 570 305 582 307 566 311 577 317Q543 319 524 328L490 330Q373 321 282 331T47 329Z','#91935d',.65)+
      line('M27 315Q111 302 198 306T412 266L544 264M37 332L167 330M365 327Q454 332 482 334L549 331','#7e7243',1.6)+
      line('M49 312L184 300M237 329Q347 301 469 303M303 285L520 266',pale,1.8)
    const tilt=d('M22 301Q141 310 226 296L561 260 562 266 224 304Q112 318 22 308Z','#95704d',ink,1.2)+
      line('M23 303Q124 313 221 298L560 262',stone,1.5)+
      d('M22 318Q144 323 226 310L560 271 560 275 226 315Q144 329 22 323Z','#a77c4c',ink,1.16)+
      [23,99,178,255,331,399,457,511,560].map((x,i)=>post(x,[332,335,332,323,313,305,297,288,281][i],1.1-.062*i)).join('')
    return hills+pavilion(79,303,.6,'#886052')+pavilion(189,297,.59,'#4d5a67')+
      pavilion(140,298,.43,'#83704d')+tilt+
      loop(84,()=>at(37+rnd()*530,308+rnd()*22,.38+rnd()*.5,line('M-5 -4L1 0 -1 -7M1 0L5 -4','#66542d',1.4)))+
      line('M374 320L503 302M432 327L556 312M76 338Q127 341 166 337M217 331L294 328','#776143',1)
  }
  function colour(x,y,w,h,n,cloth,device,tilt){
    const bar=w/2+8, length=315-y
    const pole='M0 '+length+'V-8M-'+bar+' 0H'+bar
    const silk=d('M-44 4Q2 1 45 4Q40 45 47 85L4 115 -44 85Q-47 53 -44 4Z',cloth,ink,2.05)+
      wash('M-40 7L-26 6Q-38 48 -26 93L-43 84Z',ink,.26)+
      wash('M21 4Q16 49 28 93L18 101Q9 59 15 4Z',pale,.11)+
      line('M-40 8Q-1 6 40 8Q38 48 42 83L4 109 -40 82Q-44 41 -40 8Z',brass,1.9)+
      line('M-35 41Q-2 37 35 41M-35 44Q-3 40 35 44',brass,1.18)+
      [-38,-6,27].map(i=>at(i,0,1,d('M0 -2H11L10 9H0Z',cloth)+line('M3 -1V7',gold))).join('')+
      loop(n,i=>at((i-(n-1)/2)*13,24,1,line('M0 -10V10M-4 -10H4M-4 10H4',pale,3.4)))+
      device+line('M4 115V121',ink,1.9)+d('M0 128L4 119 8 127Z',gold,ink,.85)
    return at(x,y,1,line(pole,ink,5.2)+line(pole,'#c59a58',2.1)+
      spot(0,-7,4,brass)+spot(-bar,0,2.9,gold)+spot(bar,0,2.9,brass)+
      '<g transform="scale('+(w/90)+' '+(h/115)+')">'+silk+'</g>'+
      line('M-18 '+(length+4)+'L-4 '+(length-1)+' -10 '+(length-9)+'M0 '+length+'l13 -7M-4 '+(length+4)+'h26','#605536',2),tilt)
  }
  function standards(){
    // Split the winning team's name over two lines to keep each letter
    // broad enough to read on the blue standard at the size of the leaf.
    const pymeBoost=line('M-29 64V48H-22C-14 48 -14 57 -22 57H-29M-13 48L-8 56 -3 48M-8 56V64M2 64V48L9 58 15 48V64M31 48H21V64H31M22 56H29',pale,2.8)+
      line('M-32 70V85H-26C-19 85 -19 77 -26 77H-32M-32 70H-26C-19 70 -19 77 -26 77M-12 70C-19 70 -19 85 -12 85C-5 85 -5 70 -12 70ZM2 70C-5 70 -5 85 2 85C9 85 9 70 2 70ZM20 71C8 66 8 76 15 77C24 79 20 88 11 84M24 70H34M29 71V85',pale,2.53)+
      d('M-11 95L2 88 15 94 12 97 2 93 -7 98Z',brass,ink,.82)
    const crescent=d('M-25 49Q-17 76 0 74Q20 74 25 49C34 100 -34 100 -25 49Z',pale)+star(0,58,1.4)
    const bilo=line('M-30 53V71M-33 53H-24C-14 53 -16 61 -23 61H-30M-23 61C-14 61 -14 71 -23 71H-33M-9 53V71M-13 53H-5M-13 71H-5M2 53V71H13V67M-1 53H6M26 53C16 53 16 71 26 71C36 71 36 53 26 53Z',pale,3.25)+
      d('M-14 91L-14 83 -19 83 0 74 19 83 14 83 14 91H4V86Q0 82 -3 86V91Z',brass,ink,1.05)
    return colour(282,134,82,112,1,azure,pymeBoost,-2)+
      colour(512,188,73,92,3,green,crescent,2.4)+
      colour(396,161,97,118,2,wine,bilo,.65)
  }
  return ()=>field()+standards()+at(103,615,.86,diagram(),-4)+at(207,402,1.03,school())
}

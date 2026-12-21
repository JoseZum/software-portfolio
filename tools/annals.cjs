// Two moments on one leaf. Heads look towards a shared action (the call
// of the herald, the compass point), rather than out of the page.
module.exports = function annals({d,line,at,mirror,spot,faint,wash,loop,rnd,ink,pale,stone,shade,gold,brass,blue,red,grey,turret,tree}) {
  const azure='#274975', lapis='#536c9a', wine='#802e2c', scarlet='#c74731'
  const green='#4c715d', saffron='#da8b36', flesh='#f5d1a2', rose='#cd825c', hair='#805033'
  const gilt='url(#gilt)', silver='url(#metal)'
  const lozenge=(color=brass)=>d('M0 -6L2 -1 6 0 2 1 0 6 -2 1 -6 0 -2 -1Z',color,ink,.65)
  const star=(x,y,s)=>at(x,y,s,lozenge())
  const head=(x,y,s,angle,left,cap,locks=hair,beard=false)=>{
    const hood=cap==='veil'
    const capShape=hood ?
      d('M-20 -6L-9 -53Q-1 -56 3 -51L13 -16Z',scarlet)+
      d('M-8 -54Q-28 -48 -34 -6Q-35 7 -45 25Q-29 19 -13 32L-7 -14Z',pale)+
      line('M-10 -51Q-26 -37 -24 -20T-36 21M-6 -50L4 -19',shade):
      cap==='steel'? d('M-22 13L-23 -6Q-21 -22 -4 -27L0 -31Q20 -24 19 -8L23 -3 -5 -6 -8 12Z',silver,ink,2)+
        line('M-21 -5Q0 -13 18 -8M-17 -11L12 -15M-11 7L-7 -7',ink,1.6)+
        d('M-3 -25Q-13 -49 -39 -38Q-23 -36 -22 -25Q-17 -35 -3 -25Z',red):
      cap==='hood'?d('M-21 8Q-32 3 -29 -19Q-25 -14 -15 -22T16 -18L18 -9Q4 -18 -5 -7Q-14 1 -10 19L-15 27 -29 18Z',red)+
        line('M-23 12Q-18 -22 6 -19M-19 18Q-18 -20 13 -16','#f79568',2):
      cap==='bonnet'?d('M-20 4Q-22 -7 -28 -10Q-22 -29 -1 -28Q12 -27 20 -16Q26 -10 17 -6Q7 -12 -20 4Z','#363341')+
        line('M-22 -3Q-6 -18 16 -11M-18 -15L-6 -23',grey,2)+spot(8,-14,3,gold):
      d('M-20 -3Q-18 -22 -22 -28Q-4 -38 15 -29L18 -9 -4 -4Z',cap)+
        wash('M-15 -29L-7 -12 4 -16 1 -32Z',pale,.17)+
        d('M-24 -1Q-5 -16 20 -13L19 -6Q1 -8 -20 6Z',cap)+
        line('M-21 1Q-3 -12 19 -10',brass,1.6)
    const face=d('M-13 7L8 13 5 30 -16 29Z',flesh)+
      d('M-17 12Q-28 1 -20 -14Q-6 -29 12 -17L7 9Q0 13 -3 24L-10 19 -21 21 -17 16 -24 13Z',locks)+
      d('M-12 -5Q-1 -19 15 -13Q19 -10 18 1L22 7 17 8Q17 21 10 23Q1 23 -7 11Q-14 9 -14 4Q-14 2 -9 3Z',flesh,ink,1.55)+
      wash('M-10 -6Q-4 -13 13 -12L0 -8 -4 2Q-4 17 12 21Q1 23 -6 12L-10 8Z',rose,.5)+
      line('M3 -4Q7 -7 12 -4M14 -3L13 6 16 7M3 0Q7 -2 11 0Q7 3 4 1M-11 6L-9 7',ink,1.25)+
      spot(8,.3,1.25,ink,ink,.4)+line('M10 11Q13 10 16 11M12 14L15 14',wine,1.3)+
      faint(.44,spot(4,6,3.4,rose,'none'))+
      (beard?d('M-6 6Q-1 14 8 13Q13 17 17 12Q21 23 12 33L11 28 5 35Q5 26 0 25L-1 28Q-8 19 -6 6Z',locks)+
        line('M-3 14L4 23M3 18L9 29M13 18L13 25',pale,1.45):'')+
      d('M-18 -6L2 -13Q3 -7 -6 -4L-3 -3 -10 3Q-19 0 -15 10Q-20 7 -21 15L-23 4Z',locks)+
      line('M-19 -5Q-17 0 -11 -4M-18 9L-20 14M-16 11Q-16 15 -12 15',brass,1.35)+capShape
    return at(x,y,s,left?mirror(face):face,angle)
  }
  const hand=d('M-4 -5L5 -7 11 -5 21 -6Q26 -4 20 -2L10 0 15 1Q18 4 13 5Q12 9 6 9L-5 6Z',flesh,ink,1.45)+
    line('M8 2L15 2M8 5L13 5',hair,1)
  function fingers(x,y,s,a=0){
    return at(x,y,s,d('M-6 5L-7 -3Q-6 -10 -2 -7Q5 -12 9 -6Q13 1 6 5L3 8H-4Z',flesh)+
      line('M-3 -6L-1 0M1 -7L3 -2M5 -7L7 -3M-4 4L4 1',hair,1),a)
  }
  function quill(x,y,s,a){
    return at(x,y,s,d('M1 -10Q-3 -23 9 -36L15 -39 12 -40Q22 -48 26 -50Q26 -39 18 -33L23 -35Q20 -22 1 -10Z',pale)+
      line('M-4 5Q7 -23 23 -45M3 -18L10 -23M11 -31L11 -36',ink,1.1),a)
  }
  function arch(x,y) {
    return at(x,y,1,d('M0 147V53Q5 17 52 0Q98 14 102 53V147Z',azure)+
      loop(20,i=>star(11+i%4*24,32+Math.floor(i/4)*18+(i%2?1:7),.37+rnd()*.24))+
      d('M0 142V52Q0 20 52 -4Q105 19 104 52V142H96V53Q95 22 52 6Q9 29 8 53V142Z',gold)+
      line('M4 140V55Q5 22 52 2Q98 22 100 52V140M51 128V69Q42 32 8 71M52 73Q63 33 96 68',brass,3.2)+
      spot(52,34,15,blue,brass,2.8)+
      loop(4,i=>at(52,34,1,d('M0 0Q-10 -12 0 -11Q11 -12 0 0',gold,ink,.9),90*i)))
  }
  function lectern(){
    return d('M75 221L76 255L65 260 65 264H105L104 258 96 255 99 226M267 221V257L259 260V265H297V259L286 257 290 223Z','#a56a3b')+
      d('M77 192L285 193 313 233 311 244 54 243 54 232Z','#955b38',ink,2.2)+
      d('M78 186L276 185 313 233 54 232Z','#cd9451',ink,2.3)+
      line('M55 235L311 236M76 207L148 206M282 207H239M66 225L186 227M273 217L287 216M84 250V258',brass,2)+
      d('M129 201L226 198 245 231 243 263 121 262 119 231Z',wine)+
      line('M126 235L238 236M125 256L239 257M132 232L130 257M231 236L232 257',gold,2.1)+
      loop(7,i=>star(140+i*14,246,1.03))+
      loop(23,i=>line('M'+(124+i*5.2)+' 262l1 5',gold,2.4))+
      // A sheet under tension between two curled ends.
      d('M120 189Q111 187 110 194L122 222Q125 232 133 226L236 228Q249 228 246 220L232 187Z',pale)+
      d('M113 195Q112 185 123 190L137 221Q132 215 122 222Z',stone)+
      d('M222 190Q234 181 239 190L253 220Q246 212 235 222Z',stone)+
      line('M138 193L158 193M135 198L154 198M137 202H150M139 207L154 206M141 213L159 212M143 218L151 218M207 214H226M211 218L228 219',ink,1.3)+
      '<g transform="translate(181 207) skewX(18) scale(1 .72)">'+spot(0,0,24,'none',red,1.8)+
        line('M0 -24L-21 12H21ZM-21 -12L21 -12 0 24ZM0 0L0 -24',blue,1.75)+spot(0,0,2,wine)+'</g>'+
      d('M95 211L92 206H106L104 212L111 218 109 224 91 224 89 217Z',azure)+line('M93 210H105M94 219L98 216',gold,2)+
      quill(99,207,.74,-47)+
      // Stacked folios and a gilt clasp.
      d('M257 213L289 210 300 226 266 230 261 226Z',red)+
      d('M258 207L282 204 294 218V225L266 227Z',pale)+
      d('M251 205L281 202 294 218 264 221Z',green)+line('M268 206L275 214V225M263 212L278 210',gold,2.8)
  }
  function scholarLeft(){
    return d('M15 253L19 173 14 170 13 166 25 157H50V261Z','#97532e')+
      d('M11 258Q28 222 29 177Q29 150 43 137Q67 129 88 153L94 188 79 199L64 240 63 257Q40 268 11 258Z',lapis,ink,2.2)+
      wash('M46 150Q27 186 36 212L20 256 57 258 45 231 68 258 62 170Z',azure,.73)+
      line('M22 254Q39 205 41 179M41 234L44 252M56 242L54 209M35 250L41 226','#92b0c3',2.6)+
      line('M15 254Q33 261 63 253',gold,3.4)+
      d('M39 128Q68 144 86 136L94 159L81 172Q60 143 33 155L20 160Q35 145 39 128Z',red)+
      line('M40 142L78 157M30 152Q52 142 68 155',saffron,2)+
      head(60,120,1.04,26,false,'hood','#714332')+
      d('M55 159Q46 161 47 183Q42 210 67 212Q91 209 119 185L109 170Q79 182 74 179L68 165',lapis,ink,2.1)+
      wash('M54 199Q72 201 101 180L110 186Q73 217 56 205Z',azure,.74)+
      line('M56 185L73 181 64 190 89 182M65 206L89 194M61 166L63 178','#9db2ca',2.1)+
      d('M102 172L112 167 123 182 112 191Z',gold)+
      at(121,174,.96,hand,22)
  }
  function scholarRight(){
    return d('M273 166Q278 141 312 134Q355 134 352 193Q354 236 362 250Q345 264 316 259L305 213 278 187Z',green,ink,2.4)+
      wash('M340 153Q340 199 351 242L333 232 331 202 313 222 335 253 318 255 298 202Z','#243e39',.67)+
      line('M340 173L345 216M319 212L329 243M350 226L354 246M342 230L349 244','#aab67a',2.4)+
      d('M284 147L307 132 332 141Q328 160 289 173L279 174Z',saffron)+line('M289 158Q312 151 317 139',pale,2)+
      head(300,116,1.06,-20,true,'bonnet','#a46b33',true)+
      d('M323 156Q339 165 329 194Q329 209 305 209Q282 206 251 190L256 171 287 176 300 172 308 164',green,ink,2.2)+
      wash('M326 166Q324 206 284 193L254 182 251 191Q333 232 326 166Z','#192c2b',.4)+
      line('M318 165L312 183 296 177M303 184L274 179M315 196L292 202','#acc68f',2.3)+
      d('M252 170L265 171 259 196 246 191Z',saffron)+line('M260 174L255 191',pale,2)+
      quill(224,199,1.21,13)+fingers(239,182,1.24,-18)
  }
  function school(){
    return arch(28,29)+arch(130,23)+arch(232,29)+
      d('M109 192Q112 112 149 108L203 102Q246 104 263 183L232 205 152 210Z',wine,ink,2.2)+
      d('M118 187Q119 142 145 118L179 152 210 109Q235 128 241 185Z',red)+
      line('M135 157L154 173 150 141M204 146L217 179M224 138L230 160M168 170L163 147','#e68753',2.6)+
      d('M149 108L143 123 174 157 217 120 201 105Z',stone)+line('M150 114L175 146 208 116',pale,3.5)+
      head(174,89,1.09,-16,true,wine,'#aaa292',true)+
      lectern()+
      d('M211 139Q235 135 247 160Q253 177 231 181L185 165 191 147 219 153Z',red)+
      line('M220 153L233 161 218 159M224 174L204 166','#ee9565',1.9)+
      d('M189 144L201 148 195 171 181 166Z',gold)+
      line('M161 210L179 152 200 213',ink,5.2)+line('M162 207L179 151 198 208',gold,2.5)+
      spot(179,152,5,brass)+fingers(182,159,1.11,24)+
      scholarLeft()+scholarRight()+
      // The household colour, raised over all three windows.
      line('M20 152L20 5M20 9L343 7',ink,5)+line('M20 152V5M20 8L343 6',gold,2)+
      spot(20,6,4.8,gold)+spot(343,6,3,brass)+
      d('M39 10Q127 16 198 10T326 11L325 24 351 20 338 39 352 61 284 56Q223 47 155 53Q62 57 39 49Z',azure,ink,2)+
      d('M322 24L305 52 325 42Z','#182f4c')+
      line('M42 15Q103 20 184 15T321 15M42 45Q105 54 169 48T304 48L320 16M327 29L344 26 332 39 344 55 318 52',gold,2.1)+
      loop(6,i=>at(55+i*49,6,1,d('M0 -1H8L7 11H0Z',red)+line('M4 0V11',gold)))+
      d('M64 16Q116 19 181 15T290 14L281 48Q235 44 170 49T68 47Z',pale,gold,1.8)+
      star(55,31,1.32)+star(295,29,1.22)
  }
  function gallery() {
    // A striped baldachin, with the judges looking out above the rail.
    const courtier=(x,y,size,hat,cloth,turn)=>at(x,y,size,
      d('M-38 61L-33 32Q-22 14 9 18Q33 20 35 36L37 60Z',cloth)+
      line('M-24 30L6 49 22 25M-12 27L5 35 12 30',gold,3)+
      head(0,0,1,turn,false,hat,hat==='veil'?'#b9743f':hair))
    return d('M18 71L115 43 195 64 189 143 18 143Z',wine)+
      line('M21 69L20 191M185 65L187 188',ink,8)+line('M21 69L20 191M185 65L187 188',gold,4.5)+
      courtier(45,99,.67,'bonnet',blue,8)+courtier(76,95,.59,'veil',green,7)+
      courtier(115,93,.84,red,azure,16)+courtier(155,98,.71,blue,gold,9)+
      d('M100 79L94 69 104 73 108 64 114 70 122 61 123 72 131 68 127 79Z',gold)+
      d('M101 14Q76 44 9 62L14 76Q22 86 31 76Q42 87 50 75Q58 88 68 75Q79 85 88 74Q99 85 111 74Q121 84 129 74Q141 85 150 75Q163 87 171 75Q184 87 195 75L199 63Q145 49 101 14Z',scarlet,ink,2)+
      [13,54,95,136,177].map((x,i)=>d('M101 16Q'+(i*24+50)+' 54 '+x+' 62l18 1Q'+(i*24+60)+' 53 101 16Z',pale,hair,1)).join('')+
      line('M12 62Q89 67 197 63M15 67H194',gold,2.8)+loop(9,i=>star(23+i*20,72,.81))+
      line('M101 17V2',ink,2.6)+d('M101 4Q74 -2 53 10Q78 6 101 14Z',red)+spot(101,16,4.5,gold)+
      d('M11 126L193 122 192 162 15 172Z','#bc8857')+
      line('M15 130L190 126M14 165L192 155',brass,2.2)+
      d('M76 125L158 124 166 164 153 182 84 179Z',azure)+
      line('M80 126L89 175 151 177 162 164 154 127',gold,2.1)+loop(5,i=>star(89+i*15,135,1))
  }
  function ensigns(){
    const place=(x,y,size,count,color)=>{
      const w=count===2?101:66
      const emblem=count===2?
        // Pen lettering on the centre hanging remains legible in both languages.
        at(0,59,1,line('M-33 -11V10M-36 -11H-27C-16 -11 -17 -2 -26 -1H-32M-26 -1C-15 -1 -15 10 -26 10H-36M-11 -11V10M-15 -11H-7M-15 10H-7M0 -11V10H12V6M-3 -11H4M27 -11C15 -11 16 10 27 10C39 10 39 -11 27 -11Z',pale,3.4))+
        d('M-15 92V84L0 75 14 84V89H3V82H-4V89Z',gold,ink,1.1)+
        star(-23,84,.8)+star(23,84,.8):
        count===1?d('M0 87L-4 71Q-23 78 -20 62Q-17 50 -4 65Q-11 51 0 42Q12 53 4 66Q18 48 21 62Q23 76 4 71Z',gold,ink,1.15)+line('M-9 70H9',ink,2.4):
          d('M0 42L6 60 22 59 9 69 13 85 0 76 -13 85 -9 69 -22 59 -6 60Z',pale)
      const staff='M-7 157L-5 -2M-'+(w/2+7)+' 1H'+(w/2+7)
      return at(x,y,size,line(staff,ink,5.3)+line(staff,brass,2.1)+spot(-5,-5,4.8,gold)+
        '<g transform="scale('+(w/100)+' 1)">'+
        d('M-49 2Q-4 6 49 2Q45 49 50 84L0 112 -49 84Q-55 50 -49 2Z',color,ink,2.4)+
        wash('M-49 6L-31 4Q-51 37 -30 92L-45 84Z',ink,.24)+
        line('M-45 9Q0 14 45 9L44 82 0 106 -44 82ZM-39 39Q0 42 38 39',gold,2.7)+
        [-42,-10,25].map(i=>at(i,0,1,d('M0 -2H13V10H0Z',color)+line('M6 -2V9',brass,2))).join('')+
        line('M1 113V120',ink,1.5)+spot(1,121,3,brass)+'</g>'+
        loop(count,i=>at((i-(count-1)/2)*11,26,1,line('M0 -9V9M-4 -9H4M-4 9H4',pale,2.8)))+emblem,
        count===1?-4:count===2?1:5)
    }
    return place(228,26,.98,1,azure)+place(402,20,.93,3,green)+place(316,13,1.04,2,red)
  }
  function cavalier(){
    // The near horse turns its neck back into the procession.
    return d('M14 218Q34 195 86 189L113 158Q132 141 156 147L161 134 167 147 175 138 173 155Q188 166 196 197L187 206 178 200 168 181 149 175Q126 207 134 232L112 236 28 231Z',pale,ink,2.1)+
      d('M87 190C105 158 121 130 154 144L151 150Q119 146 100 193Z',shade)+
      loop(10,i=>at(100+5*i,176-32*Math.sin(i*.18),1,line('M0 0L-8 5',hair,1)))+
      wash('M106 208L125 172 144 171Q125 208 131 223Z',shade,.53)+
      d('M18 211Q48 185 98 184L108 235 9 231Z',red)+
      d('M33 202L75 191 91 235 51 232Z',azure)+
      star(61,216,1.6)+line('M16 221L106 225M33 205L45 233M79 193L95 231',gold,2.8)+
      spot(164,159,2.1,ink)+line('M158 157L166 155M185 191L188 195M180 197L191 200',ink,1.5)+
      line('M151 146L147 170 163 181M175 190L192 184M134 199L105 183',red,3.5)+
      line('M120 164Q144 221 181 191Q160 209 108 167',ink,1.75)+
      spot(149,163,4,gold)+spot(179,192,3,gold)+
      d('M85 127Q73 138 71 154L57 194 66 208 109 201 114 154 102 136Z',silver)+
      d('M84 133L71 188 109 193 111 151 101 139Z',azure)+
      line('M81 134L88 161 104 160 105 142M75 181L108 186',gold,3.1)+
      head(92,122,.85,7,false,'steel')+
      d('M78 145Q61 142 62 160L83 180 124 169 119 156 91 162Z',silver)+
      line('M67 151L82 149M70 156L83 154M78 170L88 162M110 158L112 170')+fingers(122,164,.85)
  }
  function participant(x,y,s,cloth,hat,locks,raised=true){
    return at(x,y,s,d('M-21 20Q-35 24 -37 58L-38 80 27 80 25 65 34 52 23 28 8 16Z',cloth,ink,2.2)+
      d('M-17 14L-31 30 15 57 26 30 10 15Z',stone)+
      line('M-24 24L13 47 21 31',gold,4)+
      wash('M-30 41L-24 70 -5 72 5 70 -19 64Z',ink,.27)+
      line('M-29 39L-23 57M-18 52L-8 71M-24 71L-26 66M-30 69L-27 72',brass,1.9)+
      head(-1,0,1,-12,false,hat,locks)+
      d('M-6 50Q-5 62 20 76Q28 79 36 63L48 41 32 30 17 50 5 43',cloth)+
      line('M9 52L17 61 23 53M24 67L39 44',brass,1.6)+
      (raised?at(44,34,.84,d('M-7 1L-8 -8Q-8 -11 -5 -11L-3 -5 -3 -18Q-2 -21 0 -18L2 -19Q4 -24 6 -17Q10 -20 10 -13L10 -5Q11 1 5 6L-5 6Z',flesh)+line('M1 -17V-7M6 -16V-9M-4 -6L1 -3',hair,1.1),39):fingers(45,33,.93)))
  }
  function herald(){
    return d('M476 239Q496 203 487 159L466 116Q480 88 529 86L559 106Q570 137 562 161L589 230Q538 248 476 239Z',red,ink,2.4)+
      wash('M522 118Q549 165 555 199L548 232 586 228 549 143Z',wine,.76)+
      d('M511 93L537 92Q557 115 552 143L544 158 573 230 488 237 510 184 484 130Z',azure,ink,2.4)+
      line('M521 99Q547 112 543 150L541 159 565 225 497 231 517 185',gold,3.6)+
      line('M551 111L560 135M553 121L554 139M565 192L580 225M514 206L507 220','#f2a454',2.6)+
      head(503,72,1.28,13,true,red,'#c08a46')+
      d('M473 93L491 109Q525 99 532 83L543 93Q523 120 487 118Z',gold)+
      line('M482 100L492 113 521 101 535 89',pale,2.3)+
      // Long brass trumpet, badge stitched to the bell cord.
      d('M486 84L477 78 403 65Q378 60 366 54L362 86Q381 75 406 76L479 85Z',gilt,ink,2)+
      d('M366 53Q355 67 362 86Q375 68 366 53Z',wine)+
      line('M392 68L476 81M368 59L377 62',pale,1.8)+
      d('M386 74L441 78 438 125 408 146 384 122Z',azure)+
      line('M389 78L437 81 435 123 408 141 388 120Z',gold,2)+
      star(411,105,3)+
      line('M391 67L392 79M431 70V79',ink,2.3)+
      d('M520 114Q522 134 490 150Q459 163 438 135Q428 118 441 83L462 81 471 114 494 102Q504 99 513 107',scarlet,ink,2.1)+
      wash('M512 113L486 130 452 103 438 125Q449 175 511 132Z',wine,.46)+
      line('M447 100L445 124 451 117 454 133M477 115L461 128 499 116M463 147L486 139M494 132L510 114','#f99d62',2.8)+
      d('M437 82L462 79 468 95 435 101Z',gold)+fingers(450,74,1.13)+
      // The proclamation, its hanging seal and the herald's other hand.
      d('M550 168Q556 154 572 161L569 168 565 167 548 213Q546 223 529 222L467 201 470 193 477 191 493 151Q495 142 506 146Z',pale,ink,1.9)+
      d('M497 145L560 161Q571 158 572 162L570 171 504 154Q493 151 497 145Z',stone)+
      line('M498 159L542 173M497 164L547 180M495 169L525 178M493 174L537 187M492 179L508 184M483 199L535 216',hair,1.6)+
      line('M502 209L499 223 491 238M499 224L508 233',wine,2)+spot(500,225,8,scarlet)+star(500,224,.73)+
      d('M556 126Q584 129 576 165L567 189 549 178 552 159',scarlet)+
      line('M571 149L560 166M559 138L563 155','#f39564',2.4)+fingers(553,181,1.02,78)
  }
  function tournament(){
    return wash('M14 144Q132 105 202 125Q241 98 308 117Q433 32 569 118L574 199 529 211 37 199Z','#77955f',.46)+
      turret(568,117,.66)+turret(548,126,.82)+tree(566,145,.97,green)+
      tree(215,157,1.59,green)+tree(351,149,1.28,'#97a45b')+
      d('M17 232Q96 208 193 213Q350 197 571 224L590 239Q490 257 405 238T258 248L64 241Z','#a5a664','#705b3f',1.3)+
      gallery()+ensigns()+
      // Far side of the lists.
      d('M163 134L469 131 467 147 174 149Z','#ac7746')+line('M169 139L460 135',brass,2.4)+
      participant(203,145,.8,green,'bonnet',hair,false)+participant(261,144,.85,scarlet,'steel','#5f4230',false)+
      participant(375,149,.91,azure,'hood',hair)+
      participant(301,151,.91,saffron,'bonnet','#8d512c',false)+
      cavalier()+
      d('M10 211L515 214 518 226 9 225Z','#a4724a',ink,2.2)+
      line('M12 214L515 217M11 220H142M260 221H383',brass,2.2)+
      [28,149,258,388,471].map((x,i)=>at(x,210,1,d('M-6 26L-7 -6 0 -14 7 -6 7 28Z','#b28352')+
        line('M-3 -4L-2 23',brass,2.3)+spot(2,9,2.4,ink),i%2?-3:2)).join('')+
      herald()+loop(70,()=>at(30+rnd()*536,232+rnd()*12,.54+rnd()*.52,line('M-5 -4L1 0 -1 -6M1 0L5 -5','#574e29',1.6)))
  }
  return ()=>at(1,63,1,tournament())+at(223,418,1,school())
}

const {chromium}=require('playwright'); const fs=require('fs');
const BL='#1ea3dc', K='#0d0a0a';
// 오동잎(위로 선 세 갈래 잎), 단위 좌표
const LEAF='M0,1 C-0.45,0.62 -1,0.25 -1,-0.3 C-1,-0.78 -0.52,-0.98 -0.18,-0.80 C-0.08,-0.75 0,-0.66 0,-0.56 C0,-0.66 0.08,-0.75 0.18,-0.80 C0.52,-0.98 1,-0.78 1,-0.3 C1,0.25 0.45,0.62 0,1 Z';
const VEIN='M0,-0.5 L0,0.78 M0,-0.2 Q-0.35,-0.25 -0.62,-0.05 M0,-0.2 Q0.35,-0.25 0.62,-0.05 M0,0.15 Q-0.25,0.12 -0.42,0.3 M0,0.15 Q0.25,0.12 0.42,0.3';
const leaf=(x,y,r,rot)=>`<g transform="translate(${x},${y}) rotate(${rot}) scale(${r})"><path d="${LEAF}" fill="${K}" stroke="#fff" stroke-width="${3.2/r}" stroke-linejoin="round"/><path d="${VEIN}" fill="none" stroke="#fff" stroke-width="${2.2/r}" stroke-linecap="round"/></g>`;
// 오동꽃: 다섯 갈래 별 모양 + 꽃술
function flower(x,y,r,rot){let d='';for(let i=0;i<5;i++){const a=(i*72-90)*Math.PI/180,b=((i+0.5)*72-90)*Math.PI/180;const px=Math.cos(a)*r,py=Math.sin(a)*r,qx=Math.cos(b)*r*0.50,qy=Math.sin(b)*r*0.50;d+=(i?'L':'M')+px.toFixed(1)+','+py.toFixed(1)+' Q'+(Math.cos((a+b)/2)*r*0.80).toFixed(1)+','+(Math.sin((a+b)/2)*r*0.80).toFixed(1)+' '+qx.toFixed(1)+','+qy.toFixed(1)+' ';const a2=((i+1)*72-90)*Math.PI/180;d+='Q'+(Math.cos((a2+b)/2)*r*0.80).toFixed(1)+','+(Math.sin((a2+b)/2)*r*0.80).toFixed(1)+' ';d+=(Math.cos(a2)*r).toFixed(1)+','+(Math.sin(a2)*r).toFixed(1)+' ';}
 return `<g transform="translate(${x},${y}) rotate(${rot})"><path d="${d}Z" fill="${BL}" stroke="${K}" stroke-width="3" stroke-linejoin="round"/><path d="M0,${-r*0.42} L0,${r*0.1} M${-r*0.22},${-r*0.3} L${-r*0.1},${r*0.08} M${r*0.22},${-r*0.3} L${r*0.1},${r*0.08}" stroke="${K}" stroke-width="2.4" stroke-linecap="round" fill="none"/></g>`;}
// 꽃대: 굽은 줄기에 꽃망울이 어긋나게
function sprig(x0,y0,x1,y1,bend,n){const mx=(x0+x1)/2+bend,my=(y0+y1)/2;let s=`<path d="M${x0},${y0} Q${mx},${my} ${x1},${y1}" stroke="${K}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
 for(let i=0;i<n;i++){const t=0.30+0.70*i/(n-1||1);const x=(1-t)*(1-t)*x0+2*(1-t)*t*mx+t*t*x1,y=(1-t)*(1-t)*y0+2*(1-t)*t*my+t*t*y1;const side=i===n-1?0:(i%2?1:-1);const ang=i===n-1?Math.atan2(y1-my,x1-mx)*180/Math.PI+90:side*58+(x1-x0)*0.25;const bx=x+side*13,by=y-(i===n-1?9:5);
  if(side) s+=`<path d="M${x},${y} L${bx},${by}" stroke="${K}" stroke-width="2.6" stroke-linecap="round"/>`;
  s+=`<ellipse cx="${i===n-1?x:bx+side*5}" cy="${i===n-1?y-8:by-6}" rx="6.2" ry="11.5" transform="rotate(${ang} ${i===n-1?x:bx+side*5} ${i===n-1?y-8:by-6})" fill="${BL}" stroke="${K}" stroke-width="2.6"/>`;}
 return s;}
function card(kind){
 const top=kind===2?-22:0;
 let s=`<svg xmlns="http://www.w3.org/2000/svg" width="258" height="420" viewBox="0 0 258 420"><rect width="258" height="420" rx="16" fill="#ef1d1d"/>
 <clipPath id="c"><rect x="16.5" y="18.5" width="225" height="383" rx="13"/></clipPath>
 <rect x="16.5" y="18.5" width="225" height="383" rx="13" fill="#fff"/><g clip-path="url(#c)">`;
 if(kind===2) s+=`<path d="M0,300 Q60,282 129,298 T258,292 V430 H0Z" fill="#ef1d1d"/>`;
 let FL='';
 // 꽃대와 꽃(잎 뒤에서 올라옴)
 if(kind===0){ s+=sprig(118,230,150,62,-16,5)+sprig(70,226,58,128,10,3)+sprig(190,232,214,140,-8,3); FL=flower(96,206,30,-10)+flower(160,200,33,14); }
 if(kind===1){ s+=sprig(140,230,112,58,18,5)+sprig(196,226,206,118,-10,3)+sprig(62,232,44,146,8,3); FL=flower(162,202,31,10)+flower(98,202,33,-14); }
 if(kind===2){ s+=sprig(126,214,156,50,-18,5)+sprig(68,210,52,110,10,3)+sprig(194,214,216,120,-8,3); FL=flower(98,188,31,-12)+flower(164,182,33,12); }
 const y=top;
 // 잎 무더기: 가운데 큰 잎 하나, 양옆으로 기운 잎 둘, 아래를 받치는 잎 둘
 const C=[[76,270,44],[129,252,52],[182,270,44],[58,306,32],[200,306,32],[129,302,62],[98,342,36],[160,342,36],[129,364,26]];
 s+=C.map(c=>`<circle cx="${129+(c[0]-129)*.92}" cy="${318+(c[1]-318)*.92+y}" r="${c[2]*.92}" fill="${K}"/>`).join('')+FL;
 s+=`</g><rect x="16.5" y="18.5" width="225" height="383" rx="13" fill="none" stroke="${K}" stroke-width="3"/></svg>`; return s;}
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:258,height:420},deviceScaleFactor:2});
 for(const [id,k] of [[41,0],[42,1],[43,2]]){await p.setContent(`<body style="margin:0;background:transparent">${card(k)}</body>`);await p.screenshot({path:`n${id}.png`,omitBackground:true});}
 await p.setViewportSize({width:774,height:420});await p.setContent(`<body style='margin:0;background:#666;display:flex'>${card(0)+card(1)+card(2)}</body>`);await p.screenshot({path:'all2.png'});await b.close();})();

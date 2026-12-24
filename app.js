const $=id=>document.getElementById(id);
// HEB: sec,weight,A,h,b,s,t,h-2c,Ix,Sx,Iy,Sy
const HEB=`100 20.4 26 100 100 6 10 56 450 89.9 167 33.5
120 26.7 34 120 120 6.5 11 74 864 144 318 52.9
140 33.7 43 140 140 7 12 92 1510 216 550 78.5
160 42.6 54.3 160 160 8 13 104 2490 311 889 111
180 51.2 65.3 180 180 8.5 14 122 3830 426 1360 151
200 61.3 78.1 200 200 9 15 134 5700 570 2000 200
220 71.5 91 220 220 9.5 16 152 8090 736 2840 258
240 83.2 106 240 240 10 17 164 11260 938 3920 327
260 93 118 260 260 10 17.5 177 14920 1150 5130 395
280 103 131 280 280 10.5 18 196 19270 1380 6590 471
300 117 149 300 300 11 19 208 25170 1680 8560 571
320 127 161 320 300 11.5 20.5 225 30820 1930 9240 616
340 134 171 340 300 12 21.5 243 36660 2160 9690 646
360 142 181 360 300 12.5 22.5 261 43190 2400 10140 676
400 155 198 400 300 13.5 24 298 57680 2880 10820 721
450 171 218 450 300 14 26 344 79890 3550 11720 781
500 187 239 500 300 14.5 28 390 107200 4290 12620 842
550 199 254 550 300 15 29 438 136700 4970 13080 872
600 212 270 600 300 15.5 30 486 171000 5700 13530 902
650 225 286 650 300 16 31 534 210600 6480 13980 932
700 241 306 700 300 17 32 582 256900 7340 14440 963
800 262 334 800 300 17.5 33 674 359100 9890 14900 994
900 291 371 900 300 18.5 35 770 494100 10980 15820 1050
1000 314 400 1000 300 19 36 868 644700 12890 16280 1090`.split('\n').map(r=>r.split(' ').map(Number));
// UPN (standard tables): no,A,web s(cm),Ix,Iy,e(cm)
const UPN=[[200,32.2,.85,1910,148,2.01],[240,42.3,.95,3600,248,2.23],[300,58.8,1,8030,495,2.7],[400,91.5,1.4,20350,846,2.65]];
let W,off=[];
const view=p=>new Float64Array(W.memory.buffer,p,101);
function load(i){
  const L=+$('L').value,n=+$('n').value,P=+$('P').value,s=$('sp').value.split(/[,،\s]+/).filter(Boolean).map(Number);
  off=[0];for(let k=1;k<n;k++)off.push(off[k-1]+(s[k-1]??s[s.length-1]));
  if(!(L>0&&L<=60&&P>0&&Number.isInteger(n)&&n>=1&&n<=12&&off.every(x=>x>=0&&x<=60)))throw 'راجع البحر وحمل العجلة وعدد العجل والمسافات';
  const c=HEB[i],[,wt,A,h,b,tw,tf,dw,Ix,Sx,Iy,Sy]=c,t=+$('type').value,H=h/10;
  let a=[0,0,0,0,0,0];// area,y,Ix own,Iy,width,height
  if(t==1){const B=$('pb').value/10,T=$('pt').value/10;a=[B*T,H+T/2,B*T**3/12,T*B**3/12,B,T];}
  if(t==2){const[no,Au,su,Iu,Iv,e]=UPN[$('upn').value];a=[Au,H+su-e,Iv,Iu,no/10,su];}
  const v=new Float64Array(W.memory.buffer,W.inp(),48);v.fill(0);
  v.set([L,P,n,+$('I').value,$('surge').value/100,+$('Fy').value,+$('ow').value,wt,h,b,tw,tf,dw,Ix,Sx,Iy,Sy,t,a[0],a[1],a[5],a[3],a[4],A]);
  v.set(off,24);v[37]=a[2];W.solve();
  return new Float64Array(W.memory.buffer,W.res(),36).slice();
}
function plot(id,env,now,L){
  const top=Math.max(...env,1e-6),pts=a=>Array.from(a,(y,k)=>`${20+3.6*k},${165-140*Math.abs(y)/top}`).join(' ');
  $(id).innerHTML=`<polygon points="20,165 ${pts(env)} 380,165" fill="#2d587133" stroke="#2d5871"/><polyline points="${pts(now)}" fill="none" stroke="#c98500" stroke-width="2.5"/><text x="20" y="14" font-size="12">max ${top.toFixed(2)}</text><text x="20" y="182" font-size="11">0</text><text x="345" y="182" font-size="11">${L} m</text>`;
}
let R;
function crane(L,s){
  const X=x=>40+320*x/L;
  $('crane').innerHTML='<rect x="40" y="58" width="320" height="12" fill="#12364d"/><path d="M40 70l-9 16h18zM360 70l-9 16h18z" fill="#2f6485"/>'+
  off.map(o=>{const x=s+o,on=x>=-1e-6&&x<=L+1e-6;return on?`<line x1="${X(x)}" y1="6" x2="${X(x)}" y2="40" stroke="#ad2a22" stroke-width="3"/><circle cx="${X(x)}" cy="49" r="9" fill="#f4b400" stroke="#132532" stroke-width="2"/>`:''}).join('')+`<text x="200" y="98" text-anchor="middle" font-size="12">L = ${L} m</text>`;
}
function move(){
  const L=+$('L').value,s=+$('pos').value;W.live(s);
  const I=+$('I').value,w=R[12]/1000;
  const m=Array.from(view(W.liveM()),(v,k)=>{const x=L*k/100;return v*(1+I)+w*x*(L-x)/2});
  const q=Array.from(view(W.liveV()),(v,k)=>v*(1+I)+w*(L/2-L*k/100));
  const eM=Array.from(view(W.envM()),(v,k)=>{const x=L*k/100;return v*(1+I)+w*x*(L-x)/2});
  const eV=Array.from(view(W.envV()),(v,k)=>v*(1+I)+w*Math.abs(L/2-L*k/100));
  plot('gM',eM,m,L);crane(L,s);plot('gV',eV,q,L);
  $('now').textContent=`أول عجلة عند ${s.toFixed(2)} m — أقصى عزم ${Math.max(...m).toFixed(2)} t.m — أقصى قص ${Math.max(...q.map(Math.abs)).toFixed(2)} t`;
}
const rows=(id,a)=>$(id).innerHTML=a.map(r=>'<tr>'+r.map(c=>`<td>${c}</td>`).join('')+'</tr>').join('');
const f=(x,d=2)=>x.toFixed(d);
function run(){
  document.querySelectorAll('.pl').forEach(e=>e.hidden=$('type').value!=1);document.querySelectorAll('.up').forEach(e=>e.hidden=$('type').value!=2);
  try{R=load(+$('sec').value)}catch(e){$('msg').textContent=e;$('verdict').textContent='';return}
  $('msg').textContent=+$('P').value*+$('n').value<+$('cap').value/2?'تنبيه: أحمال العجل صغيرة بالنسبة لقدرة الونش':'';
  const[Mm,xM,sM,Q,sQ,R2,rule,Md,Qd,Mx,Qt,My,ow,Ix,St,Sb,Sl,Fc,Ft,L1,L2,F1,F2,fa,fb,fc,q,qa,dl,da,max,ra,rb,rc,rq,rd]=R;
  const ok=max<=1;$('verdict').textContent=ok?'آمن SAFE':'غير آمن NOT SAFE';$('verdict').style.background=ok?'var(--ok)':'var(--no)';
  const bar=r=>`<meter min="0" max="1.5" high="1" optimum="0" value="${r}"></meter> <b style="color:var(--${r<=1?'ok':'no'})">${f(r)} ${r<=1?'✓':'✗'}</b>`;
  rows('chk',[['الفحص','الفعلي','المسموح','النسبة'],['إجهاد الضغط (A)',f(fa)+' t/cm²',f(Fc),bar(ra)],['إجهاد الشد (B)',f(fb)+' t/cm²',f(Ft),bar(rb)],['المحورين معًا (C)',f(fc)+' t/cm²',f(1.2*Fc),bar(rc)],['القص',f(q)+' t/cm²',f(qa),bar(rq)],['الترخيم',f(dl,3)+' cm',f(da,3),bar(rd)]]);
  rows('tb',[['أقصى عزم تصميمي Mx (بالصدم والوزن)',f(Mx)+' t.m'],['العزم الجانبي My',f(My,3)+' t.m'],['أقصى قص تصميمي Q',f(Qt)+' t'],['أقصى رد فعل ركيزة (حمل حي بالصدم، بحرين)',f(R2*(1+ +$('I').value))+' t'],['الوضع الحاكم للعزم',`x_wheel1 = ${f(sM)} m , x_Mmax = ${f(xM)} m`],['الوضع الحاكم للقص',`x_wheel1 = ${f(sQ)} m`],['M_LL بتحريك الونش / بقاعدة المنتصف',`${f(Mm)} / ${f(rule)} t.m`]]);
  const len=off[off.length-1];$('pos').min=-len;$('pos').max=$('L').value;$('pos').value=sM;move();
}
$('sec').innerHTML=HEB.map((r,i)=>`<option value="${i}">HEB ${r[0]}</option>`).join('');$('sec').value=14;
$('upn').innerHTML=UPN.map((r,i)=>`<option value="${i}">UPN ${r[0]}</option>`).join('');
WebAssembly.instantiate(Uint8Array.from(atob(WASM),c=>c.charCodeAt(0))).then(o=>{
  W=o.instance.exports;
  document.querySelectorAll('input:not(#pos),select').forEach(e=>e.onchange=run);
  $('pos').oninput=move;
  $('sug').onclick=()=>{try{const i=HEB.findIndex((_,i)=>load(i)[30]<=1);if(i<0){run();$('msg').textContent='لا يوجد قطاع HEB آمن بهذه الإضافة';return}$('sec').value=i;run();$('msg').textContent='المقترح: HEB '+HEB[i][0]}catch(e){$('msg').textContent=e}};
  run();
});

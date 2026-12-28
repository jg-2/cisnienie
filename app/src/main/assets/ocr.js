// Odczyt cyfr 7-segmentowych, calkowicie lokalnie.
const OCR=(()=>{
const MAP={'1110111':'0','0010010':'1','1011101':'2','1011011':'3','0111010':'4','1101011':'5','1101111':'6','0101111':'6','1010010':'7','1110010':'7','1111111':'8','1111011':'9','1111010':'9'};
// kolejnosc segmentow: a f b g e c d
const REG=[[.3,0,.7,.18,'h'],[0,.18,.3,.4,'v'],[.7,.18,1,.4,'v'],[.3,.41,.7,.59,'h'],[0,.6,.3,.82,'v'],[.7,.6,1,.82,'v'],[.3,.82,.7,1,'h']];
function solve(A,b){const n=b.length;for(let i=0;i<n;i++){let p=i;for(let r=i+1;r<n;r++)if(Math.abs(A[r][i])>Math.abs(A[p][i]))p=r;[A[i],A[p]]=[A[p],A[i]];[b[i],b[p]]=[b[p],b[i]];
for(let r=0;r<n;r++)if(r!==i){const f=A[r][i]/A[i][i];for(let c=i;c<n;c++)A[r][c]-=f*A[i][c];b[r]-=f*b[i]}}return b.map((v,i)=>v/A[i][i])}
// prostuje czworokat (rogi: LG, PG, PD, LD w pikselach) do prostokata
function rectify(src,q,W=600){const len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const H=Math.max(100,Math.min(1200,Math.round(W*(len(q[0],q[3])+len(q[1],q[2]))/(len(q[0],q[1])+len(q[3],q[2])))));
const A=[],b=[];[[0,0],[W,0],[W,H],[0,H]].forEach(([x,y],i)=>{const[u,v]=q[i];A.push([x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]);b.push(u,v)});
const h=solve(A,b),s=src.getContext('2d').getImageData(0,0,src.width,src.height).data,out=document.createElement('canvas');out.width=W;out.height=H;
const ctx=out.getContext('2d'),im=ctx.createImageData(W,H);
for(let y=0;y<H;y++)for(let x=0;x<W;x++){const w=h[6]*x+h[7]*y+1,u=(h[0]*x+h[1]*y+h[2])/w,v=(h[3]*x+h[4]*y+h[5])/w,
i=(Math.max(0,Math.min(src.height-1,v|0))*src.width+Math.max(0,Math.min(src.width-1,u|0)))*4,o=(y*W+x)*4;
im.data[o]=s[i];im.data[o+1]=s[i+1];im.data[o+2]=s[i+2];im.data[o+3]=255}
ctx.putImageData(im,0,0);return out}
function binarize(g,w,h){const S=new Float64Array((w+1)*(h+1));
for(let y=0;y<h;y++){let r=0;for(let x=0;x<w;x++){r+=g[y*w+x];S[(y+1)*(w+1)+x+1]=S[y*(w+1)+x+1]+r}}
const R=Math.round(h*.4),f=new Float32Array(w*h),hist=new Array(256).fill(0);
for(let y=0;y<h;y++)for(let x=0;x<w;x++){const x0=Math.max(0,x-R),x1=Math.min(w,x+R+1),y0=Math.max(0,y-R),y1=Math.min(h,y+R+1);
const m=(S[y1*(w+1)+x1]-S[y0*(w+1)+x1]-S[y1*(w+1)+x0]+S[y0*(w+1)+x0])/((x1-x0)*(y1-y0));
const v=Math.max(0,Math.min(255,Math.round(128*g[y*w+x]/(m+1))));f[y*w+x]=v;hist[v]++}
let tot=w*h,sum=hist.reduce((a,n,i)=>a+n*i,0),nb=0,sb=0,best=0,t=0,gap=0;
for(let i=0;i<256;i++){nb+=hist[i];sb+=i*hist[i];if(!nb||nb===tot)continue;const d=sb/nb-(sum-sb)/(tot-nb),v=nb*(tot-nb)*d*d;if(v>best){best=v;t=i;gap=-d}}
if(gap<14)return null;return Uint8Array.from(f,v=>v<=t?1:0)}
function ratioMap(g,w,h){const d=new Uint8ClampedArray(w*h*4);for(let i=0;i<w*h;i++){d[i*4]=d[i*4+1]=d[i*4+2]=g[i];d[i*4+3]=255}
return self.BpOcr?BpOcr.binarize({width:w,height:h,data:d}).ratio:new Uint8Array(w*h).fill(128)}
function components(b,w,h){const seen=new Uint8Array(w*h),out=[];
for(let i=0;i<w*h;i++){if(!b[i]||seen[i])continue;const st=[i],px=[];seen[i]=1;let x0=w,x1=0,y0=h,y1=0;
while(st.length){const p=st.pop(),x=p%w,y=p/w|0;px.push(p);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){const X=x+dx,Y=y+dy,q=Y*w+X;if(X>=0&&X<w&&Y>=0&&Y<h&&b[q]&&!seen[q]){seen[q]=1;st.push(q)}}}
out.push({x0,x1,y0,y1,px})}return out}
function readBox(canvas,box){
const bw=box[2]*canvas.width,bh=box[3]*canvas.height,h=120,w=Math.max(20,Math.min(600,Math.round(bw*h/bh)));
const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(canvas,box[0]*canvas.width,box[1]*canvas.height,bw,bh,0,0,w,h);
const d=x.getImageData(0,0,w,h).data,g=new Float32Array(w*h);for(let i=0;i<w*h;i++)g[i]=.3*d[i*4]+.6*d[i*4+1]+.1*d[i*4+2];
const s=[...g].sort((a,b)=>a-b);if(s[w*h>>1]<(s[w*h*.02|0]+s[w*h*.98|0])/2)for(let i=0;i<g.length;i++)g[i]=255-g[i]; // jasne cyfry na ciemnym tle
const bin=binarize(g,w,h);if(!bin)return'';const flatMap=ratioMap(g,w,h);
// usun drobiny i ramki dochodzace do brzegu
const clean=new Uint8Array(w*h);for(const k of components(bin,w,h)){const cw=k.x1-k.x0+1,ch=k.y1-k.y0+1;
if(k.px.length<30||((k.x0===0||k.x1===w-1||k.y0===0||k.y1===h-1)&&(cw>w*.8||ch>h*.9||ch<8||cw<5)))continue;for(const p of k.px)clean[p]=1}
// wyrownaj pochylenie cyfr
let best=null,score=-1,bestSh=0;for(let sh=-.1;sh<=.2501;sh+=.025){const t=new Uint8Array(w*h),col=new Float64Array(w);
for(let y=0;y<h;y++)for(let X=0;X<w;X++)if(clean[y*w+X]){const n=Math.round(X-sh*(h/2-y)*1);if(n>=0&&n<w){t[y*w+n]=1;col[n]++}}
const v=col.reduce((a,n)=>a+n*n,0)*(1-Math.abs(sh)*.05);if(v>score){score=v;best=t;bestSh=sh}}
const ratio=new Uint8Array(w*h).fill(128);for(let y=0;y<h;y++)for(let X=0;X<w;X++){const sx=Math.round(X+bestSh*(h/2-y));if(sx>=0&&sx<w)ratio[y*w+X]=flatMap[y*w+sx]}
// sklej segmenty jednej cyfry
const dil=new Uint8Array(w*h),R=4;for(let y=0;y<h;y++)for(let X=0;X<w;X++)if(best[y*w+X])for(let k=-R;k<=R;k++)if(y+k>=0&&y+k<h)dil[(y+k)*w+X]=1;
let parts=components(dil,w,h).map(k=>{const px=k.px.filter(p=>best[p]),xs=px.map(p=>p%w),ys=px.map(p=>p/w|0);return{px,x0:Math.min(...xs),x1:Math.max(...xs),y0:Math.min(...ys),y1:Math.max(...ys)}}).sort((a,b)=>a.x0-b.x0);
const groups=[];for(const p of parts){const l=groups[groups.length-1];
if(l&&p.x0<=l.x1+2){l.px=l.px.concat(p.px);l.x1=Math.max(l.x1,p.x1);l.y0=Math.min(l.y0,p.y0);l.y1=Math.max(l.y1,p.y1)}else groups.push({...p})}
const max=Math.max(0,...groups.map(k=>k.y1-k.y0+1));if(max<h*.35)return'';
let res='';const typical=Math.max(...groups.map(k=>k.x1-k.x0+1),Math.round(max*.55));const net=self.BpOcr&&BpOcr.getNet();for(const k of groups){const gw=k.x1-k.x0+1,gh=k.y1-k.y0+1;if(gh<max*.7)continue;
if(net){const cellW=gw/gh<.3?typical:gw,p=net.predict(BpOcr.cropInk(ratio,w,h,{x0:k.x1-cellW+1,x1:k.x1,y0:k.y0,y1:k.y1}));let n=0;for(let c=1;c<p.length;c++)if(p[c]>p[n])n=c;
if(p[n]>=.8&&n<10){res+=n;continue}}
if(gw/gh<.3){res+='1';continue}
const set=new Set(k.px),on=REG.map(([a,b,c,e,dir])=>{const X0=k.x0+Math.floor(a*gw),X1=k.x0+Math.ceil(c*gw),Y0=k.y0+Math.floor(b*gh),Y1=k.y0+Math.ceil(e*gh);let hit=0,n=0;
if(dir==='h')for(let X=X0;X<X1;X++,n++){for(let Y=Y0;Y<Y1;Y++)if(set.has(Y*w+X)){hit++;break}}
else for(let Y=Y0;Y<Y1;Y++,n++){for(let X=X0;X<X1;X++)if(set.has(Y*w+X)){hit++;break}}
return hit/n>.5?1:0}).join('');
res+=MAP[on]??'?'}
return res}
return{rectify,readBox}})();

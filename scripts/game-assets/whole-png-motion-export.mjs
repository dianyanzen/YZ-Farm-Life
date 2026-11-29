/** Isolated, deterministic whole-PNG motion export helper. No runtime promotion. */
export function toolkit(){
 const chars="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
 function b64decode(s){s=s.replace(/\s/g,"");const table=new Int16Array(128).fill(-1);for(let i=0;i<64;i++)table[chars.charCodeAt(i)]=i;const out=new Uint8Array((s.length/4)*3);let p=0,v=0,n=0;for(let i=0;i<s.length&&s[i]!=="=";i++){const c=table[s.charCodeAt(i)];if(c<0||c===undefined)throw Error("base64");v=(v<<6)|c;n+=6;if(n>=8){n-=8;out[p++]=(v>>n)&255;}}return out.subarray(0,p)}
 function b64encode(b){let s="";for(let i=0;i<b.length;i+=3){const v=(b[i]<<16)|((b[i+1]||0)<<8)|(b[i+2]||0);s+=chars[v>>18]+chars[(v>>12)&63]+(i+1<b.length?chars[(v>>6)&63]:"=")+(i+2<b.length?chars[v&63]:"=");}return s}
 function cat(parts){const a=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let k=0;for(const p of parts){a.set(p,k);k+=p.length}return a}
 const u32=n=>Uint8Array.of(n>>>24,n>>>16&255,n>>>8&255,n&255);
 const get32=(a,p)=>((a[p]*0x1000000)+(a[p+1]<<16)+(a[p+2]<<8)+a[p+3])>>>0;
 const crcTable=Uint32Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);return n>>>0});
 function crc(a){let c=0xffffffff;for(const b of a)c=(c>>>8)^crcTable[(c^b)&255];return (c^0xffffffff)>>>0}
 function adler(a){let x=1,y=0;for(let i=0;i<a.length;i++){x=(x+a[i])%65521;y=(y+x)%65521}return ((y<<16)|x)>>>0}
 function inflate(z,size){
  if(z.length<6||(z[0]&15)!==8||((z[0]<<8)|z[1])%31||z[1]&32)throw Error("zlib header");
  let bit=16,off=0,final=0;const out=new Uint8Array(size);
  function read(n){if(bit+n>(z.length-4)*8)throw Error("truncated deflate");let p=bit>>>3;let v=(z[p]|z[p+1]<<8|z[p+2]<<16)>>> (bit&7);bit+=n;return v&((1<<n)-1)}
  function tree(lengths){let max=Math.max(...lengths),count=new Uint16Array(max+1),next=new Uint16Array(max+1),table=new Uint16Array(1<<max);for(const l of lengths)if(l)count[l]++;let code=0;for(let l=1;l<=max;l++){code=(code+count[l-1])<<1;next[l]=code}for(let i=0;i<lengths.length;i++){const l=lengths[i];if(!l)continue;let a=next[l]++,r=0;for(let j=0;j<l;j++)r=(r<<1)|((a>>j)&1);for(let j=r;j<table.length;j+=1<<l)table[j]=(i<<4)|l}return{max,table}}
  function sym(t){const p=bit>>>3,v=(z[p]|z[p+1]<<8|z[p+2]<<16)>>> (bit&7),e=t.table[v&((1<<t.max)-1)],n=e&15;if(!n||bit+n>(z.length-4)*8)throw Error("bad huffman");bit+=n;return e>>>4}
  const lb=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],le=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
  const db=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],de=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
  while(!final){final=read(1);const type=read(2);
   if(type===0){bit=(bit+7)&~7;const n=read(16),nn=read(16);if((n^nn)!==65535||off+n>size)throw Error("stored block");for(let i=0;i<n;i++)out[off++]=read(8);continue}
   let lit,dist;
   if(type===1){lit=tree(Array.from({length:288},(_,i)=>i<144?8:i<256?9:i<280?7:8));dist=tree(Array(32).fill(5))}
   else if(type===2){const nl=read(5)+257,nd=read(5)+1,nc=read(4)+4,order=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15],cl=Array(19).fill(0);for(let i=0;i<nc;i++)cl[order[i]]=read(3);const ct=tree(cl),ls=[];while(ls.length<nl+nd){const v=sym(ct);if(v<16)ls.push(v);else {const n=v===16?read(2)+3:v===17?read(3)+3:read(7)+11;if(v===16&&!ls.length)throw Error("repeat");const p=v===16?ls[ls.length-1]:0;for(let j=0;j<n;j++)ls.push(p)}}if(ls.length!==nl+nd)throw Error("lengths");lit=tree(ls.slice(0,nl));dist=tree(ls.slice(nl))}
   else throw Error("deflate type");
   for(;;){const v=sym(lit);if(v<256){if(off>=size)throw Error("overflow");out[off++]=v;continue}if(v===256)break;const i=v-257;if(i>=lb.length)throw Error("length symbol");const n=lb[i]+read(le[i]),d=sym(dist);if(d>=db.length)throw Error("distance symbol");const delta=db[d]+read(de[d]);if(delta>off||off+n>size)throw Error("copy bounds");for(let j=0;j<n;j++){out[off]=out[off-delta];off++}}
  }
  if(off!==size||adler(out)!==get32(z,z.length-4))throw Error("zlib checksum/size");return out
 }
 function pngDecode(a){
  if(a.length<33||a[0]!==137||a[1]!==80||a[2]!==78||a[3]!==71||a[4]!==13||a[5]!==10||a[6]!==26||a[7]!==10)throw Error("PNG signature");
  let w,h,end=false;const chunks=[];
  for(let p=8;p+12<=a.length;){const n=get32(a,p),q=p+12+n;if(q>a.length)throw Error("PNG bounds");const type=String.fromCharCode(...a.subarray(p+4,p+8));const d=a.subarray(p+8,p+8+n);if(crc(a.subarray(p+4,p+8+n))!==get32(a,p+8+n))throw Error("PNG CRC");if(type==="IHDR"){if(w||n!==13||p!==8)throw Error("IHDR");w=get32(d,0);h=get32(d,4);if(d[8]!==8||d[9]!==6||d[10]||d[11]||d[12]||w*h>17000000)throw Error("RGBA8 only")}else if(type==="IDAT")chunks.push(d);else if(["acTL","fcTL","fdAT"].includes(type))throw Error("animated");else if(type==="IEND"){if(n||q!==a.length)throw Error("IEND");end=true;break}p=q}
  if(!end||!w||!h||!chunks.length)throw Error("incomplete PNG");const stride=w*4,raw=inflate(cat(chunks),(stride+1)*h),rgba=new Uint8Array(stride*h);
  for(let y=0;y<h;y++){const f=raw[y*(stride+1)],r=y*(stride+1)+1,o=y*stride;if(f>4)throw Error("filter");for(let x=0;x<stride;x++){let l=x>=4?rgba[o+x-4]:0,u=y?rgba[o+x-stride]:0,ul=y&&x>=4?rgba[o+x-stride-4]:0;let pred=0;if(f===1)pred=l;else if(f===2)pred=u;else if(f===3)pred=(l+u)>>>1;else if(f===4){const p=l+u-ul,pa=Math.abs(p-l),pb=Math.abs(p-u),pc=Math.abs(p-ul);pred=pa<=pb&&pa<=pc?l:pb<=pc?u:ul}rgba[o+x]=(raw[r+x]+pred)&255}}
  return{w,h,rgba}
 }
 function pngEncode(w,h,rgba){const stride=w*4,raw=new Uint8Array((stride+1)*h);for(let y=0;y<h;y++)raw.set(rgba.subarray(y*stride,(y+1)*stride),y*(stride+1)+1);if(raw.length>65535)throw Error("small PNG only");const n=raw.length,inv=65535-n,z=cat([Uint8Array.of(0x78,1,1,n&255,n>>>8,inv&255,inv>>>8),raw,u32(adler(raw))]);const chunk=(t,d)=>{const data=cat([Uint8Array.from(t.split("").map(c=>c.charCodeAt(0))),d]);return cat([u32(d.length),data,u32(crc(data))])};return cat([Uint8Array.of(137,80,78,71,13,10,26,10),chunk("IHDR",cat([u32(w),u32(h),Uint8Array.of(8,6,0,0,0)])),chunk("IDAT",z),chunk("IEND",new Uint8Array())])}
 function bounds(w,h,rgba){let x0=w,y0=h,x1=0,y1=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(rgba[(y*w+x)*4+3]>50){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x+1);y1=Math.max(y1,y+1)}return[x0,y0,x1,y1]}
 function exportMotion(a,entry){const {w:sw,h:sh,rgba:src}=pngDecode(a);if(sw!==1086||sh!==1448)throw Error("uncalibrated resolution");const b=bounds(sw,sh,src),[minX,minY,maxX,maxY]=b;const [w,h]=entry.canvasSize,[fx,fy]=entry.footAnchor,scale=29/1407,x0=fx-(minX+maxX)/2*scale,y0=fy-maxY*scale; if(minX>=maxX||minY>=maxY||x0+minX*scale<-.5||x0+maxX*scale>w+.5||y0+minY*scale<-.5||y0+maxY*scale>h+.5)throw Error("fit");const rgba=new Uint8Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const sx=Math.floor((x+.5-x0)/scale),sy=Math.floor((y+.5-y0)/scale);if(sx>=0&&sx<sw&&sy>=0&&sy<sh){const o=(sy*sw+sx)*4;rgba.set(src.subarray(o,o+4),(y*w+x)*4)}}const bbox=bounds(w,h,rgba),[a0,b0,a1,b1]=bbox,errors=[];if(a0>=a1||b0>=b1)errors.push("empty");if(a0===0||b0===0||a1===w||b1===h)errors.push("edge");if(fx<a0||fx>=a1||b1!==fy)errors.push("anchor");const neutral=entry.action==="basic"&&entry.pose==="neutral",height=b1-b0;if(height<(neutral?29:28)||height>(neutral?30:33))errors.push("height");const visible=new Uint8Array((a1-a0)*(b1-b0)*4);for(let y=b0;y<b1;y++)for(let x=a0;x<a1;x++){const i=(y*w+x)*4,o=((y-b0)*(a1-a0)+x-a0)*4;if(rgba[i+3])visible.set(rgba.subarray(i,i+4),o)}const png=pngEncode(w,h,rgba),check=pngDecode(png);if(check.rgba.some((v,i)=>v!==rgba[i]))throw Error("round trip");return{png,bbox,height,errors,sourceBounds:b,visibleKey:(a1-a0)+"x"+(b1-b0)+":"+b64encode(visible)}}
 return {b64decode,b64encode,pngDecode,pngEncode,exportMotion}
}

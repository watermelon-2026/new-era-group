const enc=new TextEncoder(), flags=0x0808;
const table=Uint32Array.from({length:256},(_,i)=>{for(let k=0;k<8;k++)i=(i>>>1)^(i&1?0xedb88320:0);return i>>>0;});
function head(n,signature){const b=new Uint8Array(n),d=new DataView(b.buffer);d.setUint32(0,signature,true);return {b,w:(p,v)=>d.setUint16(p,v,true),l:(p,v)=>d.setUint32(p,v,true)};}
async function* zipParts(entries){
 let offset=0;const directory=[];
 for(const e of entries){
  const name=enc.encode(e.path),at=offset,{b,w}=head(30,0x04034b50);
  w(4,20);w(6,flags);w(12,0x21);w(26,name.length);yield b;yield name;offset+=b.length+name.length;
  let crc=0xffffffff,size=0;
  for await(const chunk of await e.read()){
   for(const x of chunk)crc=(crc>>>8)^table[(crc^x)&255];
   size+=chunk.byteLength;offset+=chunk.byteLength;yield chunk;
  }
  crc=(crc^0xffffffff)>>>0;
  const desc=head(16,0x08074b50);desc.l(4,crc);desc.l(8,size);desc.l(12,size);
  yield desc.b;offset+=16;directory.push({name,at,crc,size});
 }
 const start=offset;
 for(const {name,at,crc,size} of directory){
  const {b,w,l}=head(46,0x02014b50);
  w(4,20);w(6,20);w(8,flags);w(14,0x21);l(16,crc);l(20,size);l(24,size);w(28,name.length);l(42,at);
  yield b;yield name;offset+=b.length+name.length;
 }
 const end=head(22,0x06054b50);end.w(8,directory.length);end.w(10,directory.length);end.l(12,offset-start);end.l(16,start);yield end.b;
}
export function zipStream(entries){
 if(entries.length>65535||entries.reduce((n,e)=>n+e.bytes+1024,0)>0xffffffff)throw Error('ZIP exceeds size limit');
 const parts=zipParts(entries);
 return new ReadableStream({async pull(c){try{const {value,done}=await parts.next();if(done)c.close();else c.enqueue(value);}catch(e){c.error(e);}},async cancel(){await parts.return();}});
}

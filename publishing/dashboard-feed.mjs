const keys = new Map();
const decoder = new TextDecoder('utf-8',{fatal:true});
function decode(text) {
 if (!/^[A-Za-z0-9_-]+$/.test(text)) throw Error('invalid jwt encoding');
 return Uint8Array.from(atob(text.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(text.length/4)*4,'=')), c=>c.charCodeAt(0));
}
function memberFor(env, email) {
 if(typeof email!=='string')return null;
 const members=JSON.parse(env.MEMBERS_JSON||'{}'), normalized=email.trim().toLowerCase();
 if(!Object.hasOwn(members,normalized))return null;
 const m=members[normalized];
 return m&&typeof m.id==='string'&&typeof m.name==='string'&&['admin','member'].includes(m.role)?{id:m.id,name:m.name,role:m.role}:null;
}
const audienceList=env=>String(env.ACCESS_AUD||'').trim().split(/[\s,]+/).filter(v=>/^[a-f0-9]{64}$/i.test(v));
async function verifyMember(req, env, ctx) {
 const auds=audienceList(env);
 if(ctx?.access&&typeof ctx.access.getIdentity==='function'){
  try {
   const received=Array.isArray(ctx.access.aud)?ctx.access.aud:[ctx.access.aud];
   if(received.some(aud=>auds.includes(aud))){
    const identity=await ctx.access.getIdentity();
    const member=memberFor(env,identity?.email);
    if(member)return member;
   }
  }catch{}
 }
 try {
  const token=req.headers.get('Cf-Access-Jwt-Assertion'), issuer=(env.ACCESS_ISSUER||'').replace(/\/$/,'');
  if (!token||token.length>10000||!env.ACCESS_AUD||!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer)) return null;
  const parts=token.split('.'); if(parts.length!==3)return null;
  const [h,p,s]=parts, header=JSON.parse(decoder.decode(decode(h))), claims=JSON.parse(decoder.decode(decode(p))), time=Math.floor(Date.now()/1000);
  if(header.alg!=='RS256'||typeof header.kid!=='string'||claims.iss!==issuer||!Array.isArray(claims.aud)||!claims.aud.some(aud=>auds.includes(aud))||!Number.isSafeInteger(claims.exp)||claims.exp<=time||!Number.isSafeInteger(claims.iat)||claims.iat>time+30||(claims.nbf!==undefined&&(!Number.isSafeInteger(claims.nbf)||claims.nbf>time+30))||typeof claims.email!=='string')return null;
  let set=keys.get(issuer);
  if(!set||set.until<Date.now()||(!set.keys.some(k=>k.kid===header.kid)&&Date.now()-set.fetched>30000)) {
   const res=await fetch(issuer+'/cdn-cgi/access/certs',{redirect:'error',signal:AbortSignal.timeout(5000)});
   if(!res.ok)return null;const data=await res.json();if(!Array.isArray(data.keys))return null;
   set={keys:data.keys,fetched:Date.now(),until:Date.now()+300000};keys.set(issuer,set);
  }
  const jwk=set.keys.find(k=>k.kid===header.kid&&k.kty==='RSA');if(!jwk)return null;
  const key=await crypto.subtle.importKey('jwk',jwk,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,decode(s),new TextEncoder().encode(h+'.'+p)))return null;
  return memberFor(env,claims.email);
 } catch {return null;}
}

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
function zipStream(entries){
 if(entries.length>65535||entries.reduce((n,e)=>n+e.bytes+1024,0)>0xffffffff)throw Error('ZIP exceeds size limit');
 const parts=zipParts(entries);
 return new ReadableStream({async pull(c){try{const {value,done}=await parts.next();if(done)c.close();else c.enqueue(value);}catch(e){c.error(e);}},async cancel(){await parts.return();}});
}


const sections=['events','bonds'], statuses=['draft','published','withdrawn'];
const bondMasks=new Set([3, 5, 9, 6, 10, 12, 7, 11, 13, 14, 15]);
const idOK=id=>typeof id==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id);
const now=()=>new Date().toISOString(), byteLimit=4*1024*1024;
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
class Fail extends Error{constructor(status,error){super(error);this.status=status;}}
function must(ok,status,err){if(!ok)throw new Fail(status,err);}
const json=(object,status=200)=>Response.json(object,{status,headers});
const st=(env,q,...p)=>p.length?env.DB.prepare(q).bind(...p):env.DB.prepare(q);
const all=async(env,q,...p)=>(await st(env,q,...p).all()).results;
async function readBytes(req,limit){
 must(!(Number(req.headers.get('Content-Length'))>limit),413,'payload_too_large');
 const reader=req.body?.getReader();must(reader,400,'missing_body');
 const chunks=[];let n=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.length;must(n<=limit,413,'payload_too_large');chunks.push(value);}}
 finally{await reader.cancel().catch(()=>{});}
 const bytes=new Uint8Array(n);let i=0;for(const c of chunks){bytes.set(c,i);i+=c.length;}return bytes;
}
async function parseJson(req){
 must(req.headers.get('Content-Type')?.startsWith('application/json'),415,'invalid_content_type');
 try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await readBytes(req,65536)));}
 catch(e){if(e instanceof Fail)throw e;throw new Fail(400,'invalid_json');}
}
function validDate(x){
 if(typeof x!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(x))return false;
 const d=new Date(x+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===x;
}
function clean(data){
 must(data&&sections.includes(data.section)&&statuses.includes(data.status)&&typeof data.title==='string'&&typeof data.body==='string'&&data.title.length<=150&&data.body.length<=12000,400,'invalid_post');
 const title=data.title.trim(),body=data.body.trim(),eventDate=data.section==='events'?(data.eventDate||null):null;
 must(!eventDate||validDate(eventDate),400,'invalid_date');
 must(Array.isArray(data.photos)&&data.photos.length<=9,400,'too_many_photos');
 must(data.status!=='published'||(title&&(body||data.photos.length)),400,'missing_content');
 const ids=new Set(),photos=data.photos.map(p=>{must(p&&idOK(p.id)&&!ids.has(p.id)&&typeof p.alt==='string'&&p.alt.length<=180,400,'invalid_photo');ids.add(p.id);return {id:p.id,alt:p.alt.trim()};});
 const bondMask=data.bondMask??null;
 must(bondMask===null||(data.section==='bonds'&&bondMasks.has(bondMask)),400,'invalid_bond');
 return {section:data.section,status:data.status,title,body,eventDate,photos,bondMask};
}
function asPost(row,photos,origin,isPrivate){
 return {id:row.id,section:row.section,title:row.title,body:row.body,eventDate:row.event_date,bondMask:row.bond_mask??null,status:row.status,createdAt:row.created_at,publishedAt:row.published_at,updatedAt:row.updated_at,author:{id:row.author_id,name:row.author_name},photos:photos.map(p=>({id:p.id,alt:p.alt,url:origin+(isPrivate?'/api/admin/photos/':'/media/')+p.id}))};
}
const picQuery='SELECT l.post_id,p.id,p.ext,p.mime,p.bytes,l.alt FROM post_photos l JOIN photos p ON p.id=l.photo_id WHERE p.pending_delete=0';
const pictures=(env,id)=>all(env,picQuery+' AND l.post_id=? ORDER BY l.position',id);
async function withPics(env,rows,origin,isPrivate){
 const by=new Map(rows.map(p=>[p.id,[]]));
 for(let i=0;i<rows.length;i+=90){
  const ids=rows.slice(i,i+90).map(r=>r.id),photos=await all(env,picQuery+' AND l.post_id IN ('+ids.map(()=>'?').join(',')+') ORDER BY l.post_id,l.position',...ids);
  for(const p of photos)by.get(p.post_id).push(p);
 }
 return rows.map(row=>asPost(row,by.get(row.id),origin,isPrivate));
}
async function ownsPost(env,id,member){
 const row=await st(env,'SELECT * FROM posts WHERE id=?',id).first();
 must(row,404,'not_found');must(member.role==='admin'||row.author_id===member.id,403,'forbidden');return row;
}
async function savePost(req,env,member,id,origin){
 const data=await parseJson(req),post=clean(data),prev=id?await ownsPost(env,id,member):null,stamp=now();id=id||crypto.randomUUID();
 const bondMask=post.section==='bonds'?(Object.hasOwn(data,'bondMask')?post.bondMask:prev?.bond_mask??null):null;
 must(post.status!=='published'||post.section!=='bonds'||bondMasks.has(bondMask),400,'bond_required');
 const when=post.status==='published'?(prev?.status==='published'?prev.published_at:stamp):(prev?.published_at||null);
 for(const p of post.photos){
  const x=await st(env,'SELECT p.owner_id,p.pending_delete,l.post_id FROM photos p LEFT JOIN post_photos l ON l.photo_id=p.id WHERE p.id=?',p.id).first();
  must(x&&!x.pending_delete&&(!x.post_id||x.post_id===id)&&(member.role==='admin'||x.owner_id===member.id||x.post_id===id),400,'photo_not_available');
 }
 const insert=st(env,'INSERT INTO posts (id,section,title,body,event_date,status,author_id,author_name,created_at,updated_at,published_at,bond_mask) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',id,post.section,post.title,post.body,post.eventDate,post.status,member.id,member.name,stamp,stamp,when,bondMask);
 const update=st(env,'UPDATE posts SET section=?,title=?,body=?,event_date=?,status=?,updated_at=?,published_at=?,bond_mask=? WHERE id=?',post.section,post.title,post.body,post.eventDate,post.status,stamp,when,bondMask,id);
 const retained=post.photos.map(p=>p.id);
 const remove=st(env,'UPDATE photos SET pending_delete=1 WHERE id IN (SELECT photo_id FROM post_photos WHERE post_id=?)'+(retained.length?' AND id NOT IN ('+retained.map(()=>'?').join(',')+')':'')+' RETURNING id',id,...retained);
 let removed;
 try{[,removed]=await env.DB.batch([prev?update:insert,remove,st(env,'DELETE FROM post_photos WHERE post_id=?',id),...post.photos.map((p,i)=>st(env,'INSERT INTO post_photos (post_id,photo_id,position,alt) VALUES (?,?,?,?)',id,p.id,i,p.alt))]);}
 catch{throw new Fail(409,'save_conflict');}
 let purgePending=false;try{await purge(env,(removed?.results||[]).map(r=>r.id));}catch{purgePending=true;}
 return json({post:asPost(await ownsPost(env,id,member),await pictures(env,id),origin,true),...(purgePending?{purgePending:true}:{})},prev?200:201);
}
function mimeType(data){
 const starts=(...list)=>list.every((v,i)=>data[i]===v);
 if(starts(0xff,0xd8,0xff))return ['image/jpeg','jpg'];
 if(starts(0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a))return ['image/png','png'];
 const txt=(a,b)=>String.fromCharCode(...data.slice(a,b));
 if(txt(0,4)==='RIFF'&&txt(8,12)==='WEBP')return ['image/webp','webp'];
 if(txt(4,8)==='ftyp'&&['avif','avis'].includes(txt(8,12)))return ['image/avif','avif'];
 return [];
}
async function upload(req,env,member,origin){
 const type=req.headers.get('Content-Type');must(type?.startsWith('multipart/form-data;'),415,'invalid_content_type');
 const raw=await readBytes(req,byteLimit+65536);
 let form;try{form=await new Response(raw,{headers:{'Content-Type':type}}).formData();}catch{throw new Fail(400,'invalid_upload');}
 const f=form.get('file');must(f instanceof File&&f.size>0&&f.size<=byteLimit,400,'invalid_upload');
 const data=new Uint8Array(await f.arrayBuffer()),[mime,ext]=mimeType(data);must(mime,415,'unsupported_image');
 const id=crypto.randomUUID();
 try{await st(env,'INSERT INTO photos(id,owner_id,mime,ext,bytes,created_at) VALUES (?,?,?,?,?,?)',id,member.id,mime,ext,data.length,now()).run();}
 catch(e){if(/CHECK constraint failed/i.test(String(e)))throw new Fail(507,'storage_quota_reached');throw e;}
 try{await env.PHOTOS.put(id,data,{httpMetadata:{contentType:mime}});}
 catch(e){try{await env.PHOTOS.delete(id);await st(env,'DELETE FROM photos WHERE id=?',id).run();}catch{}throw e;}
 return json({photo:{id,url:origin+'/api/admin/photos/'+id}},201);
}
async function media(env,id,member,headOnly){
 const p=await st(env,'SELECT p.*,posts.status,posts.author_id FROM photos p LEFT JOIN post_photos l ON l.photo_id=p.id LEFT JOIN posts ON posts.id=l.post_id WHERE p.id=? AND p.pending_delete=0',id).first();
 must(p&&(member?(member.role==='admin'||member.id===p.owner_id||member.id===p.author_id):p.status==='published'),404,'not_found');
 const o=await (headOnly?env.PHOTOS.head(id):env.PHOTOS.get(id));must(o,404,'not_found');
 return new Response(headOnly?null:o.body,{headers:{...headers,'Content-Type':p.mime,'Content-Length':String(o.size),'Cross-Origin-Resource-Policy':member?'same-origin':'cross-origin','Content-Security-Policy':"default-src 'none'; sandbox"}});
}
async function purge(env,ids){
 if(!ids.length)return;
 await env.PHOTOS.delete(ids);
 await env.DB.batch(ids.map(id=>st(env,'DELETE FROM photos WHERE id=? AND pending_delete=1',id)));
}
async function deletePost(req,env,id,member){
 must((await parseJson(req))?.confirm===true,400,'confirmation_required');
 await ownsPost(env,id,member);
 const [result]=await env.DB.batch([st(env,'UPDATE photos SET pending_delete=1 WHERE id IN (SELECT photo_id FROM post_photos WHERE post_id=?) RETURNING id',id),st(env,'DELETE FROM posts WHERE id=?',id)]);
 try{await purge(env,result.results.map(p=>p.id));}catch{return json({ok:true,purgePending:true},202);}
 return json({ok:true});
}
async function deletePhoto(env,id,member){
 const p=await st(env,'SELECT owner_id FROM photos WHERE id=?',id).first();must(p&&(p.owner_id===member.id||member.role==='admin'),404,'not_found');
 const r=await st(env,'UPDATE photos SET pending_delete=1 WHERE id=? AND NOT EXISTS(SELECT 1 FROM post_photos WHERE photo_id=?) RETURNING id',id,id).first();
 must(r,409,'photo_in_use');
 try{await purge(env,[id]);}catch{return json({ok:true,purgePending:true},202);}
 return json({ok:true});
}
async function exportEntries(env){
 const rows=await all(env,'SELECT * FROM posts ORDER BY created_at,id');
 const photos=await all(env,picQuery+' ORDER BY l.post_id,l.position'),by=new Map(rows.map(r=>[r.id,[]])),files=[];
 for(const p of photos){
  if(!by.has(p.post_id)) continue;
  const path='images/'+p.id+'.'+p.ext;
  files.push({id:p.id,path,bytes:p.bytes,read:async()=>{const object=await env.PHOTOS.get(p.id);if(!object)throw Error('missing export photo');return object.body;}});
  by.get(p.post_id).push({id:p.id,alt:p.alt,path,mime:p.mime,bytes:p.bytes});
 }
 const stamp=now();
 const manifest={schemaVersion:1,exportedAt:stamp,posts:rows.map(r=>({...asPost(r,[],'',true),photos:by.get(r.id)}))};
 return {stamp,manifest,files};
}
async function exportAll(env){
 const {stamp,manifest,files}=await exportEntries(env),data=new TextEncoder().encode(JSON.stringify(manifest,null,2));
 // Free Workers have limited subrequests and CPU per invocation. Larger exports
 // use the same manifest and one protected request per photo, zipped by the client.
 must(files.length<=35&&files.reduce((n,f)=>n+f.bytes,0)<=2000000,413,'export_use_browser');
 return new Response(zipStream([{path:'posts.json',bytes:data.length,read:async()=>[data]},...files]),{headers:{...headers,'Content-Type':'application/zip','Content-Disposition':'attachment; filename="neg-posts-'+stamp.slice(0,10)+'.zip"'}});
}
const read=m=>m==='GET'||m==='HEAD';
async function serve(req,env,ctx){
 const u=new URL(req.url),path=u.pathname,method=req.method;
 if(path==='/api/posts'&&method==='GET'){
  const section=u.searchParams.get('section');must(sections.includes(section),400,'invalid_section');
  const offsetParam=u.searchParams.get('offset')||'0';must(/^\d{1,6}$/.test(offsetParam),400,'invalid_offset');
  const tag=u.searchParams.get('bond');
  const mask=tag===null?null:Number(tag);
  must(tag===null||(section==='bonds'&&/^\d{1,2}$/.test(tag)&&bondMasks.has(mask)),400,'invalid_bond');
  const where=mask===null?'':' AND bond_mask=?';
  const params=mask===null?[section,Number(offsetParam)]:[section,mask,Number(offsetParam)];
  const rows=await all(env,"SELECT * FROM posts WHERE section=? AND status='published'"+where+" ORDER BY published_at DESC,id DESC LIMIT 26 OFFSET ?",...params);
  return json({posts:await withPics(env,rows.slice(0,25),u.origin,false),nextOffset:rows.length===26?Number(offsetParam)+25:null});
 }
 const pubPhoto=path.match(/^\/media\/([^/]+)$/);
 if(pubPhoto&&idOK(pubPhoto[1])&&read(method))return media(env,pubPhoto[1],null,method==='HEAD');
 if(String(env.FEED_ONLY)==='1')throw new Fail(404,'not_found');
 const panel=path==='/admin'||path.startsWith('/admin/'),api=path.startsWith('/api/admin/');
 must(panel||api,404,'not_found');
 const member=await verifyMember(req,env,ctx);must(member,403,'forbidden');
 if(panel){
  must(read(method)&&env.ASSETS,404,'not_found');
  if(path==='/admin')return Response.redirect(new URL('/admin/',u),302);
  const asset=await env.ASSETS.fetch(req),h=new Headers(asset.headers);
  for(const [k,v] of Object.entries(headers))h.set(k,v);
  h.set('X-Frame-Options','DENY');h.set('Referrer-Policy','no-referrer');
  return new Response(asset.body,{status:asset.status,headers:h});
 }
 if(!read(method))must(req.headers.get('Origin')===u.origin,403,'invalid_origin');
 if(path==='/api/admin/me'&&method==='GET')return json({member});
 if(path==='/api/admin/posts'){
  if(method==='POST')return savePost(req,env,member,null,u.origin);
  if(method==='GET'){
   const offsetParam=u.searchParams.get('offset')||'0';must(/^\d{1,6}$/.test(offsetParam),400,'invalid_offset');
   const offset=Number(offsetParam);
   const rows=member.role==='admin'?await all(env,'SELECT * FROM posts ORDER BY updated_at DESC,id DESC LIMIT 101 OFFSET ?',offset):await all(env,'SELECT * FROM posts WHERE author_id=? ORDER BY updated_at DESC,id DESC LIMIT 101 OFFSET ?',member.id,offset);
   return json({posts:await withPics(env,rows.slice(0,100),u.origin,true),nextOffset:rows.length===101?offset+100:null});
  }
 }
 const post=path.match(/^\/api\/admin\/posts\/([^/]+)$/);
 if(post&&idOK(post[1])){
  if(method==='PUT')return savePost(req,env,member,post[1],u.origin);
  if(method==='DELETE')return deletePost(req,env,post[1],member);
 }
 if(path==='/api/admin/photos'&&method==='POST')return upload(req,env,member,u.origin);
 const photo=path.match(/^\/api\/admin\/photos\/([^/]+)$/);
 if(photo&&idOK(photo[1])){
  if(read(method))return media(env,photo[1],member,method==='HEAD');
  if(method==='DELETE')return deletePhoto(env,photo[1],member);
 }
 if(path==='/api/admin/usage'&&method==='GET'){
  const q=await st(env,'SELECT bytes FROM storage_quota WHERE id=1').first();
  return json({bytes:q?.bytes||0,warningBytes:2500000000,limitBytes:3000000000});
 }
 if((path==='/api/admin/export'||path==='/api/admin/export-manifest')&&method==='GET'){
  must(member.role==='admin',403,'forbidden');
  if(path.endsWith('-manifest'))return json((await exportEntries(env)).manifest);
  return exportAll(env);
 }
 throw new Fail(404,'not_found');
}
const worker = {async fetch(req,env,ctx){
 const u=new URL(req.url),pub=u.pathname==='/api/posts'||u.pathname.startsWith('/media/');let out;
 try{out=await serve(req,env,ctx);}catch(e){out=e instanceof Fail?json({error:e.message},e.status):json({error:'server_error'},500);if(!(e instanceof Fail))console.error(e);}
 if(!pub)return out;
 const h=new Headers(out.headers);h.set('Vary','Origin');
 const allowed=env.PUBLIC_ORIGIN||'https://watermelon-2026.github.io';
 if(req.headers.get('Origin')===allowed)h.set('Access-Control-Allow-Origin',allowed);
 return new Response(out.body,{status:out.status,headers:h});
}};
export default {fetch(req,env){return worker.fetch(req,{DB:env.DB,PHOTOS:env.PHOTOS,FEED_ONLY:'1',PUBLIC_ORIGIN:'https://watermelon-2026.github.io'});}};

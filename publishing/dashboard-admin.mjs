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
  const rows=await all(env,"SELECT * FROM posts WHERE section=? AND status='published' ORDER BY published_at DESC,id DESC LIMIT 26 OFFSET ?",section,Number(offsetParam));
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

const assetFiles = {"/admin/app.js":["text/javascript; charset=UTF-8","const $ = id => document.getElementById(id);\nconst label = { events:'线下活动', bonds:'NEG 的羁绊', draft:'草稿', published:'已发布', withdrawn:'已撤回' };\nconst sectionParam = new URLSearchParams(location.search).get('section');\nconst fixedSection = sectionParam === 'events' || sectionParam === 'bonds' ? sectionParam : '';\nconst MAX_PHOTOS = 8;\nconst TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);\nconst fields = ['section','event-date','title','body','bond-mask'];\nconst bondLabels={3:'超·妍',5:'超·宁',9:'超·韬',6:'妍·宁',10:'妍·韬',12:'宁·韬',7:'超·妍·宁',11:'超·妍·韬',13:'超·宁·韬',14:'妍·宁·韬',15:'NEG（四人）'};\nlet member, posts = [], post = null, photos = [], busy = false, dirty = false;\n\nfunction node(tag, text, classes) {\n  const el = document.createElement(tag);\n  if (text != null) el.textContent = text;\n  if (classes) el.className = classes;\n  return el;\n}\nfunction status(text = '', error = false, target = 'action-status') {\n  const el = $(target);\n  el.textContent = text;\n  el.classList.toggle('error', error);\n}\nasync function api(url, opts = {}) {\n  const {body, ...rest} = opts;\n  const isJSON = body != null && !(body instanceof FormData);\n  const response = await fetch(url, {\n    ...rest, credentials: 'same-origin', cache: 'no-store',\n    headers: { Accept:'application/json', ...(isJSON ? {'Content-Type':'application/json'} : {}) },\n    body: isJSON ? JSON.stringify(body) : body\n  });\n  if (response.redirected || response.status === 401) throw new Error('登录已过期，请刷新页面后重新验证。');\n  if (response.status === 403) throw new Error('当前账号没有该操作的权限。');\n  if (!response.ok) {\n    if (response.status === 507) throw new Error('图片已达到发布台的存储上限。请先清理图片或导出备份。');\n    if (response.status === 413) throw new Error('照片太大，请缩小后再试。');\n    if (response.status === 409) throw new Error('内容已变更或照片不属于这条帖子，请刷新后再试。');\n    if (response.status === 404) throw new Error('没有找到这条内容，可能已经被删除。');\n    if (response.status === 400 || response.status === 422) {\n      const error = await response.json().catch(() => ({}));\n      if (error?.error === 'bond_required') throw new Error('请先选择一个羁绊组合再发布。');\n      throw new Error('有字段不符合要求，请检查标题、正文和照片。');\n    }\n    throw new Error('暂时无法完成操作，请稍后重试。');\n  }\n  if (response.status === 204) return null;\n  if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('服务未返回预期结果，请刷新后再试。');\n  return response.json();\n}\nfunction mediaPath(id) {\n  if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(id)) return null;\n  return '/api/admin/photos/' + encodeURIComponent(id);\n}\nfunction dateText(date) {\n  if (!date) return '';\n  const parsed = new Date(date);\n  return Number.isNaN(parsed.valueOf()) ? '' : new Intl.DateTimeFormat('zh-CN',{ timeZone:'Asia/Shanghai',year:'numeric',month:'numeric',day:'numeric' }).format(parsed);\n}\nfunction list() {\n  const section = fixedSection || $('filter-section').value, filterStatus = $('filter-status').value;\n  const filtered = posts.filter(p => (section === 'all' || p.section === section) && (filterStatus === 'all' || p.status === filterStatus));\n  $('empty').hidden = filtered.length > 0;\n  const items = filtered.map(p => {\n    const li = node('li'), b = node('button');\n    b.type = 'button';\n    if (p.id === post?.id) b.setAttribute('aria-current','true');\n    b.append(node('span',p.title || '未命名帖子','post-title'),node('span',[label[p.section],bondLabels[p.bondMask],label[p.status],p.author?.name,dateText(p.updatedAt)].filter(Boolean).join(' · '),'post-meta'));\n    b.disabled = busy;\n    b.addEventListener('click', () => switchTo(p));\n    li.append(b);\n    return li;\n  });\n  $('post-list').replaceChildren(...items);\n}\nfunction renderPhotos() {\n  $('photo-input').disabled = busy || photos.length >= MAX_PHOTOS;\n  $('photos').replaceChildren(...photos.map((photo, index) => {\n    const li = node('li',null,'photo-row'), img = node('img'), altLabel = node('label','照片说明（可选）');\n    img.src = photo.local || mediaPath(photo.id) || '';\n    img.alt = '';\n    const alt = node('input');\n    alt.type='text';\n    alt.value=photo.alt||'';\n    alt.maxLength=180;\n    alt.disabled=busy;\n    alt.addEventListener('input',() => { photo.alt = alt.value; dirty = true; });\n    altLabel.append(alt);\n    const remove = node('button','移除');\n    remove.type='button'; remove.disabled=busy; remove.setAttribute('aria-label',`移除第 ${index + 1} 张照片`);\n    remove.addEventListener('click',() => {\n      if (photo.local) URL.revokeObjectURL(photo.local);\n      photos.splice(index,1); dirty=true; renderPhotos(); $('photo-input').focus();\n    });\n    li.append(img,altLabel,remove);\n    return li;\n  }));\n}\nfunction syncControls() {\n  $('date-label').hidden = $('section').value !== 'events';\n  $('bond-label').hidden = $('section').value !== 'bonds';\n  $('form-context').hidden = fixedSection === 'bonds';\n  $('current-status').textContent = post ? label[post.status] || post.status : '未保存';\n  $('withdraw').hidden = post?.status !== 'published';\n  $('delete').hidden = !post;\n  $('draft').hidden = post?.status === 'published';\n  $('publish').textContent = post?.status === 'published' ? '更新发布' : '发布';\n  for (const id of ['new-post','filter-section','filter-status','preview','draft','publish','withdraw','delete',...fields]) $(id).disabled = busy;\n}\nfunction switchTo(p, focus = true) {\n  if (busy || (dirty && !confirm('还没保存这次修改。确定切换帖子？'))) return;\n  setPost(p,focus);\n}\nfunction setPost(p, focus = false) {\n  for (const photo of photos) if (photo.local) URL.revokeObjectURL(photo.local);\n  post = p;\n  photos = p?.photos?.map(({id,alt}) => ({id,alt})) || [];\n  $('section').value = fixedSection || p?.section || ($('filter-section').value !== 'all' ? $('filter-section').value : 'events');\n  $('event-date').value = p?.eventDate?.slice(0,10) || '';\n  $('bond-mask').value = bondLabels[p?.bondMask] ? String(p.bondMask) : '';\n  $('title').value = p?.title || '';\n  $('body').value = p?.body || '';\n  $('editor-title').textContent = p ? '编辑帖子' : '新帖子';\n  $('photo-input').value = '';\n  dirty = false;\n  status(); list(); syncControls(); renderPhotos();\n  if (focus) $('title').focus();\n}\n$('filter-section').addEventListener('change',list);\n$('filter-status').addEventListener('change',list);\n$('new-post').addEventListener('click', () => switchTo(null));\nfor (const id of fields) $(id).addEventListener('input', () => { dirty=true; if (id === 'section') syncControls(); });\n$('photo-input').addEventListener('change',event => {\n  const files=Array.from(event.target.files);\n  const supported=files.filter(f=>TYPES.has(f.type)&&f.size>0&&f.size<=25*1024*1024);\n  const fit=supported.slice(0,MAX_PHOTOS-photos.length);\n  if(fit.length) { photos.push(...fit.map(file=>({file, local:URL.createObjectURL(file), alt:''}))); dirty=true; }\n  status(fit.length===files.length ? '' : '每篇最多 8 张，只接受 25 MB 以下的 JPG、PNG、WebP。',fit.length!==files.length);\n  event.target.value='';\n  renderPhotos();\n});\nfunction draftInput(targetStatus) {\n  return { section:$('section').value, title:$('title').value.trim(), body:$('body').value.trim(), eventDate:$('section').value==='events' ? $('event-date').value || null : null, bondMask:$('section').value==='bonds' && $('bond-mask').value ? Number($('bond-mask').value) : null, status:targetStatus };\n}\nasync function optimized(file) {\n  if (file.size <= 900 * 1024) return file;\n  const url = URL.createObjectURL(file);\n  try {\n    const image = new Image();\n    image.src=url;\n    await image.decode();\n    const ratio = Math.min(1, 1920 / Math.max(image.naturalWidth,image.naturalHeight));\n    const canvas = document.createElement('canvas');\n    canvas.width=Math.round(image.naturalWidth*ratio);\n    canvas.height=Math.round(image.naturalHeight*ratio);\n    const ctx=canvas.getContext('2d');\n    if (!ctx) return file;\n    ctx.drawImage(image,0,0,canvas.width,canvas.height);\n    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.86));\n    return blob?.type === 'image/webp' && blob.size < file.size ? new File([blob],'photo.webp',{type:blob.type}) : file;\n  } catch { return file; }\n  finally { URL.revokeObjectURL(url); }\n}\nfunction validate(input) {\n  if (!input.title) { status('请先写标题。',true); $('title').focus(); return false; }\n  if (input.status === 'published' && input.section === 'bonds' && !bondLabels[input.bondMask]) { status('请先选择一个羁绊组合再发布。',true); $('bond-mask').focus(); return false; }\n  if (input.status === 'published' && !input.body && photos.length === 0) { status('正文和照片至少有一项，才能发布。',true); $('body').focus(); return false; }\n  return true;\n}\nfunction setBusy(value) { busy=value; $('post-form').setAttribute('aria-busy',String(busy)); syncControls(); list(); renderPhotos(); }\nasync function persist(targetStatus, previousOnly = false) {\n  if (busy) return;\n  const input = previousOnly && post ? {section:post.section,title:post.title,body:post.body,eventDate:post.eventDate||null,bondMask:post.bondMask??null,status:targetStatus} : draftInput(targetStatus);\n  if (!validate(input)) return;\n  if (targetStatus==='published' && post?.status!=='published' && !confirm('发布后会出现在官网，确认发布？')) return;\n  if (targetStatus==='withdrawn' && !confirm('撤回后访客将看不到这条帖子，仍可重新编辑和发布。确定撤回？')) return;\n  const selected = previousOnly ? (post?.photos || []) : photos;\n  let success=false;\n  setBusy(true);\n  try {\n    for (const [index, photo] of selected.entries()) {\n      if (photo.id) continue;\n      status(`正在上传照片 ${index + 1}/${selected.length}…`);\n      const data=new FormData();\n      const file = await optimized(photo.file);\n      if (file.size > 4 * 1024 * 1024) throw new Error(`第 ${index + 1} 张照片处理后仍大于 4 MB，请缩小后再试。`);\n      data.append('file',file);\n      const uploaded=await api('/api/admin/photos',{method:'POST',body:data});\n      if (!mediaPath(uploaded?.photo?.id)) throw new Error('上传失败，服务没有返回有效的照片编号。');\n      photo.id=uploaded.photo.id;\n    }\n    status('正在保存…');\n    const out=await api('/api/admin/posts'+(post ? '/'+encodeURIComponent(post.id) : ''),{method:post?'PUT':'POST',body:{...input,photos:selected.map(({id,alt})=>({id,alt:alt?.trim() || ''}))}});\n    if (!out?.post?.id) throw new Error('服务未确认保存，请刷新列表检查。');\n    posts=[out.post,...posts.filter(p=>p.id!==out.post.id)];\n    setPost(out.post);\n    success=true;\n    void checkUsage();\n    status(out.purgePending?'已保存，旧图已隐藏，文件还需清理。':targetStatus==='published'?'已发布到官网。':targetStatus==='withdrawn'?'已撤回，官网不再展示。':'草稿已保存。');\n  } catch(error) { status(error.message,true); }\n  finally { if(!success) dirty=true; setBusy(false); }\n}\n$('post-form').addEventListener('submit',event=>{event.preventDefault(); void persist('published');});\n$('draft').addEventListener('click',()=>void persist('draft'));\n$('withdraw').addEventListener('click',()=>{\n  if (dirty && !confirm('撤回不会保存当前未提交的修改。仍然继续？')) return;\n  void persist('withdrawn',true);\n});\n$('delete').addEventListener('click',async()=>{\n  if (!post || busy || !confirm('确定彻底删除这条帖子？正文和这条帖子独有的照片都将被移除。')) return;\n  const id=post.id;\n  setBusy(true);\n  try {\n    const result=await api('/api/admin/posts/'+encodeURIComponent(id),{method:'DELETE',body:{confirm:true}});\n    posts=posts.filter(p=>p.id!==id);\n    setPost(null);\n    status(result?.purgePending?'帖子已移除，旧图已隐藏，文件还需清理。':'已删除。');\n    void checkUsage();\n  } catch(error) { status(error.message,true); }\n  finally { setBusy(false); }\n});\n$('preview').addEventListener('click',()=>{\n  const input=draftInput('draft'), article=$('preview-content');\n  article.replaceChildren(node('p',[label[input.section],bondLabels[input.bondMask],post?.author?.name || member.name,dateText(input.eventDate)].filter(Boolean).join(' · '),'preview-meta'),node('h2',input.title || '未填写标题'),node('div',input.body,'body'));\n  for(const photo of photos) {\n    const path=photo.local||mediaPath(photo.id);\n    if(!path)continue;\n    const figure=node('figure'), img=node('img');\n    img.src=path; img.alt=photo.alt||'';\n    figure.append(img);\n    if(photo.alt) figure.append(node('figcaption',photo.alt));\n    article.append(figure);\n  }\n  $('preview-dialog').showModal();\n  $('close-preview').focus();\n});\n$('close-preview').addEventListener('click',()=>$('preview-dialog').close());\n$('preview-dialog').addEventListener('close',()=>$('preview').focus());\nwindow.addEventListener('beforeunload',event=>{if(dirty&&!busy){event.preventDefault();event.returnValue='';}});\nasync function checkUsage() {\n  try {const q=await api('/api/admin/usage');const warning=$('storage-warning');warning.hidden=q.bytes<q.warningBytes;warning.textContent=warning.hidden?'':'图片已超过 2.5 GB，接近 3 GB 上限。';} catch {}\n}\nasync function boot() {\n  try {\n    const [me, collection]=await Promise.all([api('/api/admin/me'),api('/api/admin/posts')]);\n    if (!me?.member?.id || !Array.isArray(collection?.posts)) throw new Error('成员资料暂不可用。');\n    member=me.member;\n    posts=collection.posts;\n    for(let cursor=collection.nextOffset;Number.isInteger(cursor);){const next=await api('/api/admin/posts?offset='+cursor);posts.push(...next.posts);cursor=next.nextOffset;}\n    $('who').textContent=member.name;\n    $('export').hidden=member.role!=='admin';\n    if (fixedSection) {\n      const workspace=$('workspace'), editor=$('editor');\n      workspace.dataset.section=fixedSection;\n      workspace.prepend(editor);\n      $('studio-title').textContent=label[fixedSection]+' · 成员发布';\n      $('studio-caption').textContent='此入口只在「'+label[fixedSection]+'」发布。草稿只有你和管理员可见。';\n      $('brand-home').href+=fixedSection==='events'?'#edu':'#bonds';\n      for(const id of ['section-label','filter-section-label','filter-section']) $(id).hidden=true;\n    }\n    setPost(null);\n    $('workspace').hidden=false;\n    void checkUsage();\n    status('',false,'loadStatus');\n  } catch(error) {\n    status(error.message||'加载失败。',true,'loadStatus');\n    const refresh=node('button','重新加载');\n    refresh.type='button';refresh.addEventListener('click',()=>location.reload());$('loadStatus').append(' ',refresh);\n  }\n}\nvoid boot();\n"],"/admin/export.js":["text/javascript; charset=UTF-8","import {zipStream} from './zip.js';\n\nconst button=document.getElementById('export-link');\nconst status=document.getElementById('export-status');\nconst report=(message,error=false)=>{status.textContent=message;status.classList.toggle('error',error);};\nasync function privateFetch(url){\n const r=await fetch(url,{credentials:'same-origin',cache:'no-store'});\n if(!r.ok||r.redirected)throw new Error('读取备份失败，请确认登录有效后重试。');\n return r;\n}\nbutton.addEventListener('click',async()=>{\n button.disabled=true;\n let handle;\n try{\n  if(typeof window.showSaveFilePicker==='function'){\n   handle=await window.showSaveFilePicker({suggestedName:'neg-posts.zip',types:[{description:'ZIP',accept:{'application/zip':['.zip']}}]});\n  }\n  report('正在整理帖子和照片…');\n  const manifest=await (await privateFetch('/api/admin/export-manifest')).json();\n  if(!Array.isArray(manifest.posts))throw new Error('备份格式有误。');\n  const photos=new Map();\n  for(const post of manifest.posts)for(const p of post.photos??[]){\n   if(!p||!/^images\\/[0-9a-f-]{36}\\.(jpg|png|webp|avif)$/.test(p.path)||!p.path.startsWith('images/'+p.id+'.')||!Number.isSafeInteger(p.bytes)||p.bytes<1)throw new Error('备份包含无效的图片记录。');\n   photos.set(p.path,p);\n  }\n  if(!handle&&[...photos.values()].reduce((n,p)=>n+p.bytes,0)>128*1024*1024){\n   throw new Error('此备份超过 128 MB，请用电脑 Chrome 或 Edge 导出并直接保存到磁盘。');\n  }\n  const data=new TextEncoder().encode(JSON.stringify(manifest,null,2));\n  let completed=0;\n  const entries=[{path:'posts.json',bytes:data.length,read:async()=>[data]},...[...photos.values()].map(p=>({\n    path:p.path,bytes:p.bytes,\n    read:async()=>{\n     const res=await privateFetch('/api/admin/photos/'+encodeURIComponent(p.id));\n     if(!res.headers.get('Content-Type')?.startsWith('image/')||!res.body)throw new Error('有图片无法读取，请重新导出。');\n     completed++;report('正在读取照片 '+completed+' / '+photos.size);\n     return res.body;\n    }\n   }))];\n  const zip=zipStream(entries);\n  if(handle){const target=await handle.createWritable();await zip.pipeTo(target);}\n  else{\n   const blob=await new Response(zip,{headers:{'Content-Type':'application/zip'}}).blob(), url=URL.createObjectURL(blob),a=document.createElement('a');\n   a.href=url;a.download='neg-posts.zip';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60_000);\n  }\n  report('导出完成。ZIP 包括帖子 JSON 和 '+photos.size+' 张照片。');\n }catch(error){if(error.name==='AbortError')report('已取消导出。');else report(error.message||'导出失败，请稍后再试。',true);}\n finally{button.disabled=false;}\n});\n"],"/admin/":["text/html; charset=UTF-8","<!doctype html>\n<html lang=\"zh-CN\">\n<head>\n<meta charset=\"UTF-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<meta name=\"robots\" content=\"noindex,nofollow\">\n<title>成员发布台 · 新时代集团</title>\n<link rel=\"stylesheet\" href=\"./styles.css\">\n<script type=\"module\" src=\"./app.js\"></script>\n<script type=\"module\" src=\"./export.js\"></script>\n</head>\n<body>\n<header class=\"top\"><div class=\"shell top-inner\">\n<a id=\"brand-home\" class=\"brand\" href=\"https://watermelon-2026.github.io/new-era-group/\" aria-label=\"返回新时代集团官网\"><span class=\"monogram\" aria-hidden=\"true\">NEG</span><span>新时代集团<small>成员发布台</small></span></a>\n<div class=\"account\"><span id=\"who\"></span><a href=\"/cdn-cgi/access/logout\">退出</a></div>\n</div></header>\n<main class=\"shell\">\n<section class=\"intro\"><span class=\"kicker\">NEG STUDIO / 成员空间</span><h1 id=\"studio-title\">把故事留下。</h1><p id=\"studio-caption\">写下线下活动和属于 NEG 的羁绊。草稿只有你和管理员可见。</p></section>\n<p id=\"loadStatus\" class=\"message\" role=\"status\">正在读取成员资料和帖子…</p>\n<div id=\"workspace\" class=\"workspace\" hidden>\n<section class=\"library\" aria-labelledby=\"library-title\">\n  <p id=\"storage-warning\" class=\"message\" role=\"status\" hidden></p>\n  <div class=\"heading\"><h2 id=\"library-title\">帖子</h2><button id=\"new-post\" type=\"button\" class=\"primary\">＋ 新建</button></div>\n  <div class=\"filters\"><label for=\"filter-section\" id=\"filter-section-label\">栏目</label><select id=\"filter-section\"><option value=\"all\">全部栏目</option><option value=\"events\">线下活动</option><option value=\"bonds\">NEG 的羁绊</option></select><label for=\"filter-status\">状态</label><select id=\"filter-status\"><option value=\"all\">全部状态</option><option value=\"draft\">草稿</option><option value=\"published\">已发布</option><option value=\"withdrawn\">已撤回</option></select></div>\n  <ul id=\"post-list\" class=\"posts\"></ul>\n  <p id=\"empty\" class=\"empty\">这里还没有帖子。</p>\n  <div id=\"export\" class=\"export\" hidden><h3>迁移与备份</h3><p>导出两栏的帖子 JSON 和照片，含草稿与图文对应关系。</p><button id=\"export-link\" type=\"button\">导出全部（ZIP）</button><p id=\"export-status\" class=\"message\" role=\"status\"></p></div>\n</section>\n<section class=\"editor\" id=\"editor\" aria-labelledby=\"editor-title\">\n  <div class=\"heading\"><h2 id=\"editor-title\">新帖子</h2><span class=\"status-chip\" id=\"current-status\">未保存</span></div>\n  <form id=\"post-form\" novalidate>\n    <div class=\"form-row\" id=\"form-context\"><label id=\"section-label\">栏目<select id=\"section\" required><option value=\"events\">线下活动</option><option value=\"bonds\">NEG 的羁绊</option></select></label><label id=\"date-label\">活动日期 <small>可选</small><input type=\"date\" id=\"event-date\"></label></div>\n    <label id=\"bond-label\" hidden>羁绊组合 <small>发布时必选</small><select id=\"bond-mask\"><option value=\"\">请选择组合</option><optgroup label=\"两人羁绊\"><option value=\"3\">超·妍</option><option value=\"5\">超·宁</option><option value=\"9\">超·韬</option><option value=\"6\">妍·宁</option><option value=\"10\">妍·韬</option><option value=\"12\">宁·韬</option></optgroup><optgroup label=\"三人羁绊\"><option value=\"7\">超·妍·宁</option><option value=\"11\">超·妍·韬</option><option value=\"13\">超·宁·韬</option><option value=\"14\">妍·宁·韬</option></optgroup><optgroup label=\"四人羁绊\"><option value=\"15\">NEG（四人）</option></optgroup></select></label>\n    <label>标题<input type=\"text\" id=\"title\" maxlength=\"120\" required placeholder=\"给这条动态起个名字\"></label>\n    <label>正文<textarea id=\"body\" maxlength=\"5000\" rows=\"8\" required placeholder=\"写下发生了什么，或者你想留住的片段。\"></textarea></label>\n    <fieldset id=\"photo-field\"><legend>照片</legend>\n      <p id=\"photo-note\" class=\"hint\">支持 JPG、PNG、WebP。大图会缩小为适合网页展示的版本；请留好原片。</p>\n      <label class=\"upload\" for=\"photo-input\">＋ 添加照片</label><input id=\"photo-input\" class=\"visually-hidden\" type=\"file\" multiple accept=\"image/jpeg,image/png,image/webp\" aria-describedby=\"photo-note\">\n      <ul id=\"photos\" class=\"photos\"></ul>\n    </fieldset>\n    <p id=\"action-status\" class=\"message\" role=\"status\" aria-live=\"polite\"></p>\n    <div class=\"actions\">\n      <button type=\"button\" id=\"preview\">预览</button>\n      <button type=\"button\" id=\"draft\">保存草稿</button>\n      <button type=\"submit\" id=\"publish\" class=\"primary\">发布</button>\n      <button type=\"button\" id=\"withdraw\" hidden>撤回</button>\n      <button type=\"button\" id=\"delete\" class=\"danger\" hidden>彻底删除</button>\n    </div>\n  </form>\n</section>\n</div>\n</main>\n<dialog id=\"preview-dialog\" aria-labelledby=\"preview-title\"><div class=\"dialog-head\"><span class=\"kicker\" id=\"preview-title\">发布预览 · 仅你可见</span><button type=\"button\" id=\"close-preview\">关闭</button></div><article id=\"preview-content\"></article></dialog>\n</body>\n</html>\n"],"/admin/styles.css":["text/css; charset=UTF-8",":root{color-scheme:light;--ink:#172823;--muted:#4f6860;--paper:#fff;--wash:#f3f6f1;--line:#d6e0d8;--accent:#1a634d;--danger:#9b302a;font-family:Inter,\"PingFang SC\",\"Microsoft YaHei\",system-ui,sans-serif}\n*{box-sizing:border-box}body{margin:0;color:var(--ink);background:var(--wash)}[hidden]{display:none!important}a{color:var(--accent)}button,select,input,textarea{font:inherit}button,a,input,select,textarea{outline-offset:3px}button{cursor:pointer}button:disabled{cursor:wait;opacity:.6}a,button{touch-action:manipulation}.shell{width:min(1160px,calc(100% - 2rem));margin:auto}.top{background:var(--paper);border-bottom:1px solid var(--line)}.top-inner{display:flex;justify-content:space-between;align-items:center;min-height:72px;gap:1rem}.brand{text-decoration:none;color:var(--ink);font-weight:750;display:flex;align-items:center;gap:.75rem}.brand small{display:block;color:var(--muted);font-weight:550}.monogram{background:var(--ink);color:#f0fbd6;padding:.55rem .55rem;border-radius:.42rem;letter-spacing:-.05em;font-weight:900}.account{display:flex;align-items:center;gap:.75rem;font-size:.875rem}.account a{padding:.7rem .2rem}.intro{padding:2.7rem 0 1.9rem}.kicker{color:var(--accent);font-size:.76rem;font-weight:800;letter-spacing:.12em}.intro h1{font-size:clamp(2.15rem,4vw,3.7rem);letter-spacing:-.07em;margin:.25rem 0 .4rem;line-height:1.1}.intro p{color:var(--muted);line-height:1.6;margin:0}.workspace{display:grid;gap:1rem;align-items:start;padding-bottom:2rem}.library,.editor{background:var(--paper);border:1px solid var(--line);border-radius:1.15rem;padding:1rem;min-width:0}.heading{display:flex;align-items:center;justify-content:space-between;gap:.5rem;margin-bottom:1rem}.heading h2{font-size:1.35rem;letter-spacing:-.035em;margin:0}.heading button{flex:none}.filters{display:grid;grid-template-columns:1fr 1fr;gap:.5rem}.filters label{grid-row:1;font-size:.82rem;color:var(--muted)}.filters select{grid-row:2;min-width:0}.posts,.photos{list-style:none;padding:0;margin:1rem 0 0}.posts{display:grid;gap:.45rem}.posts li button{width:100%;text-align:left;overflow-wrap:anywhere}.posts li button[aria-current=true]{border-color:var(--accent);background:#edf7f1}.post-title{display:block;font-weight:700}.post-meta{color:var(--muted);font-size:.82rem;display:block;margin-top:.25rem}.empty,.hint,.export p{color:var(--muted);line-height:1.55;font-size:.9rem}.export{border-top:1px solid var(--line);margin-top:1rem;padding-top:.2rem}.export h3{margin-bottom:.1rem;font-size:1rem}.export p{margin-top:.35rem}.export a{display:inline-flex;min-height:44px;align-items:center}.editor form{display:grid;gap:.9rem}.editor label{display:grid;gap:.35rem;font-weight:650;font-size:.92rem}.editor label small{font-weight:500;color:var(--muted);display:inline}.form-row{display:grid;gap:.85rem;grid-template-columns:1fr 1fr}.form-row>*{min-width:0}.form-row label{display:block}.form-row :is(select,input){display:block;width:100%;margin-top:.35rem}.form-row input{min-width:0}input,select,textarea,button{border:1px solid var(--line);background:white;color:var(--ink);border-radius:.6rem;padding:.62rem .75rem;min-height:44px}select,input,textarea{font-size:16px}textarea{resize:vertical;line-height:1.55}button:hover:not(:disabled),.upload:hover{border-color:var(--accent)}button.primary{background:var(--accent);color:white;border-color:var(--accent);font-weight:700}button.primary:hover:not(:disabled){background:#144c3c}.danger{color:var(--danger)}fieldset{border:1px solid var(--line);border-radius:.75rem;min-width:0;margin:0;padding:.65rem;position:relative}legend{font-weight:700;padding:0 .3rem}.hint{margin:.1rem 0 .65rem}.editor .upload{display:inline-flex;align-items:center;min-height:44px;padding:.5rem .7rem;cursor:pointer;border:1px solid var(--line);border-radius:.6rem}.visually-hidden{position:absolute;width:1px;height:1px;padding:0;min-height:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}.upload:has(+input:focus-visible){outline:2px solid var(--accent);outline-offset:3px}.photos{display:grid;gap:.65rem}.photo-row{display:grid;grid-template-columns:62px 1fr auto;align-items:center;gap:.45rem}.photo-row img{width:62px;height:62px;object-fit:cover;border-radius:.4rem}.photo-row label{min-width:0}.photo-row input{width:100%;min-width:0}.photo-row button{padding-inline:.55rem}.actions{display:flex;flex-wrap:wrap;gap:.45rem}.status-chip{background:#eef4ee;border-radius:4rem;color:var(--muted);padding:.35rem .6rem;font-size:.8rem}.message{margin:0;min-height:1.2em;color:var(--muted);font-size:.9rem}.message:empty{min-height:0}.message.error{color:var(--danger)}#loadStatus{padding-bottom:.65rem}#loadStatus:empty{display:none}.editor{scroll-margin-top:1rem}dialog{width:min(650px,calc(100% - 1.5rem));max-height:90dvh;border:1px solid var(--line);color:var(--ink);border-radius:1rem;padding:1.1rem}dialog::backdrop{background:#11201caa}.dialog-head{display:flex;align-items:center;justify-content:space-between;gap:.5rem}.preview-meta{color:var(--muted);font-size:.9rem}#preview-content h2{overflow-wrap:anywhere;line-height:1.28}#preview-content .body{white-space:pre-wrap;line-height:1.65;overflow-wrap:anywhere}#preview-content figure{margin:1rem 0}#preview-content img{max-width:100%;max-height:65vh;object-fit:contain;border-radius:.6rem}figcaption{color:var(--muted);font-size:.87rem}\n@media(min-width:760px){.workspace{grid-template-columns:minmax(245px, .85fr) minmax(0,1.75fr)}.library,.editor{padding:1.35rem}.intro{padding-top:3.45rem}}\n@media(max-width:359px){.form-row{grid-template-columns:1fr}.photo-row{grid-template-columns:52px minmax(0,1fr)}.photo-row img{width:52px;height:52px}.photo-row button{grid-column:2;justify-self:start}.account{gap:.35rem}}\n\n.workspace[data-section] .filters{grid-template-columns:minmax(0,1fr)}\n.workspace[data-section=events] .form-row{grid-template-columns:minmax(0,1fr)}\n@media(min-width:760px){.workspace[data-section] .editor{grid-column:2;grid-row:1}.workspace[data-section] .library{grid-column:1;grid-row:1}}\n"],"/admin/zip.js":["text/javascript; charset=UTF-8","const enc=new TextEncoder(), flags=0x0808;\nconst table=Uint32Array.from({length:256},(_,i)=>{for(let k=0;k<8;k++)i=(i>>>1)^(i&1?0xedb88320:0);return i>>>0;});\nfunction head(n,signature){const b=new Uint8Array(n),d=new DataView(b.buffer);d.setUint32(0,signature,true);return {b,w:(p,v)=>d.setUint16(p,v,true),l:(p,v)=>d.setUint32(p,v,true)};}\nasync function* zipParts(entries){\n let offset=0;const directory=[];\n for(const e of entries){\n  const name=enc.encode(e.path),at=offset,{b,w}=head(30,0x04034b50);\n  w(4,20);w(6,flags);w(12,0x21);w(26,name.length);yield b;yield name;offset+=b.length+name.length;\n  let crc=0xffffffff,size=0;\n  for await(const chunk of await e.read()){\n   for(const x of chunk)crc=(crc>>>8)^table[(crc^x)&255];\n   size+=chunk.byteLength;offset+=chunk.byteLength;yield chunk;\n  }\n  crc=(crc^0xffffffff)>>>0;\n  const desc=head(16,0x08074b50);desc.l(4,crc);desc.l(8,size);desc.l(12,size);\n  yield desc.b;offset+=16;directory.push({name,at,crc,size});\n }\n const start=offset;\n for(const {name,at,crc,size} of directory){\n  const {b,w,l}=head(46,0x02014b50);\n  w(4,20);w(6,20);w(8,flags);w(14,0x21);l(16,crc);l(20,size);l(24,size);w(28,name.length);l(42,at);\n  yield b;yield name;offset+=b.length+name.length;\n }\n const end=head(22,0x06054b50);end.w(8,directory.length);end.w(10,directory.length);end.l(12,offset-start);end.l(16,start);yield end.b;\n}\nexport function zipStream(entries){\n if(entries.length>65535||entries.reduce((n,e)=>n+e.bytes+1024,0)>0xffffffff)throw Error('ZIP exceeds size limit');\n const parts=zipParts(entries);\n return new ReadableStream({async pull(c){try{const {value,done}=await parts.next();if(done)c.close();else c.enqueue(value);}catch(e){c.error(e);}},async cancel(){await parts.return();}});\n}\n"]};
const ASSETS = { fetch(req) {
 const asset = assetFiles[new URL(req.url).pathname];
 return asset ? new Response(req.method === 'HEAD' ? null : asset[1], {headers:{'Content-Type':asset[0]}}) : new Response('Not found',{status:404});
}};
export default {fetch(req, env, ctx) {
 return worker.fetch(req,{DB:env.DB,PHOTOS:env.PHOTOS,ACCESS_ISSUER:env.ACCESS_ISSUER,ACCESS_AUD:env.ACCESS_AUD,MEMBERS_JSON:env.MEMBERS_JSON,ASSETS},ctx);
}};

var N=new Map,$=new TextDecoder("utf-8",{fatal:!0});function R(e){if(!/^[A-Za-z0-9_-]+$/.test(e))throw Error("invalid jwt encoding");return Uint8Array.from(atob(e.replace(/-/g,"+").replace(/_/g,"/").padEnd(Math.ceil(e.length/4)*4,"=")),t=>t.charCodeAt(0))}async function U(e,t){try{let n=e.headers.get("Cf-Access-Jwt-Assertion"),o=(t.ACCESS_ISSUER||"").replace(/\/$/,"");if(!n||n.length>1e4||!t.ACCESS_AUD||!/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(o))return null;let i=n.split(".");if(i.length!==3)return null;let[s,r,a]=i,l=JSON.parse($.decode(R(s))),p=JSON.parse($.decode(R(r))),f=Math.floor(Date.now()/1e3);if(l.alg!=="RS256"||typeof l.kid!="string"||p.iss!==o||!Array.isArray(p.aud)||!p.aud.includes(t.ACCESS_AUD)||!Number.isSafeInteger(p.exp)||p.exp<=f||!Number.isSafeInteger(p.iat)||p.iat>f+30||p.nbf!==void 0&&(!Number.isSafeInteger(p.nbf)||p.nbf>f+30)||typeof p.email!="string")return null;let d=N.get(o);if(!d||d.until<Date.now()||!d.keys.some(v=>v.kid===l.kid)&&Date.now()-d.fetched>3e4){let v=await fetch(o+"/cdn-cgi/access/certs",{redirect:"error",signal:AbortSignal.timeout(5e3)});if(!v.ok)return null;let A=await v.json();if(!Array.isArray(A.keys))return null;d={keys:A.keys,fetched:Date.now(),until:Date.now()+3e5},N.set(o,d)}let u=d.keys.find(v=>v.kid===l.kid&&v.kty==="RSA");if(!u)return null;let h=await crypto.subtle.importKey("jwk",u,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},!1,["verify"]);if(!await crypto.subtle.verify("RSASSA-PKCS1-v1_5",h,R(a),new TextEncoder().encode(s+"."+r)))return null;let E=JSON.parse(t.MEMBERS_JSON||"{}"),y=p.email.trim().toLowerCase();if(!Object.hasOwn(E,y))return null;let g=E[y];return!g||typeof g.id!="string"||typeof g.name!="string"||!["admin","member"].includes(g.role)?null:{id:g.id,name:g.name,role:g.role}}catch{return null}}var Z=new TextEncoder,z=2056,V=Uint32Array.from({length:256},(e,t)=>{for(let n=0;n<8;n++)t=t>>>1^(t&1?3988292384:0);return t>>>0});function S(e,t){let n=new Uint8Array(e),o=new DataView(n.buffer);return o.setUint32(0,t,!0),{b:n,w:(i,s)=>o.setUint16(i,s,!0),l:(i,s)=>o.setUint32(i,s,!0)}}async function*X(e){let t=0,n=[];for(let s of e){let r=Z.encode(s.path),a=t,{b:l,w:p}=S(30,67324752);p(4,20),p(6,z),p(12,33),p(26,r.length),yield l,yield r,t+=l.length+r.length;let f=4294967295,d=0;for await(let h of await s.read()){for(let E of h)f=f>>>8^V[(f^E)&255];d+=h.byteLength,t+=h.byteLength,yield h}f=(f^4294967295)>>>0;let u=S(16,134695760);u.l(4,f),u.l(8,d),u.l(12,d),yield u.b,t+=16,n.push({name:r,at:a,crc:f,size:d})}let o=t;for(let{name:s,at:r,crc:a,size:l}of n){let{b:p,w:f,l:d}=S(46,33639248);f(4,20),f(6,20),f(8,z),f(14,33),d(16,a),d(20,l),d(24,l),f(28,s.length),d(42,r),yield p,yield s,t+=p.length+s.length}let i=S(22,101010256);i.w(8,n.length),i.w(10,n.length),i.l(12,t-o),i.l(16,o),yield i.b}function I(e){if(e.length>65535||e.reduce((n,o)=>n+o.bytes+1024,0)>4294967295)throw Error("ZIP exceeds size limit");let t=X(e);return new ReadableStream({async pull(n){try{let{value:o,done:i}=await t.next();i?n.close():n.enqueue(o)}catch(o){n.error(o)}},async cancel(){await t.return()}})}var B=["events","bonds"],K=["draft","published","withdrawn"],T=e=>typeof e=="string"&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(e),C=()=>new Date().toISOString(),j=4*1024*1024,O={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"},w=class extends Error{constructor(t,n){super(n),this.status=t}};function c(e,t,n){if(!e)throw new w(t,n)}var b=(e,t=200)=>Response.json(e,{status:t,headers:O}),m=(e,t,...n)=>n.length?e.DB.prepare(t).bind(...n):e.DB.prepare(t),x=async(e,t,...n)=>(await m(e,t,...n).all()).results;async function W(e,t){c(!(Number(e.headers.get("Content-Length"))>t),413,"payload_too_large");let n=e.body?.getReader();c(n,400,"missing_body");let o=[],i=0;try{for(;;){let{done:a,value:l}=await n.read();if(a)break;i+=l.length,c(i<=t,413,"payload_too_large"),o.push(l)}}finally{await n.cancel().catch(()=>{})}let s=new Uint8Array(i),r=0;for(let a of o)s.set(a,r),r+=a.length;return s}async function J(e){c(e.headers.get("Content-Type")?.startsWith("application/json"),415,"invalid_content_type");try{return JSON.parse(new TextDecoder("utf-8",{fatal:!0}).decode(await W(e,65536)))}catch(t){throw t instanceof w?t:new w(400,"invalid_json")}}function Q(e){if(typeof e!="string"||!/^\d{4}-\d{2}-\d{2}$/.test(e))return!1;let t=new Date(e+"T00:00:00Z");return Number.isFinite(+t)&&t.toISOString().slice(0,10)===e}function q(e){c(e&&B.includes(e.section)&&K.includes(e.status)&&typeof e.title=="string"&&typeof e.body=="string"&&e.title.length<=150&&e.body.length<=12e3,400,"invalid_post");let t=e.title.trim(),n=e.body.trim(),o=e.section==="events"&&e.eventDate||null;c(!o||Q(o),400,"invalid_date"),c(Array.isArray(e.photos)&&e.photos.length<=9,400,"too_many_photos"),c(e.status!=="published"||t&&(n||e.photos.length),400,"missing_content");let i=new Set,s=e.photos.map(r=>(c(r&&T(r.id)&&!i.has(r.id)&&typeof r.alt=="string"&&r.alt.length<=180,400,"invalid_photo"),i.add(r.id),{id:r.id,alt:r.alt.trim()}));return{section:e.section,status:e.status,title:t,body:n,eventDate:o,photos:s}}function D(e,t,n,o){return{id:e.id,section:e.section,title:e.title,body:e.body,eventDate:e.event_date,status:e.status,createdAt:e.created_at,publishedAt:e.published_at,updatedAt:e.updated_at,author:{id:e.author_id,name:e.author_name},photos:t.map(i=>({id:i.id,alt:i.alt,url:n+(o?"/api/admin/photos/":"/media/")+i.id}))}}var L="SELECT l.post_id,p.id,p.ext,p.mime,p.bytes,l.alt FROM post_photos l JOIN photos p ON p.id=l.photo_id WHERE p.pending_delete=0",tt=(e,t)=>x(e,L+" AND l.post_id=? ORDER BY l.position",t);async function F(e,t,n,o){let i=new Map(t.map(s=>[s.id,[]]));for(let s=0;s<t.length;s+=90){let r=t.slice(s,s+90).map(l=>l.id),a=await x(e,L+" AND l.post_id IN ("+r.map(()=>"?").join(",")+") ORDER BY l.post_id,l.position",...r);for(let l of a)i.get(l.post_id).push(l)}return t.map(s=>D(s,i.get(s.id),n,o))}async function k(e,t,n){let o=await m(e,"SELECT * FROM posts WHERE id=?",t).first();return c(o,404,"not_found"),c(n.role==="admin"||o.author_id===n.id,403,"forbidden"),o}async function M(e,t,n,o,i){let s=q(await J(e)),r=o?await k(t,o,n):null,a=C();o=o||crypto.randomUUID();let l=s.status==="published"?r?.status==="published"?r.published_at:a:r?.published_at||null;for(let y of s.photos){let g=await m(t,"SELECT p.owner_id,p.pending_delete,l.post_id FROM photos p LEFT JOIN post_photos l ON l.photo_id=p.id WHERE p.id=?",y.id).first();c(g&&!g.pending_delete&&(!g.post_id||g.post_id===o)&&(n.role==="admin"||g.owner_id===n.id||g.post_id===o),400,"photo_not_available")}let p=m(t,"INSERT INTO posts (id,section,title,body,event_date,status,author_id,author_name,created_at,updated_at,published_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)",o,s.section,s.title,s.body,s.eventDate,s.status,n.id,n.name,a,a,l),f=m(t,"UPDATE posts SET section=?,title=?,body=?,event_date=?,status=?,updated_at=?,published_at=? WHERE id=?",s.section,s.title,s.body,s.eventDate,s.status,a,l,o),d=s.photos.map(y=>y.id),u=m(t,"UPDATE photos SET pending_delete=1 WHERE id IN (SELECT photo_id FROM post_photos WHERE post_id=?)"+(d.length?" AND id NOT IN ("+d.map(()=>"?").join(",")+")":"")+" RETURNING id",o,...d),h;try{[,h]=await t.DB.batch([r?f:p,u,m(t,"DELETE FROM post_photos WHERE post_id=?",o),...s.photos.map((y,g)=>m(t,"INSERT INTO post_photos (post_id,photo_id,position,alt) VALUES (?,?,?,?)",o,y.id,g,y.alt))])}catch{throw new w(409,"save_conflict")}let E=!1;try{await P(t,(h?.results||[]).map(y=>y.id))}catch{E=!0}return b({post:D(await k(t,o,n),await tt(t,o),i,!0),...E?{purgePending:!0}:{}},r?200:201)}function et(e){let t=(...o)=>o.every((i,s)=>e[s]===i);if(t(255,216,255))return["image/jpeg","jpg"];if(t(137,80,78,71,13,10,26,10))return["image/png","png"];let n=(o,i)=>String.fromCharCode(...e.slice(o,i));return n(0,4)==="RIFF"&&n(8,12)==="WEBP"?["image/webp","webp"]:n(4,8)==="ftyp"&&["avif","avis"].includes(n(8,12))?["image/avif","avif"]:[]}async function nt(e,t,n,o){let i=e.headers.get("Content-Type");c(i?.startsWith("multipart/form-data;"),415,"invalid_content_type");let s=await W(e,j+65536),r;try{r=await new Response(s,{headers:{"Content-Type":i}}).formData()}catch{throw new w(400,"invalid_upload")}let a=r.get("file");c(a instanceof File&&a.size>0&&a.size<=j,400,"invalid_upload");let l=new Uint8Array(await a.arrayBuffer()),[p,f]=et(l);c(p,415,"unsupported_image");let d=crypto.randomUUID();try{await m(t,"INSERT INTO photos(id,owner_id,mime,ext,bytes,created_at) VALUES (?,?,?,?,?,?)",d,n.id,p,f,l.length,C()).run()}catch(u){throw/CHECK constraint failed/i.test(String(u))?new w(507,"storage_quota_reached"):u}try{await t.PHOTOS.put(d,l,{httpMetadata:{contentType:p}})}catch(u){try{await t.PHOTOS.delete(d),await m(t,"DELETE FROM photos WHERE id=?",d).run()}catch{}throw u}return b({photo:{id:d,url:o+"/api/admin/photos/"+d}},201)}async function H(e,t,n,o){let i=await m(e,"SELECT p.*,posts.status,posts.author_id FROM photos p LEFT JOIN post_photos l ON l.photo_id=p.id LEFT JOIN posts ON posts.id=l.post_id WHERE p.id=? AND p.pending_delete=0",t).first();c(i&&(n?n.role==="admin"||n.id===i.owner_id||n.id===i.author_id:i.status==="published"),404,"not_found");let s=await(o?e.PHOTOS.head(t):e.PHOTOS.get(t));return c(s,404,"not_found"),new Response(o?null:s.body,{headers:{...O,"Content-Type":i.mime,"Content-Length":String(s.size),"Cross-Origin-Resource-Policy":n?"same-origin":"cross-origin","Content-Security-Policy":"default-src 'none'; sandbox"}})}async function P(e,t){t.length&&(await e.PHOTOS.delete(t),await e.DB.batch(t.map(n=>m(e,"DELETE FROM photos WHERE id=? AND pending_delete=1",n))))}async function ot(e,t,n,o){c((await J(e))?.confirm===!0,400,"confirmation_required"),await k(t,n,o);let[i]=await t.DB.batch([m(t,"UPDATE photos SET pending_delete=1 WHERE id IN (SELECT photo_id FROM post_photos WHERE post_id=?) RETURNING id",n),m(t,"DELETE FROM posts WHERE id=?",n)]);try{await P(t,i.results.map(s=>s.id))}catch{return b({ok:!0,purgePending:!0},202)}return b({ok:!0})}async function it(e,t,n){let o=await m(e,"SELECT owner_id FROM photos WHERE id=?",t).first();c(o&&(o.owner_id===n.id||n.role==="admin"),404,"not_found");let i=await m(e,"UPDATE photos SET pending_delete=1 WHERE id=? AND NOT EXISTS(SELECT 1 FROM post_photos WHERE photo_id=?) RETURNING id",t,t).first();c(i,409,"photo_in_use");try{await P(e,[t])}catch{return b({ok:!0,purgePending:!0},202)}return b({ok:!0})}async function G(e){let t=await x(e,"SELECT * FROM posts ORDER BY created_at,id"),n=await x(e,L+" ORDER BY l.post_id,l.position"),o=new Map(t.map(a=>[a.id,[]])),i=[];for(let a of n){if(!o.has(a.post_id))continue;let l="images/"+a.id+"."+a.ext;i.push({id:a.id,path:l,bytes:a.bytes,read:async()=>{let p=await e.PHOTOS.get(a.id);if(!p)throw Error("missing export photo");return p.body}}),o.get(a.post_id).push({id:a.id,alt:a.alt,path:l,mime:a.mime,bytes:a.bytes})}let s=C(),r={schemaVersion:1,exportedAt:s,posts:t.map(a=>({...D(a,[],"",!0),photos:o.get(a.id)}))};return{stamp:s,manifest:r,files:i}}async function st(e){let{stamp:t,manifest:n,files:o}=await G(e),i=new TextEncoder().encode(JSON.stringify(n,null,2));return c(o.length<=35&&o.reduce((s,r)=>s+r.bytes,0)<=2e6,413,"export_use_browser"),new Response(I([{path:"posts.json",bytes:i.length,read:async()=>[i]},...o]),{headers:{...O,"Content-Type":"application/zip","Content-Disposition":'attachment; filename="neg-posts-'+t.slice(0,10)+'.zip"'}})}var _=e=>e==="GET"||e==="HEAD";async function at(e,t){let n=new URL(e.url),o=n.pathname,i=e.method;if(o==="/api/posts"&&i==="GET"){let d=n.searchParams.get("section");c(B.includes(d),400,"invalid_section");let u=n.searchParams.get("offset")||"0";c(/^\d{1,6}$/.test(u),400,"invalid_offset");let h=await x(t,"SELECT * FROM posts WHERE section=? AND status='published' ORDER BY published_at DESC,id DESC LIMIT 26 OFFSET ?",d,Number(u));return b({posts:await F(t,h.slice(0,25),n.origin,!1),nextOffset:h.length===26?Number(u)+25:null})}let s=o.match(/^\/media\/([^/]+)$/);if(s&&T(s[1])&&_(i))return H(t,s[1],null,i==="HEAD");if(String(t.FEED_ONLY)==="1")throw new w(404,"not_found");let r=o==="/admin"||o.startsWith("/admin/"),a=o.startsWith("/api/admin/");c(r||a,404,"not_found");let l=await U(e,t);if(c(l,403,"forbidden"),r){if(c(_(i)&&t.ASSETS,404,"not_found"),o==="/admin")return Response.redirect(new URL("/admin/",n),302);let d=await t.ASSETS.fetch(e),u=new Headers(d.headers);for(let[h,E]of Object.entries(O))u.set(h,E);return u.set("X-Frame-Options","DENY"),u.set("Referrer-Policy","no-referrer"),new Response(d.body,{status:d.status,headers:u})}if(_(i)||c(e.headers.get("Origin")===n.origin,403,"invalid_origin"),o==="/api/admin/me"&&i==="GET")return b({member:l});if(o==="/api/admin/posts"){if(i==="POST")return M(e,t,l,null,n.origin);if(i==="GET"){let d=n.searchParams.get("offset")||"0";c(/^\d{1,6}$/.test(d),400,"invalid_offset");let u=Number(d),h=l.role==="admin"?await x(t,"SELECT * FROM posts ORDER BY updated_at DESC,id DESC LIMIT 101 OFFSET ?",u):await x(t,"SELECT * FROM posts WHERE author_id=? ORDER BY updated_at DESC,id DESC LIMIT 101 OFFSET ?",l.id,u);return b({posts:await F(t,h.slice(0,100),n.origin,!0),nextOffset:h.length===101?u+100:null})}}let p=o.match(/^\/api\/admin\/posts\/([^/]+)$/);if(p&&T(p[1])){if(i==="PUT")return M(e,t,l,p[1],n.origin);if(i==="DELETE")return ot(e,t,p[1],l)}if(o==="/api/admin/photos"&&i==="POST")return nt(e,t,l,n.origin);let f=o.match(/^\/api\/admin\/photos\/([^/]+)$/);if(f&&T(f[1])){if(_(i))return H(t,f[1],l,i==="HEAD");if(i==="DELETE")return it(t,f[1],l)}if(o==="/api/admin/usage"&&i==="GET"){let d=await m(t,"SELECT bytes FROM storage_quota WHERE id=1").first();return b({bytes:d?.bytes||0,warningBytes:25e8,limitBytes:3e9})}if((o==="/api/admin/export"||o==="/api/admin/export-manifest")&&i==="GET")return c(l.role==="admin",403,"forbidden"),o.endsWith("-manifest")?b((await G(t)).manifest):st(t);throw new w(404,"not_found")}var Y={async fetch(e,t){let n=new URL(e.url),o=n.pathname==="/api/posts"||n.pathname.startsWith("/media/"),i;try{i=await at(e,t)}catch(a){i=a instanceof w?b({error:a.message},a.status):b({error:"server_error"},500),a instanceof w||console.error(a)}if(!o)return i;let s=new Headers(i.headers);s.set("Vary","Origin");let r=t.PUBLIC_ORIGIN||"https://watermelon-2026.github.io";return e.headers.get("Origin")===r&&s.set("Access-Control-Allow-Origin",r),new Response(i.body,{status:i.status,headers:s})}};var rt={"/admin/app.js":["text/javascript; charset=UTF-8",`const $ = id => document.getElementById(id);
const label = { events:'线下活动', bonds:'NEG 的羁绊', draft:'草稿', published:'已发布', withdrawn:'已撤回' };
const MAX_PHOTOS = 8;
const TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const fields = ['section','event-date','title','body'];
let member, posts = [], post = null, photos = [], busy = false, dirty = false;

function node(tag, text, classes) {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  if (classes) el.className = classes;
  return el;
}
function status(text = '', error = false, target = 'action-status') {
  const el = $(target);
  el.textContent = text;
  el.classList.toggle('error', error);
}
async function api(url, opts = {}) {
  const {body, ...rest} = opts;
  const isJSON = body != null && !(body instanceof FormData);
  const response = await fetch(url, {
    ...rest, credentials: 'same-origin', cache: 'no-store',
    headers: { Accept:'application/json', ...(isJSON ? {'Content-Type':'application/json'} : {}) },
    body: isJSON ? JSON.stringify(body) : body
  });
  if (response.redirected || response.status === 401) throw new Error('登录已过期，请刷新页面后重新验证。');
  if (response.status === 403) throw new Error('当前账号没有该操作的权限。');
  if (!response.ok) {
    if (response.status === 507) throw new Error('图片已达到发布台的存储上限。请先清理图片或导出备份。');
    if (response.status === 413) throw new Error('照片太大，请缩小后再试。');
    if (response.status === 409) throw new Error('内容已变更或照片不属于这条帖子，请刷新后再试。');
    if (response.status === 404) throw new Error('没有找到这条内容，可能已经被删除。');
    if (response.status === 400 || response.status === 422) throw new Error('有字段不符合要求，请检查标题、正文和照片。');
    throw new Error('暂时无法完成操作，请稍后重试。');
  }
  if (response.status === 204) return null;
  if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('服务未返回预期结果，请刷新后再试。');
  return response.json();
}
function mediaPath(id) {
  if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(id)) return null;
  return '/api/admin/photos/' + encodeURIComponent(id);
}
function dateText(date) {
  if (!date) return '';
  const parsed = new Date(date);
  return Number.isNaN(parsed.valueOf()) ? '' : new Intl.DateTimeFormat('zh-CN',{ timeZone:'Asia/Shanghai',year:'numeric',month:'numeric',day:'numeric' }).format(parsed);
}
function list() {
  const section = $('filter-section').value, filterStatus = $('filter-status').value;
  const filtered = posts.filter(p => (section === 'all' || p.section === section) && (filterStatus === 'all' || p.status === filterStatus));
  $('empty').hidden = filtered.length > 0;
  const items = filtered.map(p => {
    const li = node('li'), b = node('button');
    b.type = 'button';
    if (p.id === post?.id) b.setAttribute('aria-current','true');
    b.append(node('span',p.title || '未命名帖子','post-title'),node('span',[label[p.section],label[p.status],p.author?.name,dateText(p.updatedAt)].filter(Boolean).join(' · '),'post-meta'));
    b.disabled = busy;
    b.addEventListener('click', () => switchTo(p));
    li.append(b);
    return li;
  });
  $('post-list').replaceChildren(...items);
}
function renderPhotos() {
  $('photo-input').disabled = busy || photos.length >= MAX_PHOTOS;
  $('photos').replaceChildren(...photos.map((photo, index) => {
    const li = node('li',null,'photo-row'), img = node('img'), altLabel = node('label','照片说明（可选）');
    img.src = photo.local || mediaPath(photo.id) || '';
    img.alt = '';
    const alt = node('input');
    alt.type='text';
    alt.value=photo.alt||'';
    alt.maxLength=180;
    alt.disabled=busy;
    alt.addEventListener('input',() => { photo.alt = alt.value; dirty = true; });
    altLabel.append(alt);
    const remove = node('button','移除');
    remove.type='button'; remove.disabled=busy; remove.setAttribute('aria-label',\`移除第 \${index + 1} 张照片\`);
    remove.addEventListener('click',() => {
      if (photo.local) URL.revokeObjectURL(photo.local);
      photos.splice(index,1); dirty=true; renderPhotos(); $('photo-input').focus();
    });
    li.append(img,altLabel,remove);
    return li;
  }));
}
function syncControls() {
  $('date-label').hidden = $('section').value !== 'events';
  $('current-status').textContent = post ? label[post.status] || post.status : '未保存';
  $('withdraw').hidden = post?.status !== 'published';
  $('delete').hidden = !post;
  $('draft').hidden = post?.status === 'published';
  $('publish').textContent = post?.status === 'published' ? '更新发布' : '发布';
  for (const id of ['new-post','filter-section','filter-status','preview','draft','publish','withdraw','delete',...fields]) $(id).disabled = busy;
}
function switchTo(p, focus = true) {
  if (busy || (dirty && !confirm('还没保存这次修改。确定切换帖子？'))) return;
  setPost(p,focus);
}
function setPost(p, focus = false) {
  for (const photo of photos) if (photo.local) URL.revokeObjectURL(photo.local);
  post = p;
  photos = p?.photos?.map(({id,alt}) => ({id,alt})) || [];
  $('section').value = p?.section || ($('filter-section').value !== 'all' ? $('filter-section').value : 'events');
  $('event-date').value = p?.eventDate?.slice(0,10) || '';
  $('title').value = p?.title || '';
  $('body').value = p?.body || '';
  $('editor-title').textContent = p ? '编辑帖子' : '新帖子';
  $('photo-input').value = '';
  dirty = false;
  status(); list(); syncControls(); renderPhotos();
  if (focus) $('title').focus();
}
$('filter-section').addEventListener('change',list);
$('filter-status').addEventListener('change',list);
$('new-post').addEventListener('click', () => switchTo(null));
for (const id of fields) $(id).addEventListener('input', () => { dirty=true; if (id === 'section') syncControls(); });
$('photo-input').addEventListener('change',event => {
  const files=Array.from(event.target.files);
  const supported=files.filter(f=>TYPES.has(f.type)&&f.size>0&&f.size<=25*1024*1024);
  const fit=supported.slice(0,MAX_PHOTOS-photos.length);
  if(fit.length) { photos.push(...fit.map(file=>({file, local:URL.createObjectURL(file), alt:''}))); dirty=true; }
  status(fit.length===files.length ? '' : '每篇最多 8 张，只接受 25 MB 以下的 JPG、PNG、WebP。',fit.length!==files.length);
  event.target.value='';
  renderPhotos();
});
function draftInput(targetStatus) {
  return { section:$('section').value, title:$('title').value.trim(), body:$('body').value.trim(), eventDate:$('section').value==='events' ? $('event-date').value || null : null, status:targetStatus };
}
async function optimized(file) {
  if (file.size <= 900 * 1024) return file;
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src=url;
    await image.decode();
    const ratio = Math.min(1, 1920 / Math.max(image.naturalWidth,image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width=Math.round(image.naturalWidth*ratio);
    canvas.height=Math.round(image.naturalHeight*ratio);
    const ctx=canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(image,0,0,canvas.width,canvas.height);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.86));
    return blob?.type === 'image/webp' && blob.size < file.size ? new File([blob],'photo.webp',{type:blob.type}) : file;
  } catch { return file; }
  finally { URL.revokeObjectURL(url); }
}
function validate(input) {
  if (!input.title) { status('请先写标题。',true); $('title').focus(); return false; }
  if (input.status === 'published' && !input.body && photos.length === 0) { status('正文和照片至少有一项，才能发布。',true); $('body').focus(); return false; }
  return true;
}
function setBusy(value) { busy=value; $('post-form').setAttribute('aria-busy',String(busy)); syncControls(); list(); renderPhotos(); }
async function persist(targetStatus, previousOnly = false) {
  if (busy) return;
  const input = previousOnly && post ? {section:post.section,title:post.title,body:post.body,eventDate:post.eventDate||null,status:targetStatus} : draftInput(targetStatus);
  if (!validate(input)) return;
  if (targetStatus==='published' && post?.status!=='published' && !confirm('发布后会出现在官网，确认发布？')) return;
  if (targetStatus==='withdrawn' && !confirm('撤回后访客将看不到这条帖子，仍可重新编辑和发布。确定撤回？')) return;
  const selected = previousOnly ? (post?.photos || []) : photos;
  let success=false;
  setBusy(true);
  try {
    for (const [index, photo] of selected.entries()) {
      if (photo.id) continue;
      status(\`正在上传照片 \${index + 1}/\${selected.length}…\`);
      const data=new FormData();
      const file = await optimized(photo.file);
      if (file.size > 4 * 1024 * 1024) throw new Error(\`第 \${index + 1} 张照片处理后仍大于 4 MB，请缩小后再试。\`);
      data.append('file',file);
      const uploaded=await api('/api/admin/photos',{method:'POST',body:data});
      if (!mediaPath(uploaded?.photo?.id)) throw new Error('上传失败，服务没有返回有效的照片编号。');
      photo.id=uploaded.photo.id;
    }
    status('正在保存…');
    const out=await api('/api/admin/posts'+(post ? '/'+encodeURIComponent(post.id) : ''),{method:post?'PUT':'POST',body:{...input,photos:selected.map(({id,alt})=>({id,alt:alt?.trim() || ''}))}});
    if (!out?.post?.id) throw new Error('服务未确认保存，请刷新列表检查。');
    posts=[out.post,...posts.filter(p=>p.id!==out.post.id)];
    setPost(out.post);
    success=true;
    void checkUsage();
    status(out.purgePending?'已保存，旧图已隐藏，文件还需清理。':targetStatus==='published'?'已发布到官网。':targetStatus==='withdrawn'?'已撤回，官网不再展示。':'草稿已保存。');
  } catch(error) { status(error.message,true); }
  finally { if(!success) dirty=true; setBusy(false); }
}
$('post-form').addEventListener('submit',event=>{event.preventDefault(); void persist('published');});
$('draft').addEventListener('click',()=>void persist('draft'));
$('withdraw').addEventListener('click',()=>{
  if (dirty && !confirm('撤回不会保存当前未提交的修改。仍然继续？')) return;
  void persist('withdrawn',true);
});
$('delete').addEventListener('click',async()=>{
  if (!post || busy || !confirm('确定彻底删除这条帖子？正文和这条帖子独有的照片都将被移除。')) return;
  const id=post.id;
  setBusy(true);
  try {
    const result=await api('/api/admin/posts/'+encodeURIComponent(id),{method:'DELETE',body:{confirm:true}});
    posts=posts.filter(p=>p.id!==id);
    setPost(null);
    status(result?.purgePending?'帖子已移除，旧图已隐藏，文件还需清理。':'已删除。');
    void checkUsage();
  } catch(error) { status(error.message,true); }
  finally { setBusy(false); }
});
$('preview').addEventListener('click',()=>{
  const input=draftInput('draft'), article=$('preview-content');
  article.replaceChildren(node('p',[label[input.section],post?.author?.name || member.name,dateText(input.eventDate)].filter(Boolean).join(' · '),'preview-meta'),node('h2',input.title || '未填写标题'),node('div',input.body,'body'));
  for(const photo of photos) {
    const path=photo.local||mediaPath(photo.id);
    if(!path)continue;
    const figure=node('figure'), img=node('img');
    img.src=path; img.alt=photo.alt||'';
    figure.append(img);
    if(photo.alt) figure.append(node('figcaption',photo.alt));
    article.append(figure);
  }
  $('preview-dialog').showModal();
  $('close-preview').focus();
});
$('close-preview').addEventListener('click',()=>$('preview-dialog').close());
$('preview-dialog').addEventListener('close',()=>$('preview').focus());
window.addEventListener('beforeunload',event=>{if(dirty&&!busy){event.preventDefault();event.returnValue='';}});
async function checkUsage() {
  try {const q=await api('/api/admin/usage');const warning=$('storage-warning');warning.hidden=q.bytes<q.warningBytes;warning.textContent=warning.hidden?'':'图片已超过 2.5 GB，接近 3 GB 上限。';} catch {}
}
async function boot() {
  try {
    const [me, collection]=await Promise.all([api('/api/admin/me'),api('/api/admin/posts')]);
    if (!me?.member?.id || !Array.isArray(collection?.posts)) throw new Error('成员资料暂不可用。');
    member=me.member;
    posts=collection.posts;
    for(let cursor=collection.nextOffset;Number.isInteger(cursor);){const next=await api('/api/admin/posts?offset='+cursor);posts.push(...next.posts);cursor=next.nextOffset;}
    $('who').textContent=member.name;
    $('export').hidden=member.role!=='admin';
    setPost(null);
    $('workspace').hidden=false;
    void checkUsage();
    status('',false,'loadStatus');
  } catch(error) {
    status(error.message||'加载失败。',true,'loadStatus');
    const refresh=node('button','重新加载');
    refresh.type='button';refresh.addEventListener('click',()=>location.reload());$('loadStatus').append(' ',refresh);
  }
}
void boot();
`],"/admin/export.js":["text/javascript; charset=UTF-8",`import {zipStream} from './zip.js';

const button=document.getElementById('export-link');
const status=document.getElementById('export-status');
const report=(message,error=false)=>{status.textContent=message;status.classList.toggle('error',error);};
async function privateFetch(url){
 const r=await fetch(url,{credentials:'same-origin',cache:'no-store'});
 if(!r.ok||r.redirected)throw new Error('读取备份失败，请确认登录有效后重试。');
 return r;
}
button.addEventListener('click',async()=>{
 button.disabled=true;
 let handle;
 try{
  if(typeof window.showSaveFilePicker==='function'){
   handle=await window.showSaveFilePicker({suggestedName:'neg-posts.zip',types:[{description:'ZIP',accept:{'application/zip':['.zip']}}]});
  }
  report('正在整理帖子和照片…');
  const manifest=await (await privateFetch('/api/admin/export-manifest')).json();
  if(!Array.isArray(manifest.posts))throw new Error('备份格式有误。');
  const photos=new Map();
  for(const post of manifest.posts)for(const p of post.photos??[]){
   if(!p||!/^images\\/[0-9a-f-]{36}\\.(jpg|png|webp|avif)$/.test(p.path)||!p.path.startsWith('images/'+p.id+'.')||!Number.isSafeInteger(p.bytes)||p.bytes<1)throw new Error('备份包含无效的图片记录。');
   photos.set(p.path,p);
  }
  if(!handle&&[...photos.values()].reduce((n,p)=>n+p.bytes,0)>128*1024*1024){
   throw new Error('此备份超过 128 MB，请用电脑 Chrome 或 Edge 导出并直接保存到磁盘。');
  }
  const data=new TextEncoder().encode(JSON.stringify(manifest,null,2));
  let completed=0;
  const entries=[{path:'posts.json',bytes:data.length,read:async()=>[data]},...[...photos.values()].map(p=>({
    path:p.path,bytes:p.bytes,
    read:async()=>{
     const res=await privateFetch('/api/admin/photos/'+encodeURIComponent(p.id));
     if(!res.headers.get('Content-Type')?.startsWith('image/')||!res.body)throw new Error('有图片无法读取，请重新导出。');
     completed++;report('正在读取照片 '+completed+' / '+photos.size);
     return res.body;
    }
   }))];
  const zip=zipStream(entries);
  if(handle){const target=await handle.createWritable();await zip.pipeTo(target);}
  else{
   const blob=await new Response(zip,{headers:{'Content-Type':'application/zip'}}).blob(), url=URL.createObjectURL(blob),a=document.createElement('a');
   a.href=url;a.download='neg-posts.zip';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60_000);
  }
  report('导出完成。ZIP 包括帖子 JSON 和 '+photos.size+' 张照片。');
 }catch(error){if(error.name==='AbortError')report('已取消导出。');else report(error.message||'导出失败，请稍后再试。',true);}
 finally{button.disabled=false;}
});
`],"/admin/":["text/html; charset=UTF-8",`<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>成员发布台 · 新时代集团</title>
<link rel="stylesheet" href="./styles.css">
<script type="module" src="./app.js"><\/script>
<script type="module" src="./export.js"><\/script>
</head>
<body>
<header class="top"><div class="shell top-inner">
<a class="brand" href="https://watermelon-2026.github.io/new-era-group/" aria-label="返回新时代集团官网"><span class="monogram" aria-hidden="true">NEG</span><span>新时代集团<small>成员发布台</small></span></a>
<div class="account"><span id="who"></span><a href="/cdn-cgi/access/logout">退出</a></div>
</div></header>
<main class="shell">
<section class="intro"><span class="kicker">NEG STUDIO / 成员空间</span><h1>把故事留下。</h1><p>写下线下活动和属于 NEG 的羁绊。草稿只有你和管理员可见。</p></section>
<p id="loadStatus" class="message" role="status">正在读取成员资料和帖子…</p>
<div id="workspace" class="workspace" hidden>
<section class="library" aria-labelledby="library-title">
  <p id="storage-warning" class="message" role="status" hidden></p>
  <div class="heading"><h2 id="library-title">帖子</h2><button id="new-post" type="button" class="primary">＋ 新建</button></div>
  <div class="filters"><label for="filter-section">栏目</label><select id="filter-section"><option value="all">全部栏目</option><option value="events">线下活动</option><option value="bonds">NEG 的羁绊</option></select><label for="filter-status">状态</label><select id="filter-status"><option value="all">全部状态</option><option value="draft">草稿</option><option value="published">已发布</option><option value="withdrawn">已撤回</option></select></div>
  <ul id="post-list" class="posts"></ul>
  <p id="empty" class="empty">这里还没有帖子。</p>
  <div id="export" class="export" hidden><h3>迁移与备份</h3><p>导出两栏的帖子 JSON 和照片，含草稿与图文对应关系。</p><button id="export-link" type="button">导出全部（ZIP）</button><p id="export-status" class="message" role="status"></p></div>
</section>
<section class="editor" id="editor" aria-labelledby="editor-title">
  <div class="heading"><h2 id="editor-title">新帖子</h2><span class="status-chip" id="current-status">未保存</span></div>
  <form id="post-form" novalidate>
    <div class="form-row"><label>栏目<select id="section" required><option value="events">线下活动</option><option value="bonds">NEG 的羁绊</option></select></label><label id="date-label">活动日期 <small>可选</small><input type="date" id="event-date"></label></div>
    <label>标题<input type="text" id="title" maxlength="120" required placeholder="给这条动态起个名字"></label>
    <label>正文<textarea id="body" maxlength="5000" rows="8" required placeholder="写下发生了什么，或者你想留住的片段。"></textarea></label>
    <fieldset id="photo-field"><legend>照片</legend>
      <p id="photo-note" class="hint">支持 JPG、PNG、WebP。大图会缩小为适合网页展示的版本；请留好原片。</p>
      <label class="upload" for="photo-input">＋ 添加照片</label><input id="photo-input" class="visually-hidden" type="file" multiple accept="image/jpeg,image/png,image/webp" aria-describedby="photo-note">
      <ul id="photos" class="photos"></ul>
    </fieldset>
    <p id="action-status" class="message" role="status" aria-live="polite"></p>
    <div class="actions">
      <button type="button" id="preview">预览</button>
      <button type="button" id="draft">保存草稿</button>
      <button type="submit" id="publish" class="primary">发布</button>
      <button type="button" id="withdraw" hidden>撤回</button>
      <button type="button" id="delete" class="danger" hidden>彻底删除</button>
    </div>
  </form>
</section>
</div>
</main>
<dialog id="preview-dialog" aria-labelledby="preview-title"><div class="dialog-head"><span class="kicker" id="preview-title">发布预览 · 仅你可见</span><button type="button" id="close-preview">关闭</button></div><article id="preview-content"></article></dialog>
</body>
</html>
`],"/admin/styles.css":["text/css; charset=UTF-8",`:root{color-scheme:light;--ink:#172823;--muted:#4f6860;--paper:#fff;--wash:#f3f6f1;--line:#d6e0d8;--accent:#1a634d;--danger:#9b302a;font-family:Inter,"PingFang SC","Microsoft YaHei",system-ui,sans-serif}
*{box-sizing:border-box}body{margin:0;color:var(--ink);background:var(--wash)}[hidden]{display:none!important}a{color:var(--accent)}button,select,input,textarea{font:inherit}button,a,input,select,textarea{outline-offset:3px}button{cursor:pointer}button:disabled{cursor:wait;opacity:.6}a,button{touch-action:manipulation}.shell{width:min(1160px,calc(100% - 2rem));margin:auto}.top{background:var(--paper);border-bottom:1px solid var(--line)}.top-inner{display:flex;justify-content:space-between;align-items:center;min-height:72px;gap:1rem}.brand{text-decoration:none;color:var(--ink);font-weight:750;display:flex;align-items:center;gap:.75rem}.brand small{display:block;color:var(--muted);font-weight:550}.monogram{background:var(--ink);color:#f0fbd6;padding:.55rem .55rem;border-radius:.42rem;letter-spacing:-.05em;font-weight:900}.account{display:flex;align-items:center;gap:.75rem;font-size:.875rem}.account a{padding:.7rem .2rem}.intro{padding:2.7rem 0 1.9rem}.kicker{color:var(--accent);font-size:.76rem;font-weight:800;letter-spacing:.12em}.intro h1{font-size:clamp(2.15rem,4vw,3.7rem);letter-spacing:-.07em;margin:.25rem 0 .4rem;line-height:1.1}.intro p{color:var(--muted);line-height:1.6;margin:0}.workspace{display:grid;gap:1rem;align-items:start;padding-bottom:2rem}.library,.editor{background:var(--paper);border:1px solid var(--line);border-radius:1.15rem;padding:1rem;min-width:0}.heading{display:flex;align-items:center;justify-content:space-between;gap:.5rem;margin-bottom:1rem}.heading h2{font-size:1.35rem;letter-spacing:-.035em;margin:0}.heading button{flex:none}.filters{display:grid;grid-template-columns:1fr 1fr;gap:.5rem}.filters label{grid-row:1;font-size:.82rem;color:var(--muted)}.filters select{grid-row:2;min-width:0}.posts,.photos{list-style:none;padding:0;margin:1rem 0 0}.posts{display:grid;gap:.45rem}.posts li button{width:100%;text-align:left;overflow-wrap:anywhere}.posts li button[aria-current=true]{border-color:var(--accent);background:#edf7f1}.post-title{display:block;font-weight:700}.post-meta{color:var(--muted);font-size:.82rem;display:block;margin-top:.25rem}.empty,.hint,.export p{color:var(--muted);line-height:1.55;font-size:.9rem}.export{border-top:1px solid var(--line);margin-top:1rem;padding-top:.2rem}.export h3{margin-bottom:.1rem;font-size:1rem}.export p{margin-top:.35rem}.export a{display:inline-flex;min-height:44px;align-items:center}.editor form{display:grid;gap:.9rem}.editor label{display:grid;gap:.35rem;font-weight:650;font-size:.92rem}.editor label small{font-weight:500;color:var(--muted);display:inline}.form-row{display:grid;gap:.85rem;grid-template-columns:1fr 1fr}.form-row>*{min-width:0}.form-row label{display:block}.form-row :is(select,input){display:block;width:100%;margin-top:.35rem}.form-row input{min-width:0}input,select,textarea,button{border:1px solid var(--line);background:white;color:var(--ink);border-radius:.6rem;padding:.62rem .75rem;min-height:44px}select,input,textarea{font-size:16px}textarea{resize:vertical;line-height:1.55}button:hover:not(:disabled),.upload:hover{border-color:var(--accent)}button.primary{background:var(--accent);color:white;border-color:var(--accent);font-weight:700}button.primary:hover:not(:disabled){background:#144c3c}.danger{color:var(--danger)}fieldset{border:1px solid var(--line);border-radius:.75rem;min-width:0;margin:0;padding:.65rem;position:relative}legend{font-weight:700;padding:0 .3rem}.hint{margin:.1rem 0 .65rem}.editor .upload{display:inline-flex;align-items:center;min-height:44px;padding:.5rem .7rem;cursor:pointer;border:1px solid var(--line);border-radius:.6rem}.visually-hidden{position:absolute;width:1px;height:1px;padding:0;min-height:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}.upload:has(+input:focus-visible){outline:2px solid var(--accent);outline-offset:3px}.photos{display:grid;gap:.65rem}.photo-row{display:grid;grid-template-columns:62px 1fr auto;align-items:center;gap:.45rem}.photo-row img{width:62px;height:62px;object-fit:cover;border-radius:.4rem}.photo-row label{min-width:0}.photo-row input{width:100%;min-width:0}.photo-row button{padding-inline:.55rem}.actions{display:flex;flex-wrap:wrap;gap:.45rem}.status-chip{background:#eef4ee;border-radius:4rem;color:var(--muted);padding:.35rem .6rem;font-size:.8rem}.message{margin:0;min-height:1.2em;color:var(--muted);font-size:.9rem}.message:empty{min-height:0}.message.error{color:var(--danger)}#loadStatus{padding-bottom:.65rem}#loadStatus:empty{display:none}.editor{scroll-margin-top:1rem}dialog{width:min(650px,calc(100% - 1.5rem));max-height:90dvh;border:1px solid var(--line);color:var(--ink);border-radius:1rem;padding:1.1rem}dialog::backdrop{background:#11201caa}.dialog-head{display:flex;align-items:center;justify-content:space-between;gap:.5rem}.preview-meta{color:var(--muted);font-size:.9rem}#preview-content h2{overflow-wrap:anywhere;line-height:1.28}#preview-content .body{white-space:pre-wrap;line-height:1.65;overflow-wrap:anywhere}#preview-content figure{margin:1rem 0}#preview-content img{max-width:100%;max-height:65vh;object-fit:contain;border-radius:.6rem}figcaption{color:var(--muted);font-size:.87rem}
@media(min-width:760px){.workspace{grid-template-columns:minmax(245px, .85fr) minmax(0,1.75fr)}.library,.editor{padding:1.35rem}.intro{padding-top:3.45rem}}
@media(max-width:359px){.form-row{grid-template-columns:1fr}.photo-row{grid-template-columns:52px minmax(0,1fr)}.photo-row img{width:52px;height:52px}.photo-row button{grid-column:2;justify-self:start}.account{gap:.35rem}}
`],"/admin/zip.js":["text/javascript; charset=UTF-8",`const enc=new TextEncoder(), flags=0x0808;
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
`]},lt={fetch(e){let t=rt[new URL(e.url).pathname];return t?new Response(e.method==="HEAD"?null:t[1],{headers:{"Content-Type":t[0]}}):new Response("Not found",{status:404})}},mt={fetch(e,t){return Y.fetch(e,{DB:t.DB,PHOTOS:t.PHOTOS,ACCESS_ISSUER:t.ACCESS_ISSUER,ACCESS_AUD:t.ACCESS_AUD,MEMBERS_JSON:t.MEMBERS_JSON,ASSETS:lt})}};export{mt as default};

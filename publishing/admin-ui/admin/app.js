const $ = id => document.getElementById(id);
const label = { events:'线下活动', bonds:'NEG 的羁绊', draft:'草稿', published:'已发布', withdrawn:'已撤回' };
const sectionParam = new URLSearchParams(location.search).get('section');
const fixedSection = sectionParam === 'events' || sectionParam === 'bonds' ? sectionParam : '';
const MAX_PHOTOS = 8;
const TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const fields = ['section','event-date','title','body','bond-mask'];
const bondLabels={3:'超·妍',5:'超·宁',9:'超·韬',6:'妍·宁',10:'妍·韬',12:'宁·韬',7:'超·妍·宁',11:'超·妍·韬',13:'超·宁·韬',14:'妍·宁·韬',15:'NEG（四人）'};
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
    if (response.status === 400 || response.status === 422) {
      const error = await response.json().catch(() => ({}));
      if (error?.error === 'bond_required') throw new Error('请先选择一个羁绊组合再发布。');
      throw new Error('有字段不符合要求，请检查标题、正文和照片。');
    }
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
  const section = fixedSection || $('filter-section').value, filterStatus = $('filter-status').value;
  const filtered = posts.filter(p => (section === 'all' || p.section === section) && (filterStatus === 'all' || p.status === filterStatus));
  $('empty').hidden = filtered.length > 0;
  const items = filtered.map(p => {
    const li = node('li'), b = node('button');
    b.type = 'button';
    if (p.id === post?.id) b.setAttribute('aria-current','true');
    b.append(node('span',p.title || '未命名帖子','post-title'),node('span',[label[p.section],bondLabels[p.bondMask],label[p.status],p.author?.name,dateText(p.updatedAt)].filter(Boolean).join(' · '),'post-meta'));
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
    remove.type='button'; remove.disabled=busy; remove.setAttribute('aria-label',`移除第 ${index + 1} 张照片`);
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
  $('bond-label').hidden = $('section').value !== 'bonds';
  $('form-context').hidden = fixedSection === 'bonds';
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
  $('section').value = fixedSection || p?.section || ($('filter-section').value !== 'all' ? $('filter-section').value : 'events');
  $('event-date').value = p?.eventDate?.slice(0,10) || '';
  $('bond-mask').value = bondLabels[p?.bondMask] ? String(p.bondMask) : '';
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
  return { section:$('section').value, title:$('title').value.trim(), body:$('body').value.trim(), eventDate:$('section').value==='events' ? $('event-date').value || null : null, bondMask:$('section').value==='bonds' && $('bond-mask').value ? Number($('bond-mask').value) : null, status:targetStatus };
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
  if (input.status === 'published' && input.section === 'bonds' && !bondLabels[input.bondMask]) { status('请先选择一个羁绊组合再发布。',true); $('bond-mask').focus(); return false; }
  if (input.status === 'published' && !input.body && photos.length === 0) { status('正文和照片至少有一项，才能发布。',true); $('body').focus(); return false; }
  return true;
}
function setBusy(value) { busy=value; $('post-form').setAttribute('aria-busy',String(busy)); syncControls(); list(); renderPhotos(); }
async function persist(targetStatus, previousOnly = false) {
  if (busy) return;
  const input = previousOnly && post ? {section:post.section,title:post.title,body:post.body,eventDate:post.eventDate||null,bondMask:post.bondMask??null,status:targetStatus} : draftInput(targetStatus);
  if (!validate(input)) return;
  if (targetStatus==='published' && post?.status!=='published' && !confirm('发布后会出现在官网，确认发布？')) return;
  if (targetStatus==='withdrawn' && !confirm('撤回后访客将看不到这条帖子，仍可重新编辑和发布。确定撤回？')) return;
  const selected = previousOnly ? (post?.photos || []) : photos;
  let success=false;
  setBusy(true);
  try {
    for (const [index, photo] of selected.entries()) {
      if (photo.id) continue;
      status(`正在上传照片 ${index + 1}/${selected.length}…`);
      const data=new FormData();
      const file = await optimized(photo.file);
      if (file.size > 4 * 1024 * 1024) throw new Error(`第 ${index + 1} 张照片处理后仍大于 4 MB，请缩小后再试。`);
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
  article.replaceChildren(node('p',[label[input.section],bondLabels[input.bondMask],post?.author?.name || member.name,dateText(input.eventDate)].filter(Boolean).join(' · '),'preview-meta'),node('h2',input.title || '未填写标题'),node('div',input.body,'body'));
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
    if (fixedSection) {
      const workspace=$('workspace'), editor=$('editor');
      workspace.dataset.section=fixedSection;
      workspace.prepend(editor);
      $('studio-title').textContent=label[fixedSection]+' · 成员发布';
      $('studio-caption').textContent='此入口只在「'+label[fixedSection]+'」发布。草稿只有你和管理员可见。';
      $('brand-home').href+=fixedSection==='events'?'#edu':'#bonds';
      for(const id of ['section-label','filter-section-label','filter-section']) $(id).hidden=true;
    }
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

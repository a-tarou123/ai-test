// 自動生成（build_web.py）。VERSION が変わると、変わったファイルだけを取得し直す
const VERSION = '210-1798023895';
const CACHE = 'game-files';
const META = 'meta.json';
const scope = self.registration.scope;
const abs = p => new URL(p, scope).href;
async function broadcast(msg){ for(const c of await self.clients.matchAll({includeUncontrolled:true})) c.postMessage(msg); }
self.addEventListener('install', e=>{ e.waitUntil((async ()=>{
  const cache = await caches.open(CACHE);
  const manifest = await (await fetch(abs('files.json?v='+VERSION), {cache:'reload'})).json();   // {パス: ハッシュ}
  let old = {}, first = true;
  try{ const m = await cache.match(abs(META)); if(m){ old = await m.json(); first = false; } }catch(_){}
  const todo = Object.keys(manifest).filter(p => old[p] !== manifest[p] || !old[p]);
  let done = 0; const total = todo.length;
  if(total) await broadcast({type:'progress', done:0, total, first});
  const queue = todo.slice();
  async function worker(){
    while(queue.length){
      const p = queue.shift();
      const r = await fetch(abs(p), {cache:'reload'});
      if(!r.ok) throw new Error('取得失敗 '+p+' '+r.status);
      await cache.put(abs(p), r);
      done++; if(done%10===0 || done===total) await broadcast({type:'progress', done, total, first});
    }
  }
  await Promise.all([worker(),worker(),worker(),worker(),worker(),worker()]);
  for(const k of await cache.keys()){ const rel = k.url.slice(scope.length); if(rel!==META && !(rel in manifest)) await cache.delete(k); }
  await cache.put(abs(META), new Response(JSON.stringify(manifest), {headers:{'content-type':'application/json'}}));
  await broadcast({type: total ? (first ? 'ready' : 'updated') : 'current', total});
  await self.skipWaiting();
})()); });
self.addEventListener('activate', e=>{ e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', e=>{
  const req = e.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);
  if(url.origin !== location.origin) return;                 // AIモデルなど外部は触らない
  if(!url.href.startsWith(scope)) return;
  if(/\/(sw\.js|files\.json)$/.test(url.pathname)) return;   // 更新確認は常にネットワークへ
  e.respondWith((async ()=>{
    const cache = await caches.open(CACHE);
    let r = await cache.match(req.mode==='navigate' ? abs('index.html') : req, {ignoreSearch:true});
    if(r) return r;
    try{ return await fetch(req); }catch(err){ return new Response('オフラインのため取得できません', {status:503, headers:{'content-type':'text/plain; charset=utf-8'}}); }
  })());
});

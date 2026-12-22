'use strict';
// Cache only the public application shell. Never cache credentials or books.
const CACHE='tttv-reader-shell-137';
const assets=['./','./index.html','./import.js?v=137','./local.js?v=137','./reader.js?v=137','./sources.js?v=137','./export.js?v=137','./damdao.js?v=137','./source-ui.js?v=137','./pwa.js?v=137','./capacity.js?v=137','./manifest.webmanifest','./icon.svg'];
const allowed=new Set(assets.map(p=>new URL(p,self.registration.scope).href));
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(assets)));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('tttv-reader-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin||r.headers.has('Authorization'))return;
if(r.mode==='navigate'&&(u.pathname===new URL('./',self.registration.scope).pathname||u.pathname===new URL('./index.html',self.registration.scope).pathname)){e.respondWith(fetch(r).catch(async()=>{const c=await caches.open(CACHE);return await c.match('./index.html')||Response.error();}));return;}
if(!allowed.has(u.href))return;e.respondWith(caches.open(CACHE).then(async c=>{const cached=await c.match(r);return cached||fetch(r);}));});
self.addEventListener('message',e=>{if(e.data?.type==='TTTV_ACTIVATE_UPDATE')e.waitUntil(self.skipWaiting());});

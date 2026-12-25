const version='pig-race-three-v13-graphics'
const url=path=>new URL(path,self.registration.scope).href
const files=['index.html','world.js','three.min.js','assets/sculpt.js','assets/dirt_floorDiffuse.jpg','assets/dirt_floornor_gl.jpg','assets/grass_groundDiffuse.jpg','assets/grass_groundnor_gl.jpg','assets/meadow.jpg','assets/sunset.jpg','assets/oak.jpg'].map(url)
self.addEventListener('install',event=>event.waitUntil(caches.open(version).then(cache=>cache.addAll(files))))
self.addEventListener('message',event=>{if(event.data?.type==='ACTIVATE')self.skipWaiting()})
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
 const requestUrl=new URL(event.request.url);requestUrl.search='';requestUrl.hash=''
 const page=requestUrl.href===self.registration.scope?files[0]:requestUrl.href
 if(files.includes(page))event.respondWith(caches.open(version).then(cache=>cache.match(page)).then(hit=>hit||fetch(event.request)))
})

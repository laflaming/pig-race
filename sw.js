const version='pig-race-three-v11'
const url=path=>new URL(path,self.registration.scope).href
const files=['index.html','world.js','three.min.js','assets/sculpt.js','assets/dirt_floorDiffuse.jpg','assets/dirt_floornor_gl.jpg','assets/grass_groundDiffuse.jpg','assets/grass_groundnor_gl.jpg','assets/meadow.jpg','assets/sunset.jpg','assets/oak.jpg'].map(url)
self.addEventListener('install',event=>event.waitUntil(caches.open(version).then(cache=>cache.addAll(files))))
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()))
self.addEventListener('fetch',event=>{
 const page=event.request.url===self.registration.scope?files[0]:event.request.url
 if(files.includes(page))event.respondWith(caches.open(version).then(cache=>cache.match(page)).then(hit=>hit||fetch(event.request)))
})

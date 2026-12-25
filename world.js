'use strict'
const T=THREE,renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'})
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.12
const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.45,140)
scene.background=new T.Color(0xffefd7)
scene.fog=new T.FogExp2(0x8b9b73,.019)
function resize(){
 W=canvas.clientWidth;H=canvas.clientHeight
 renderer.setPixelRatio(Math.min(1.45,devicePixelRatio))
 renderer.setSize(W,H,false);camera.aspect=W/H;camera.updateProjectionMatrix()
}
resize();window.addEventListener('resize',resize)
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(state==='race')dialog(true)})
const sun=new T.DirectionalLight(0xffdeab,3.12)
sun.position.set(-10,9,-11);sun.target.position.set(0,0,-4)
sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
Object.assign(sun.shadow.camera,{left:-10,right:10,bottom:-11,top:11,near:.1,far:40})
sun.shadow.normalBias=.018;sun.shadow.bias=-.0003
const ambient=new T.HemisphereLight()
scene.add(sun,sun.target,ambient)
const rim=new T.DirectionalLight(0xffeed9,.75);rim.position.set(4,4,9);scene.add(rim)
let randSeed=348
function rand(){randSeed=randSeed*16807%2147483647;return randSeed/2147483647}
function texture(size,paint){
 const el=document.createElement('canvas');el.width=el.height=size
 paint(el.getContext('2d'),size)
 const tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace;return tex
}
const loader=new T.TextureLoader(),maps=[]
function photo(name,linear=false){
 let t=loader.load((window.embedded||{})[name]||'assets/'+name+'.jpg')
 if(!linear)t.colorSpace=T.SRGBColorSpace
 maps.push(t);return t
}
const skyTex=photo('meadow')
const reflection=loader.load('assets/meadow.jpg',t=>{
 t.colorSpace=T.SRGBColorSpace;t.mapping=T.EquirectangularReflectionMapping
 scene.environment=t
})
let graphics=localStorage.getItem('pigGraphics')||'auto'
function applyGraphics(){
 const low=graphics==='low',ultra=graphics==='high'
 renderer.setPixelRatio(Math.min(low?1:ultra?2:1.45,devicePixelRatio))
 renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
 const resolution=low?512:ultra?2048:1024
 sun.shadow.mapSize.set(resolution,resolution)
 if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}
 renderer.shadowMap.enabled=!low
}
const gfx=document.createElement('select')
gfx.setAttribute('aria-label','Качество графики')
gfx.style.cssText='position:fixed;right:14px;top:calc(24% + 52px);z-index:30;max-width:130px;background:#243c32e8;color:#fff3d2;border:1px solid #a5bba2;border-radius:12px;padding:10px;font:14px system-ui'
for(const [v,n] of [['auto','Графика · Авто'],['low','Эконом'],['med','Высокая'],['high','Ультра']]){
 const o=document.createElement('option');o.value=v;o.textContent=n;gfx.append(o)
}
gfx.value=graphics;gfx.onchange=()=>{graphics=gfx.value;localStorage.setItem('pigGraphics',graphics);applyGraphics()}
document.body.append(gfx)
applyGraphics()
window.addEventListener('resize',applyGraphics)
let graphicsFrames=0,graphicsElapsed=0,graphicsLast=performance.now()
function monitorGraphics(){
 const now=performance.now(),dt=now-graphicsLast;graphicsLast=now
 if(graphics!=='auto'||document.hidden||dt>250)return
 graphicsElapsed+=dt;graphicsFrames++
 if(graphicsElapsed>4000){
  if(graphicsFrames/graphicsElapsed*1000<26){
   renderer.setPixelRatio(1);renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
   renderer.shadowMap.enabled=false
  }
  graphicsElapsed=graphicsFrames=0
 }
}

const sky=new T.Mesh(new T.SphereGeometry(110,80,48),new T.MeshBasicMaterial({map:skyTex,side:T.BackSide,fog:false}))
scene.add(sky)
const sphere=new T.SphereGeometry(1,16,12),box=new T.BoxGeometry(),rock=new T.IcosahedronGeometry(1,1),cylinder=new T.CylinderGeometry(1,1,1,12)
function group(parent,x=0,y=0,z=0){
 let o=new T.Group();parent.add(o);o.position.set(x,y,z);return o
}
const mats=new Map()
function part(parent,geo,col,x,y,z,w,h,d){
 if(!mats.has(col))mats.set(col,new T.MeshStandardMaterial({color:col,roughness:.78}))
 let o=new T.Mesh(geo,mats.get(col));parent.add(o)
 o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=o.receiveShadow=true;return o
}
function ell(p,...v){return part(p,sphere,...v)}
function block(p,...v){return part(p,box,...v)}
function surface(grass){
 let prefix=grass?'grass_ground':'dirt_floor'
 let tex=photo(prefix+'Diffuse'),normal=photo(prefix+'nor_gl',true)
 for(let t of [tex,normal]){
 t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(grass?16:1,16);t.anisotropy=4
 }
 let o=new T.Mesh(new T.PlaneGeometry(grass?100:6.25,96,grass?8:80,48),new T.MeshStandardMaterial({map:tex,color:grass?0xadc981:0xe8c5a5,normalMap:normal,normalScale:new T.Vector2(.75,.75)}))
 if(!grass){
 let cols=[]
 for(let i=0;i<81*49;i++){
 let v=(i%81)%16,b=.68+.32*Math.sin(v/16*Math.PI)**.45
 cols.push(b,b,b)
 }
 o.geometry.setAttribute('color',new T.Float32BufferAttribute(cols,3));o.material.vertexColors=true
 }
 o.rotation.x=-Math.PI/2;o.position.set(0,grass?-.105:0,-36);o.receiveShadow=true;scene.add(o);return [tex,normal]
}
const field=surface(true),road=surface(false)
const shade=texture(64,(g,n)=>{
 let gr=g.createRadialGradient(32,32,1,32,32,32);gr.addColorStop(0,'#280f04c0');gr.addColorStop(1,'#280f0400');g.fillStyle=gr;g.fillRect(0,0,n,n)
})
function contact(parent,w,h){
 let o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}))
 o.rotation.x=-Math.PI/2;o.position.y=.009;parent.add(o);return o
}
// Batch repeated farm scenery into a handful of draw calls.
function batch(parent,geo,list,shadow=true){
 let obj=new T.InstancedMesh(geo,new T.MeshLambertMaterial(),list.length),tmp=new T.Object3D()
 list.forEach(([col,x,y,z,w,h,d,rx=0,ry=0,rz=0],i)=>{
 tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(rx,ry,rz);tmp.updateMatrix()
 obj.setMatrixAt(i,tmp.matrix);obj.setColorAt(i,new T.Color(col))
 })
 obj.castShadow=shadow;obj.receiveShadow=true;parent.add(obj);return obj
}
const crownTex=texture(256,(g,n)=>{
 for(let j=0;j<90;j++){
 let a=j*2.39,r=94*Math.sqrt(rand()),x=128+r*Math.sin(a),y=128+r*Math.cos(a)
 for(let i=0;i<55;i++){
 let v=rand()*6.28,d=rand()*27
 let lum=Math.floor(69+rand()*74+(245-y)*.34)
 g.fillStyle='rgb('+lum+','+lum+','+lum+')'
 g.beginPath();g.ellipse(x+Math.cos(v)*d,y+Math.sin(v)*d,2+rand()*4,1+rand()*2,v,0,7);g.fill()
 }
 }
})
const farm=group(scene),wood=[],leaves=[],grass=[],flowers=[],branches=[]
for(let side of [-1,1]){
 for(let i=-6;i<40;i++){
 let x=side*3.48,z=-2*i
 wood.push([0x704329,x,.5,z,.14,1.05,.14,0,0,rand()*.05])
 for(let y of [.32,.8])wood.push([0xae7747,x-side*.1,y,z-1,.086,.14,2.02])
 }
 const treeSeed=randSeed
 for(let i=0;i<16;i++){
 if(i===8)randSeed=treeSeed
 let x=side*(5.3+rand()**1.5*12),z=10-i*5+rand()*3,h=1.6+rand()*4.6
 let size=.45+rand()*.83,hue=.17+rand()*.1
 branches.push([0x4c3a28,x,h*.45,z,.24,h,.21,.03,0,.03])
 for(let j=0;j<20;j++){
 let a=j*2.4,r=Math.sqrt(rand())*2.35*size
 let cx=x+Math.cos(a)*r,cy=h+2.25*size-r+rand()*1.25,cz=z+Math.sin(a)*r
 let dx=cx-x,dy=cy-h*.54,dz=cz-z
 let length=Math.hypot(dx,dy,dz)
 branches.push([0x473b2c,x+dx/2,h*.54+dy/2,z+dz/2,.055,length,.055,Math.atan2(dz,dy),0,-Math.asin(dx/length)])
 for(let l=0;l<3;l++)leaves.push([new T.Color().setHSL(hue+rand()*.022,.46,.29+rand()*.23),cx,cy,cz,3.3*size,2.8*size,1,rand()-.5,l*1.04,rand()-.5])
 }
 }
 for(let i=0;i<2450;i++){
 let x=side*(3.125+rand()**2*5),z=10-rand()*80,h=.06+rand()*.32
 grass.push([new T.Color().setHSL(.175+rand()*.08,.55,.21+rand()*.23),x,h*.36,z,.02,h,.018,rand()-.5,rand()*6,rand()-.5])
 if(i%14===0)flowers.push([i%3?0xffdb4b:0xfff9db,x,h,z,.042,.024,.044])
 }
}
// Broken edges and scattered pebbles give a sense of speed close to the camera.
const stones=[]
for(let j=0;j<420;j++){
 let scale=.008+rand()**3*.049
 let x=(j%2?1:-1)*(3.13-rand()**3*3.13)
 stones.push([new T.Color().setHSL(.071+rand()*.03,.3,.22+rand()*.32),x,.002,7-rand()*40,scale,.42*scale,.8*scale,rand()*.2,rand()*6,0])
}
const gravel=batch(scene,new T.TetrahedronGeometry(1,0),stones,false)
const gravelNext=gravel.clone();scene.add(gravelNext)
const eveningSky=photo('sunset')
const timber=photo('oak')
timber.anisotropy=4
const skyGlow=texture(256,(g,n)=>{
 const glow=g.createRadialGradient(128,128,0,128,128,128)
 for(let [at,col] of [[0,'#fffffa'],[.057,'#fffff8'],[.065,'#ffecabb5'],[.14,'#ffc45d80'],[.38,'#ffa04b40'],[1,'#ff995500']])glow.addColorStop(at,col)
 g.fillStyle=glow;g.fillRect(0,0,n,n)
})
const sunOffset=new T.Vector3(-7,7,-66)
const sunDisc=new T.Sprite(new T.SpriteMaterial({map:skyGlow,fog:false,depthWrite:false,blending:T.AdditiveBlending}))
sunDisc.scale.set(35,35,1);scene.add(sunDisc)
let evening=read('daytime')!==1
function lighting(){
 $('daytime').textContent=evening?'☀  Закат':'☀  День'
 $('daytime').setAttribute('aria-pressed',String(evening))
 sky.material.map=evening?eveningSky:skyTex
 sky.rotation.y=evening?.85:3.76
 sunDisc.visible=evening
 scene.fog.color.setHex(evening?0xffbe83:0xbdc8b7)
 scene.fog.density=evening?.019:.014
 sun.color.setHex(evening?0xffb16a:0xffe6c1)
 sun.intensity=evening?5.2:3.35
 if(evening)sun.position.set(-4,6,-17)
 else sun.position.set(-10,11,-11)
 ambient.color.setHex(evening?0xb1c8f9:0xc9e4ff)
 ambient.groundColor.setHex(evening?0xc38667:0xe2bf91)
 ambient.intensity=evening?1.38:1.55
}
$('daytime').onclick=()=>{evening=!evening;save('daytime',evening?2:1);lighting()}
lighting()
// Tapered grass and flower clusters share a single cutout texture.
const meadowTex=texture(256,g=>{
 for(let j=0;j<90;j++){
 let x=25+rand()*206,tip=x+rand()*61-30,h=64+rand()*106
 g.fillStyle=['#a6be48','#668936','#d4c35a','#41591f'][j%4]
 g.beginPath();g.moveTo(x,256);g.quadraticCurveTo(x,256-h*.7,tip,256-h)
 g.quadraticCurveTo(x+6,256-h*.7,x+5,256);g.fill()
 }
 for(let j=0;j<19;j++){
 let x=18+rand()*220,y=18+rand()*110
 g.strokeStyle='#7d9637';g.lineWidth=2;g.beginPath();g.moveTo(x,256);g.lineTo(x,y);g.stroke()
 for(let k=0;k<6;k++){
 let a=k*Math.PI/3
 g.fillStyle=j%3?'#fff5cd':'#ffb024'
 g.beginPath();g.ellipse(x+Math.cos(a)*6,y+Math.sin(a)*6,6,3,a,0,Math.PI*2);g.fill()
 }
 g.fillStyle='#ff9807';g.beginPath();g.arc(x,y,4,0,7);g.fill()
 }
})
const border=[]
for(let side of [-1,1])for(let i=0;i<167;i++){
 let z=8-i*40/167,x=side*(3.25+rand()**2*1.6),height=.26+rand()*.45
 if(Math.sin(z*.84+side)<-.6)continue
 for(let a of [-1,1])border.push([0xffffff,x,height*.5-.065,z,.73,height,1,0,a*.97,0])
}
const verge=batch(scene,new T.PlaneGeometry(),border,false)
Object.assign(verge.material,{side:T.DoubleSide,map:meadowTex,alphaTest:.37})
const nextVerge=verge.clone();scene.add(nextVerge)
const posts=batch(farm,box,wood.filter(v=>v[5]>1))
const rails=batch(farm,box,wood.filter(v=>v[5]<1))
const railGeo=box.clone(),railUV=railGeo.attributes.uv
for(let i=0;i<railUV.count;i++)railUV.setXY(i,railUV.getY(i)*.19,railUV.getX(i))
rails.geometry=railGeo
for(let [fence,map] of [[posts,timber],[rails,timber]]){
 fence.material.map=map
 fence.material.color.setRGB(2.4,2.25,2.15)
}

batch(farm,new T.CylinderGeometry(.28,1,1,6),branches)
const crowns=batch(farm,new T.PlaneGeometry(),leaves)
Object.assign(crowns.material,{map:crownTex,side:T.DoubleSide,alphaTest:.39})
batch(farm,new T.ConeGeometry(1,1,3),grass,false)
const horizon=[]
for(let j=0;j<175;j++){
 let x=rand()*96-48,z=-43-rand()*23,height=(1.9+rand()*5.6+Math.sin(x*.41)*1.25)*(.37+.63*T.MathUtils.smoothstep(Math.abs(x),1,12))
 horizon.push([new T.Color().setHSL(.19+rand()*.07,.45,.17+rand()*.18),x,height*.36,z,4+rand()*5,height*1.3,1,0,rand()-.5,0])
}
for(let i=-12;i<=12;i++){
 let h=5+3*Math.sin(i*.68)+2*Math.cos(i*.29)
 horizon.push([0x586145,i*4,h*.3,-74,12,h*1.35,1,0,0,0])
}
const woods=batch(scene,new T.PlaneGeometry(),horizon,false);woods.material=crowns.material
const barn=group(farm,9,0,-22)
block(barn,0xa53d27,0,2,0,7,4,8)
for(let a of [-1,1]){
 block(barn,0x423e37,a*1.9,4.85,0,4.6,.24,8.6).rotation.z=-a*.5
 block(barn,0xf6edd8,a*1.56,1.6,4.04,.17,3.2,.15)
 block(barn,0xf7eedb,a*.73,1.55,4.12,.13,3.37,.1).rotation.z=a*.45
}
block(barn,0x783623,0,1.55,4,3,3.1,.08)
block(barn,0xf7edd5,0,3.19,4.07,3.4,.17,.13)
block(barn,0xb64c2b,0,3.5,0,3.8,3.8,7.99).rotation.z=.785
const hide=texture(512,(g,n)=>{
 g.fillStyle='#fffbf6';g.fillRect(0,0,n,n)
 for(let i=0;i<33000;i++){
 let x=rand()*n,y=rand()*n
 if(i<260){
 let r=rand()*18+2,gr=g.createRadialGradient(x,y,0,x,y,r)
 gr.addColorStop(0,'#9b453329');gr.addColorStop(1,'#994d3200')
 g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r)
 }else{g.fillStyle=rand()<.52?'#512c1c42':'#ffffffad';g.fillRect(x,y,.76,rand()*3.5)}
 }
})
hide.wrapS=hide.wrapT=T.RepeatWrapping
// Shared joint layout, separate silhouettes. Dimensions never affect the collision rules.
const builds=[
 {width:1.09,height:.96,length:.96,belly:.105,haunch:.02,face:1.12,nose:.98,ear:.24,curl:1.18,tilt:.08},
 {width:.87,height:1.12,length:1.06,belly:-.09,haunch:.04,face:1.04,nose:1.13,ear:.295,curl:.8,tilt:-.13},
 {width:1.03,height:1.01,length:1.09,belly:.02,haunch:.13,face:1.08,nose:1.06,ear:.17,curl:1.05,tilt:.14},
 {width:1.14,height:1.07,length:.95,belly:.1,haunch:.14,face:1.14,nose:.94,ear:.19,curl:1.27,tilt:-.05},
 {width:.96,height:.89,length:.9,belly:.08,haunch:.04,face:1.14,nose:.92,ear:.31,curl:1,tilt:-.16}
]
function pigModel(k){
 const spec=builds[k]
 const root=group(scene),shadow=contact(root,1.42,2.4),body=group(root),legs=[],ears=[]
 const skinGeo=new T.BufferGeometry(),verts=anatomy.v
 const shape=verts.slice()
 for(let i=0;i<shape.length;i+=3){
 let x=verts[i],y=verts[i+1],z=verts[i+2]
 const smooth=T.MathUtils.smoothstep,leg=smooth(y,.16,.53)
 const belly=Math.exp(-((z+.07)**2)*7)*spec.belly
 const rump=Math.exp(-((z+.53)**2)*16)*spec.haunch
 const cheek=Math.exp(-((z-.83)**2)*70-((y-.54)**2)*84)
 shape[i]=x*(1+leg*(belly+rump)+.045*cheek)
 shape[i+1]=y+leg*(belly*(y-.59)+rump*.39)+smooth(z,.53,.76)*(.027+.018*cheek)
 }
 skinGeo.setAttribute('position',new T.Float32BufferAttribute(shape,3));skinGeo.setIndex(anatomy.i);skinGeo.computeVertexNormals()
 const bones=[]
 function bone(parent,x,y,z){
  const b=new T.Bone();bones.push(b);parent.add(b);b.position.set(x,y,z);return b
 }
 const base=bone(body,0,0,0),head=bone(base,0,.62,.56)
 let tone=['#f5c3b4','#b7704a','#d7a875','#51483f','#fce5d2'][k]
 for(let a of [-1,1])for(let b of [-1,1]){
 let joint=bone(base,a*.2,.531,b===1?.4:-.51),ankle=bone(joint,0,-.27,b===1?0:-.055)
 legs.push({joint,ankle,a,b})
 for(let j of [-1,1])ell(ankle,0x523c31,j*.024,-.211,.022,.035,.057,.086).rotation.x=.22
 }
 const uv=[],idx=[],weights=[],shades=[],hair=[]
 let smooth=T.MathUtils.smoothstep
 for(let i=0;i<verts.length;i+=3){
 let x=verts[i],y=verts[i+1],z=verts[i+2],a=x>0?1:-1,b=z>0?1:-1
 let j=2+(x>0?4:0)+(z>0?2:0)
 let h=smooth(z,.46,.74),l=(1-smooth(y,.21,.53))*smooth(Math.abs(z),.18,.36)*(1-smooth(z,.51,.63)),f=1-smooth(y,.2,.34)
 idx.push(0,1,j,j+1);weights.push(1-h-l,h,l*(1-f),l*f)
 uv.push(z*.87+x*.19,Math.atan2(x,y-.58)/Math.PI+.5)
 let col=new T.Color(tone)
 if(k===2)col.lerp(new T.Color(0xeed6ba),smooth(y,.68,.81)*(1-smooth(Math.abs(x),.04,.105)))
 if(k===3)col.lerp(new T.Color(0xf5c1bb),smooth(z,.77,1.08))
 const blush=Math.hypot((Math.abs(x)-.212),y-.518,z-.864)
 col.lerp(new T.Color(0xe89289),.24*(1-smooth(blush,.03,.109)))
 let eye=Math.hypot((Math.abs(x)-.212)*.85,y-.622,z-.862)
 col.lerp(new T.Color(0x774039),.34*(1-smooth(eye,.024,.088)))
 col.lerp(new T.Color(0xe78578),.52*smooth(z,.9,1.17))
 col.multiplyScalar((.54+.46*smooth(y,.04,.65))*(.97+rand()*.03))
 shades.push(col.r,col.g,col.b)
 if(y>.52&&z<.54&&rand()<.68){
 let n=skinGeo.attributes.normal
 hair.push(shape[i],shape[i+1],z,shape[i]+n.getX(i/3)*.008,shape[i+1]+n.getY(i/3)*.012,z-.02*rand())
 }
 }
 for(let [name,v,n] of [['uv',uv,2],['color',shades,3],['skinWeight',weights,4]])skinGeo.setAttribute(name,new T.Float32BufferAttribute(v,n))
 skinGeo.setAttribute('skinIndex',new T.Uint16BufferAttribute(idx,4))
 const mesh=new T.SkinnedMesh(skinGeo,new T.MeshStandardMaterial({map:hide,vertexColors:true,bumpMap:hide,bumpScale:.002,roughness:.56,envMapIntensity:.35}))
 // Sample markings in rest coordinates so the edges stay smooth during animation.
 if(k===4||k===1){
  mesh.material.customProgramCacheKey=()=> 'coat'+k
  mesh.material.onBeforeCompile=shader=>{
   shader.uniforms.spotColor={value:new T.Color(k===4?0x362a25:0x753922)}
   shader.vertexShader='varying vec3 restPos;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nrestPos=position;')
   shader.fragmentShader='varying vec3 restPos; uniform vec3 spotColor;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 pointOnHide=restPos;
    float p=sin(pointOnHide.x*9.+pointOnHide.y*6.)*cos(pointOnHide.z*8.)+.58*sin(pointOnHide.z*13.+pointOnHide.y*10.)+.035*sin(pointOnHide.y*160.+pointOnHide.z*65.);
    diffuseColor.rgb=mix(diffuseColor.rgb,spotColor,smoothstep(.57,.74,p)*(1.-smoothstep(.38,.57,pointOnHide.z)));`)
  }
 }
 body.add(mesh);body.updateMatrixWorld(true);mesh.bind(new T.Skeleton(bones));mesh.castShadow=mesh.receiveShadow=true
 // Short guard hairs follow the surface normal and lie towards the rump.
 const na=skinGeo.attributes.normal
 for(let j=0;j<anatomy.i.length;j+=3){
  let a=anatomy.i[j],b=anatomy.i[j+1],c=anatomy.i[j+2]
  if(verts[3*a+1]<.37||verts[3*a+2]>.44)continue
  let r=rand(),q=(1-r)*rand()
  let xyz=[0,1,2].map(n=>shape[3*a+n]*r+shape[3*b+n]*q+shape[3*c+n]*(1-r-q))
  let len=.004+.008*rand()
  hair.push(...xyz,xyz[0]+na.getX(a)*len,xyz[1]+na.getY(a)*len,xyz[2]-.019*rand())
 }
 const fuzz=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(hair,3)),new T.LineBasicMaterial({color:[0xffe6ce,0xe9a46e,0xffdb9e,0xac9787,0xf5dfcc][k],transparent:true,opacity:.14,depthWrite:false}))
 body.add(fuzz)
 body.scale.set(spec.width,spec.height,spec.length)
 shadow.scale.set(spec.width,spec.length,1)
 head.scale.set(spec.face/spec.width,spec.face/spec.height,spec.nose/spec.length)
 head.position.y+=.012
 // Rounded nasal disc with inset, pigmented nostrils, continuous across the rim.
 const snout=group(head,0,-.116,.599)
 snout.scale.set([1,.96,1.02,1.07,.95][k],1,1/spec.nose)
 const disc=new T.SphereGeometry(1,64,42),pos=disc.attributes.position,skinColors=[]
 const flesh=new T.Color([0xef9b94,0xce806e,0xe89c8c,0x966965,0xf2aca1][k])
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
  const dist=Math.hypot((Math.abs(x)-.436+y*.062)/.207,(y-.02)/.38)
  const hole=(1-smooth(dist,.52,1.13))*smooth(z,.01,.46)
  const rim=Math.exp(-((dist-1.11)**2)*22)*smooth(z,.01,.53)
  pos.setXYZ(i,x*.135*(1-.055*y),y*.093,.059*Math.sign(z)*Math.pow(Math.abs(z),.51)-.035*hole+.004*rim-.009*y)
  const c=flesh.clone().lerp(new T.Color(0x261010),hole**.39).multiplyScalar(.92+.08*rand()+.085*rim)
  skinColors.push(c.r,c.g,c.b)
 }
 disc.setAttribute('color',new T.Float32BufferAttribute(skinColors,3));disc.computeVertexNormals()
 const muzzle=new T.Mesh(disc,new T.MeshStandardMaterial({vertexColors:true,bumpMap:hide,bumpScale:.0018,roughness:.3,envMapIntensity:.7}))
 muzzle.castShadow=true;snout.add(muzzle)
 const eyes=[]
 // Short whiskers below the bridge, attached to the moving snout.
 const whiskers=[]
 for(let a of [-1,1])for(let n=0;n<11;n++){
  let y=rand()*.064-.048,z=-.048-rand()*.057
  whiskers.push(a*.119,y,z,a*(.142+rand()*.025),y-.012,z+.039)
 }
 snout.add(new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(whiskers,3)),new T.LineBasicMaterial({color:0xffe5bf,transparent:true,opacity:.29})))
 const proxy=new T.Mesh(skinGeo,new T.MeshBasicMaterial({side:T.DoubleSide}))
 for(let a of [-1,1]){
 // Place eyelids on the actual surface of the cheek.
 const hit=new T.Raycaster(new T.Vector3(a,.668,.86),new T.Vector3(-a,0,0)).intersectObject(proxy)[0]
 const eye=group(head,hit.point.x-a*.005,.048,.3);eyes.push(eye)
 eye.rotation.y=a*.86
 ell(eye,0x3e261c,0,0,0,.033,.026,.022).material.roughness=.15
 ell(eye,0x140f0f,-a*.003,0,.011,.021,.022,.015)
 ell(eye,0xfaf1d9,-.009,.012,.024,.0046,.0046,.003).material.emissive.setHex(0x999999)
 for(let upper of [1,-1]){
  const curve=new T.CatmullRomCurve3(Array.from({length:9},(_,j)=>{
   let t=(j-4)/4
   return new T.Vector3(t*.041,upper*(1-t*t)*(upper>0?.024:.021)+t*a*.004,.009-.015*t*t)
  }))
  const lid=new T.Mesh(new T.TubeGeometry(curve,12,upper>0?.007:.005,6),new T.MeshStandardMaterial({color:new T.Color(tone).multiplyScalar(.61)}))
  eye.add(lid)
 }
 let ear=group(head,a*.158,.19,.097);ears.push(ear)
 ear.scale.z=spec.face/spec.nose
 const v=[],ix=[],cs=[]
 for(let j=0;j<=12;j++)for(let q=0;q<=10;q++){
  let t=j/12,u=q/5-1
  const spread=[.143,.082,.241,.205,.117][k]
  const fold=k===2?.275:k===4&&a===1?.28:k===3?.055:.016
  const taper=[.55,1.16,.52,.33,.74][k]
  let w=(.082+.035*Math.sin(t*3.14))*Math.pow(1-t*t,taper)+.002
  let y=t*spec.ear-.023*u*u-fold*t*t+.052*Math.sin(Math.PI*t)
  v.push(a*(w*u+spread*t),y,.055*u*u+.092*t*t+fold*.5*t-.05*Math.sin(t*3.14)+u*.018)
  let col=new T.Color(k===3?0x965e54:0xda8981).lerp(new T.Color(tone),smooth(Math.abs(u),.5,.91))
  cs.push(col.r,col.g,col.b)
  let i=j*11+q;if(j&&q)ix.push(i-12,i-11,i,i-12,i,i-1)
 }
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('color',new T.Float32BufferAttribute(cs,3));geo.setIndex(ix);geo.computeVertexNormals()
 let flap=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}));ear.add(flap);flap.castShadow=true
 const rimPath=[]
 for(let j=0;j<=24;j++){
   let offset=(Math.min(j,24-j)*11+(j>12?10:0))*3
   rimPath.push(new T.Vector3().fromArray(v,offset))
 }
 const border=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(rimPath),28,.006,6),mats.get(tone)||new T.MeshStandardMaterial({color:tone}))
 ear.add(border)
 }
 let pts=[]
 for(let i=0;i<=36;i++){
 let t=i/36,angle=t*[8.5,6.8,10,8,11][k];pts.push(new T.Vector3(.061*Math.sin(angle)*spec.curl,.073-.065*Math.cos(angle)*spec.curl,-.16*t))
 }
 const tail=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),32,.015,7),new T.MeshStandardMaterial({color:tone}))
 body.add(tail);tail.position.set(0,.714,-.787);tail.castShadow=true
 return {root,body,shadow,head,legs,ears,tail,fuzz,eyes,muzzle}
}
const herd=names.map((_,k)=>pigModel(k))
function animatePig(p,menuView){
 let {root,body,head,legs,ears,tail,shadow}=herd[p.skin]
 root.visible=true;herd[p.skin].fuzz.visible=menuView
 let face=herd[p.skin]
 const blink=Math.max(.04,Math.min(1,Math.abs((clock+p.skin*.64)%3.8-2.6)*11))
 for(let eye of face.eyes)eye.scale.y=blink
 face.muzzle.scale.y=1+.021*Math.sin(clock*6)
 let running=!menuView&&count<=0
 let t=running?(p.phase||0):clock*2
 const spec=builds[p.skin],air=T.MathUtils.smoothstep(p.z,0,.68)
 const settle=Math.min(1,(p.landedAgo??1)/.19)
 const compression=Math.sin(Math.PI*settle)*(1-settle)*1.5
 const turn=running&&p===player?(p.lean||0):0
 root.position.set(p.x*1.25,0,menuView?0:player.d-p.d)
 root.rotation.y=menuView?-.75+.19*Math.sin(clock*.7):Math.PI-turn*.23
 body.position.y=p.z
 body.rotation.x=running?-.038*Math.sin(t*2)*(1-air)-.025*(p.vy||0)*air+.044*compression:0
 body.rotation.z=running?.027*Math.sin(t)*(1-air)+turn*.11:0
 head.rotation.x=running?.049*Math.sin(t*2-.5)+.058*compression:.065*Math.sin(t)+.055*Math.sin(.63*t)
 head.rotation.y=menuView?.15+.1*Math.sin(t*.6):.028*Math.sin(t)-.14*turn
 head.rotation.z=menuView?spec.tilt*.35+.035*Math.sin(clock*1.6):-.04*turn
 const pace=T.MathUtils.smoothstep(p.speed||0,3,11)
 for(let {joint,ankle,a,b} of legs){
  if(!running){joint.rotation.x=ankle.rotation.x=0;continue}
  // Offset diagonal pairs. Keep the planted hoof moving back at track speed.
  const phase=t+(a*b<0?Math.PI:0)+b*.13
  const phi=Math.atan2(Math.sin(phase),Math.cos(phase))
  const step=p.stride||2
  const half=Math.PI*.34/step
  const foot=T.MathUtils.clamp(phi,-half,half)*step/(Math.PI*2*spec.length)
  const recovery=Math.max(0,(Math.abs(phi)-half)/(Math.PI-half))
  const swing=Math.sin(recovery*Math.PI)
  let travel=foot*(1-recovery*recovery)+Math.sign(phi)*(.13+.06*pace)*swing
  let reach=.46-.103*recovery-.048*compression
  // Solve the two bone chain in the sagittal plane, including the rear hock offset.
  const hock=b<0?.055:0
  const upper=Math.hypot(.27,hock),lower=Math.hypot(.211,.022)
  const flex=b*Math.acos(T.MathUtils.clamp((reach*reach+travel*travel-upper*upper-lower*lower)/(2*upper*lower),-.08,1))
  const jointAngle=Math.atan2(travel,reach)-Math.atan2(lower*Math.sin(flex),upper+lower*Math.cos(flex))-Math.atan2(hock,.27)
  const ankleAngle=flex+Math.atan2(hock,.27)+Math.atan2(.022,.211)
  joint.rotation.x=T.MathUtils.lerp(jointAngle,-b*.39+.1*a,air)
  ankle.rotation.x=T.MathUtils.lerp(ankleAngle,b*1.13,air)
 }
 // Find the lowest point of each oriented hoof ellipsoid, then align the stance to the dirt.
 body.updateMatrix();root.updateMatrix()
 let floor=Infinity
 for(const {ankle} of legs){
  ankle.updateWorldMatrix(true,false)
  for(const hoof of ankle.children){
   hoof.updateWorldMatrix(false,false)
   const m=hoof.matrixWorld.elements
   floor=Math.min(floor,m[13]-Math.hypot(m[1],m[5],m[9]))
  }
 }
 body.position.y+=p.z-floor
 ears.forEach((ear,j)=>ear.rotation.x=.09+Math.sin(t*2+j-.54)*.09+.1*Math.sin(clock*2.6+j)+.21*compression-.15*air)
 tail.rotation.z=.085*Math.sin(t);shadow.material.opacity=1/(1+p.z*2)
}
const hazardPaint=texture(256,g=>{
 g.fillStyle='#d63213';g.fillRect(0,0,256,256)
 for(let i=-1;i<5;i++){
 let x=i*64
 g.fillStyle='#fff4cc';g.beginPath();g.moveTo(x,0);g.lineTo(x+31,0);g.lineTo(x+4,256);g.lineTo(x-27,256);g.fill()
 }
 for(let j=0;j<800;j++){g.fillStyle='#45230933';g.fillRect(rand()*256,rand()*256,rand()*5,rand()*2)}
})
hazardPaint.anisotropy=8
const warningMat=new T.MeshStandardMaterial({map:hazardPaint,emissiveMap:hazardPaint,emissive:0xffffff,emissiveIntensity:.35})
const wet=new T.MeshStandardMaterial({color:0x43251b,roughness:.13,metalness:.1})
const wetShape=new T.Shape()
for(let i=0;i<60;i++){
 let t=i*Math.PI/30,r=.91+.047*Math.sin(7*t)+.042*Math.cos(11*t)
 wetShape[i?'lineTo':'moveTo'](.63*r*Math.cos(t),1.06*r*Math.sin(t))
}
const puddleGeo=new T.ShapeGeometry(wetShape)
function banner(o){
 const arch=[],cloth=[]
 for(let a of [-1,1]){
 arch.push([0x522d17,3.04*a,2.32,0,.2,4.64,.24])
 for(let i=0;i<10;i++)arch.push([i%2?0xffefe0:0xc81c0e,3.04*a,.22+i*.43,.13,.21,.43,.04])
 for(let i=0;i<6;i++)arch.push([0x713914,a*3.23,1.31,3+i*3,.067,2.62,.067])
 }
 arch.push([0x522d17,0,3.97,0,6.14,1.1,.19])
 for(let j=0;j<24;j++)for(let k=0;k<3;k++){
 const color=(k+j)%2?0x15151a:0xfffdf1
 cloth.push([color,(j-11.5)*.26,.014,k*.26-.26,.26,.02,.26])
 if(j<5||j>=19)cloth.push([color,(j-11.5)*.26,3.65+k*.32,.12,.26,.32,.045])
 }
 batch(o,box,arch);batch(o,box,cloth,false)
 const label=texture(512,g=>{
 g.fillStyle='#bd2413';g.fillRect(0,0,512,512)
 g.fillStyle='#fff6dd';g.textAlign='center';g.font='900 110px system-ui';g.scale(1,3.6);g.fillText('ФИНИШ',256,111,480)
 })
 label.anisotropy=8;label.minFilter=T.LinearFilter
 let flag=new T.Mesh(new T.PlaneGeometry(3.64,.96),new T.MeshBasicMaterial({map:label}))
 flag.position.set(0,3.97,.13);o.add(flag)
 let v=[],colors=[]
 for(let a of [-1,1])for(let i=0;i<36;i++){
 let z=i*.5,y=z<3?4.44-.62*z:2.58-.22*Math.sin(Math.PI*(z%3)/3)
 let c=new T.Color([0xff4715,0xffd12b,0xfff8cf,0x147572][i%4])
 v.push(a*3.23,y,z,a*3.23,y,z+.48,a*3.12,y-.6,z+.21)
 for(let j=0;j<3;j++)colors.push(c.r,c.g,c.b)
 }
 const flags=new T.BufferGeometry()
 flags.setAttribute('position',new T.Float32BufferAttribute(v,3));flags.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 o.add(new T.Mesh(flags,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})))
}
const pools={},used={}
function object(kind){
 if(!pools[kind])pools[kind]=[]
 let index=used[kind]||0;used[kind]=index+1
 if(pools[kind][index])return pools[kind][index]
 let o=group(scene)
 pools[kind].push(o)
 if(kind==='gate'){
 const frame=[]
 for(let a of [-1,1]){
 frame.push([0x553218,a*.47,.35,0,.13,.7,.14],[0x573721,a*.47,.055,0,.18,.11,.62],[0xffb400,a*.47,.29,.08,.14,.12,.04])
 }
 frame.push([0x472115,0,.53,0,1.19,.39,.17])
 batch(o,box,frame)
 const plank=new T.Mesh(new T.PlaneGeometry(1.15,.32),warningMat)
 plank.position.set(0,.535,.09);o.add(plank)
 }else if(kind==='mud'){
 const pool=new T.Mesh(puddleGeo,wet);pool.rotation.x=-Math.PI/2;pool.position.y=.024;pool.receiveShadow=true;o.add(pool)
 let rim=[]
 for(let j=0;j<31;j++){
 let t=j*2.4
 rim.push([j%2?0x6a3925:0x54311f,.56*Math.sin(t),.012,.98*Math.cos(t),.064+rand()*.067,.025+rand()*.044,.095,0,t,0])
 }
 batch(o,new T.IcosahedronGeometry(1,0),rim,false)
 for(let j=0;j<2;j++){
 let arc=new T.Mesh(new T.RingGeometry(.19,.203,22,1,.1,3.8),new T.MeshBasicMaterial({color:0xe9c296,transparent:true,opacity:.46}))
 arc.rotation.x=-Math.PI/2;arc.position.set(.13-j*.31,.029,j*.79-.37);o.add(arc)
 }
 }else if(kind==='finish'){
 banner(o)
 }else{
 let gold=kind==='gold'
 let fruit=ell(o,gold?0xffbf13:0xd7180d,0,0,0,.28,.31,.28)
 fruit.material.roughness=.29
 if(gold)ell(o,0x965216,0,.2,0,.31,.16,.31)
 part(o,cylinder,0x462512,0,.31,0,.03,.2,.03).rotation.z=.22
 ell(o,0x50912a,.12,.365,0,.17,.046,.078).rotation.z=.37
 }
 return o
}
const chef=group(scene),arms=[]
ell(chef,0xf4eee2,0,.98,0,.4,.51,.28)
ell(chef,0xb66e49,0,1.58,0,.233,.267,.23)
part(chef,cylinder,0xfaf5e9,0,1.84,0,.235,.32,.235)
for(let i=-1;i<=1;i++)ell(chef,0xfffcf5,i*.17,2.01,.01,.17,.15,.25)
for(let a of [-1,1]){
 const arm=group(chef,a*.4,1.29,0);arms.push(arm)
 ell(arm,0xeee9db,0,-.17,0,.113,.265,.12)
 ell(arm,0xc17a53,0,-.42,-.11,.087,.1,.195)
 ell(chef,0x282323,a*.17,.39,0,.14,.42,.14)
}
const dustTex=texture(64,g=>{
 let grad=g.createRadialGradient(32,32,1,32,32,32)
 grad.addColorStop(0,'#ffdea879');grad.addColorStop(1,'#daa87800')
 g.fillStyle=grad;g.fillRect(0,0,64,64)
})
const dustGeo=new T.BufferGeometry(),dustPos=new T.BufferAttribute(new Float32Array(3*60),3)
dustGeo.setAttribute('position',dustPos)
const dust=new T.Points(dustGeo,new T.PointsMaterial({map:dustTex,transparent:true,opacity:.43,size:.57,depthWrite:false}))
dust.frustumCulled=false;scene.add(dust)
function trail(){
 dust.visible=state!=='menu'&&count<=0
 if(!dust.visible)return
 let n=0
 for(let pig of [player,...bots]){
  if(pig.z>.16||pig.d<1||Math.abs(player.d-pig.d)>17)continue
  for(let i=0;i<12;i++){
   let age=(pig.d*.48+i/12)%1
   let x=pig.x*1.25+(i%2?1:-1)*(.18+.21*age)+.11*Math.sin(i*9)
   dustPos.setXYZ(n++,x,.06+.31*age*(1-age),player.d-pig.d+.57+age*1.62)
  }
 }
 dustGeo.setDrawRange(0,n);dustPos.needsUpdate=true
}
function draw(){
 monitorGraphics()
 trail()
 const intro=state==='menu',wide=W>H,d=intro?0:player.d
  rim.intensity=intro?1.58:evening?.9:.73
 let fov=wide?49:60
 camera.fov=fov
 if(intro){
 let distance=Math.max(2.65,1.86/camera.aspect)
 camera.position.set(0,.96,distance)
 camera.lookAt(wide?.72:-.15,wide?.62:.575,0)
 }else{
 let follow=T.MathUtils.smoothstep(d,1,19),distance=Math.max(wide?4.7:6.7,(4.72-.93*follow)/camera.aspect)
 camera.position.set(player.x*(.4+.22*follow),distance*.57,distance)
 camera.lookAt(player.x*(.28+.23*follow),.42,-distance*.84)
 }
 camera.updateProjectionMatrix();sky.position.copy(camera.position);sky.position.y-=evening?3:9.5
 sunDisc.position.copy(camera.position);sunDisc.position.add(sunOffset)
 verge.position.z=gravel.position.z=d%40;nextVerge.position.z=d%40-40
 chef.visible=!intro&&mode===1&&lead<5
 if(chef.visible){
 chef.position.set(player.x*1.25+.8,.04*Math.sin(clock*18),1.6+lead)
 arms[0].rotation.x=Math.sin(clock*9);arms[1].rotation.x=-arms[0].rotation.x
 }
 for(let tex of [...field,...road])tex.offset.y=d/6%1
 gravel.position.z=d%40;gravelNext.position.z=d%40-40;farm.position.z=d%40;barn.position.z=(d+48)%80-70-farm.position.z
 for(let pig of herd)pig.root.visible=false
 for(let key in pools){used[key]=0;for(let obj of pools[key])obj.visible=false}
 if(intro)animatePig({skin,x:0,z:0},true)
 else{
 animatePig(player,false)
 for(let b of bots)if(b.d-d> -2.5&&b.d-d<36&&!(b.d<d&&Math.abs(player.x-b.x)<.7))animatePig(b,false)
 for(let i of items){
 if(i.used||i.d-d>48||i.d-d< -3)continue
 let o=object(i.kind);o.visible=true;o.position.set(i.x*1.25,0,d-i.d)
 if(i.kind==='apple'||i.kind==='gold'){o.position.y=.83+.1*Math.sin(clock*4+i.d);o.rotation.y=clock*2}
 }
 if(!mode&&d>232){let finish=object('finish');finish.visible=true;finish.position.z=d-300}
 }
 renderer.render(scene,camera)
}

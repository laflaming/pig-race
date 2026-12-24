import bpy,math,json,os
from math import sin,cos,pi
bpy.ops.wm.read_factory_settings(use_empty=True)
def blob(x,y,z,a,b,c,rot=0):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=28,ring_count=18,location=(x,y,z))
 o=bpy.context.object;o.scale=(a,b,c);o.rotation_euler.x=rot
def loft(rings):
 v=[];f=[];n=40
 for j,(z,y,w,h) in enumerate(rings):
  for i in range(n):
   t=2*pi*i/n;v.append((w*cos(t)*(1-.11*sin(t)),y+h*sin(t),z))
   k=j*n+i;q=j*n+(i+1)%n
   if j:f.append((k-n,q-n,q,k))
 f.append(tuple(reversed(range(n))));f.append(tuple(range(len(v)-n,len(v))))
 m=bpy.data.meshes.new('Silhouette');m.from_pydata(v,[],f);m.update()
 o=bpy.data.objects.new('Piglet',m);bpy.context.collection.objects.link(o);return o
o=loft([(-.84,.61,.025,.06),(-.78,.6,.18,.23),(-.66,.59,.294,.335),(-.48,.61,.34,.368),(-.22,.615,.354,.373),(.03,.61,.36,.374),(.27,.615,.344,.36),(.44,.62,.316,.329),(.57,.633,.287,.295),(.69,.627,.281,.297),(.78,.608,.263,.269),(.86,.566,.226,.217),(.94,.515,.179,.159),(1.04,.476,.135,.119),(1.13,.478,.128,.108),(1.17,.48,.09,.078)])
for a in (-1,1):
 blob(.125*a,.487,.785,.145,.16,.174)
 blob(.196*a,.477,-.51,.161,.306,.214,.19)
 blob(.202*a,.311,-.533,.09,.19,.108,.39)
 blob(.207*a,.176,-.565,.058,.14,.064,-.19)
 blob(.2*a,.475,.385,.134,.251,.149,-.1)
 blob(.2*a,.298,.387,.085,.168,.083,-.18)
 blob(.2*a,.161,.407,.057,.127,.062,.18)
blob(0,.394,.91,.152,.085,.185,.05)
bpy.ops.object.select_all(action='SELECT');bpy.context.view_layer.objects.active=o;bpy.ops.object.join()
o.data.remesh_voxel_size=.012
bpy.ops.object.voxel_remesh()
def apply(t,**params):
 m=o.modifiers.new(t,t)
 for k,v in params.items():setattr(m,k,v)
 bpy.ops.object.modifier_apply(modifier=m.name)
apply('SMOOTH',factor=.82,iterations=13)
apply('DECIMATE',ratio=min(1,9300/sum(len(f.vertices)-2 for f in o.data.polygons)))
apply('TRIANGULATE')
bpy.ops.object.shade_smooth()
data={'v':[round(x,5) for v in o.data.vertices for x in v.co],'i':[i for f in o.data.polygons for i in f.vertices]}
open('assets/sculpt.js','w').write('const anatomy='+json.dumps(data,separators=(',',':'))+';')
print(len(data['i']))

"""Original 3D Kunmusliman chest, procedurally authored in Blender.
Dimensions in arbitrary units: W 2.0, D 1.26, height 1.45.
No third-party art or user collection images copied."""
import os, bpy, math
from mathutils import Vector
from math import sin,cos,pi
out=os.path.dirname(os.path.abspath(__file__))
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
for mat in list(bpy.data.materials): bpy.data.materials.remove(mat)

def material(name,col,metal=0.,rough=.35):
 m=bpy.data.materials.new(name);m.diffuse_color=(*col,1.);m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*col,1)
 p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 return m
jade=material('Deep jade enamel',(.020,.18,.104),.42,.27)
panel=material('Polished emerald',(.033,.245,.144),.30,.3)
dark=material('Shadow green',(.012,.065,.045),.1,.6)
gold=material('Brushed antique brass',(.83,.56,.165),.76,.28)
bright=material('Gold highlights',(1,.76,.32),.58,.24)
brown=material('Dark bronze',(.29,.145,.036),.7,.35)
velvet=material('Velvet lining',(.007,.032,.024),0.,.9)
gem=material('Emerald inlay',(.018,.36,.19),.35,.2)

def finish(obj, name, mat, parent=None):
 obj.name=name;obj.data.materials.append(mat)
 if parent:
  # retain world position as parent transform is initially identity apart from hinge offset
  matrix=obj.matrix_world.copy();obj.parent=parent;obj.matrix_world=matrix
 return obj

def box(name,loc,dimensions,mat,bevel=.015,parent=None,rot=None):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc)
 ob=bpy.context.object;ob.dimensions=dimensions
 if rot: ob.rotation_euler=rot
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 finish(ob,name,mat,parent)
 if bevel:
  mod=ob.modifiers.new('Soft crafted edges','BEVEL');mod.width=bevel;mod.segments=3
  mod=ob.modifiers.new('Weighted normals','WEIGHTED_NORMAL');mod.keep_sharp=True
 return ob

def cyl(name,loc,radius,depth,mat,parent=None,rot=None,verts=16):
 bpy.ops.mesh.primitive_cylinder_add(vertices=verts,radius=radius,depth=depth,location=loc)
 ob=bpy.context.object
 if rot:ob.rotation_euler=rot
 finish(ob,name,mat,parent)
 for p in ob.data.polygons:p.use_smooth=True
 mod=ob.modifiers.new('Rounded rim','BEVEL');mod.width=.006;mod.segments=2
 ob.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
 return ob

def line(name,points,radius,mat,parent=None):
 cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.resolution_u=1;cu.bevel_depth=radius;cu.bevel_resolution=2
 spline=cu.splines.new('POLY');spline.points.add(len(points)-1)
 for p,co in zip(spline.points,points):p.co=(*co,1)
 ob=bpy.data.objects.new(name,cu);bpy.context.collection.objects.link(ob)
 bpy.context.view_layer.objects.active=ob;ob.select_set(True);bpy.ops.object.convert(target='MESH')
 ob=bpy.context.object
 finish(ob,name,mat,parent);ob.select_set(False)
 return ob

# Hollow body, visible interior, feet. Outer box walls rather than solid duplicate models.
box('Walked brass plinth',(0,0,.085),(2.09,1.36,.17),gold,.042)
box('Bottom dark body',(0,0,.17),(1.96,1.23,.14),dark,.03)
for side in [-1,1]:
 box('Side shell',(side*.935,0,.55),(.13,1.22,.72),jade,.027)
 box('Front and rear shell',(0,side*.56,.55),(1.86,.13,.72),jade,.025)
 box('Gold upper rim side',(side*.951,0,.925),(.12,1.28,.074),gold,.018)
 box('Gold upper rim front and rear',(0,side*.587,.925),(1.88,.12,.074),gold,.018)
 box('Gold lower rim side',(side*.956,0,.205),(.11,1.27,.048),bright,.011)
 box('Gold lower rim front and rear',(0,side*.585,.205),(1.89,.1,.048),bright,.011)
box('Velvet interior floor',(0,0,.26),(1.78,1.07,.045),velvet,.01)
for side in [-1,1]:
 box('Interior side lining',(side*.863,0,.57),(.015,1.07,.59),velvet,.003)
 box('Interior front/rear lining',(0,side*.489,.57),(1.71,.015,.59),velvet,.002)
for x in [-.84,.84]:
 for y in [-.50,.50]:box('Rounded brass foot',(x,y,.04),(.33,.30,.13),brown,.035)

# Side and front inlay panels. Thin raised gold bezels and polished emerald surfaces.
for y in [-.632,.632]:
 box('Framed front/rear panel base',(0,y,.567),(1.60,.027,.55),brown,.016)
 box('Gold front/rear bezel',(0,y*1.022,.567),(1.55,.028,.50),gold,.018)
 box('Green front/rear inlay',(0,y*1.048,.567),(1.44,.028,.405),panel,.016)
 # Diamond ornamental metalwork, front and back symmetry.
 for x in [-.53,.53]:
  pts=[(x,y*1.080,.73),(x+.18,y*1.080,.57),(x,y*1.080,.41),(x-.18,y*1.080,.57),(x,y*1.080,.73)]
  line('Engraved lozenge trim',pts,.012,bright)
 for x in [-.72,.72]:
  for z in [.337,.796]:cyl('Decorative bronze rivet',(x,y*1.09,z),.029,.025,gold,rot=(pi/2,0,0))
for x in [-1.003,1.003]:
 box('Side brass bezel',(x,0,.57),(.028,1.00,.55),gold,.023)
 box('Side emerald inset',(x*1.018,0,.57),(.031,.88,.43),panel,.019)
 for y in [-.36,.36]:
  pts=[(x*1.04,y,.73),(x*1.04,y+.15,.57),(x*1.04,y,.41),(x*1.04,y-.15,.57),(x*1.04,y,.73)]
  line('Side diamond trim',pts,.01,bright)
for x in [-.91,.91]:
 for y in [-.59,.59]:
  box('Brass corner guard',(x,y,.57),(.17,.18,.76),gold,.022)
  # small inset bright seam around corners
  for z in [.31,.54,.79]:
   cyl('Corner gold stud',(x,y+(-.103 if y<0 else .103),z),.023,.022,bright,rot=(pi/2,0,0))
# Front decorative medallion. This is purely ornament; no locking UI.
cyl('Medallion shadow',(0,-.685,.55),.18,.044,brown,rot=(pi/2,0,0),verts=48)
cyl('Medallion bezel',(0,-.713,.55),.153,.033,gold,rot=(pi/2,0,0),verts=48)
cyl('Medallion center',(0,-.736,.55),.115,.030,gem,rot=(pi/2,0,0),verts=32)
pts=[]
for i in range(17):
 a=i*pi/8;r=.102 if i%2==0 else .047
 pts.append((r*cos(a),-.755,.55+r*sin(a)))
line('Eight-point rosette',pts,.009,bright)

# Hinged curved lid. The wide hinge pivot lies along the rear upper edge.
hinge=bpy.data.objects.new('Lid hinge (animated)',None);bpy.context.collection.objects.link(hinge);hinge.location=(0,.603,.96);bpy.context.view_layer.update()
# lid base plate and visible underside
box('Lid brass foot',(0,0,.978),(2.06,1.30,.10),gold,.027,hinge)
box('Lid underside',(0,0,.916),(1.89,1.12,.025),velvet,.016,hinge)

# Arch geometry follows half ellipse across depth. End faces cap with triangulated fan.
def arch_mesh(name,xmin,xmax,yspan,height,basez,mat,parent=None):
 n=32;vertices=[]
 for x in [xmin,xmax]:
  for i in range(n+1):
   a=pi*i/n;vertices.append((x,-yspan*cos(a),basez+height*sin(a)))
 faces=[];j=n+1
 for i in range(n):faces.append((i,i+1,j+i+1,j+i))
 faces.append((0,j,j+n,n))
 faces.append(tuple(range(n,-1,-1)));faces.append(tuple(range(j,j+n+1)))
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(vertices,[],faces);mesh.update()
 ob=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(ob)
 finish(ob,name,mat,parent)
 # Smooth only curved quads, end facets stay clean.
 for p in mesh.polygons:p.use_smooth=len(p.vertices)==4 and p.index<n
 return ob
arch_mesh('Curved emerald lid',-.966,.966,.585,.365,1.046,jade,hinge)
# arched brass ribs run around lid across depth, with original emerald sections.
for x in [-.925,-.48,.48,.925]:
 arch=arch_mesh('Arched embossed brass band',x-.049,x+.049,.60,.385,1.047,gold,hinge)
 # shape is a shallow slice; overlapping mesh is hidden under the main exposed lid.
 for sx in [-.043,.043]:
  pts=[(x+sx,-.608*cos(pi*i/32),1.047+.392*sin(pi*i/32)) for i in range(33)]
  line('Highlight bead on arch',pts,.012,bright,hinge)
# Slim front and rear rails.
box('Front carved brass lid rail',(0,-.603,1.052),(1.94,.075,.08),gold,.014,hinge)
box('Rear carved brass lid rail',(0,.603,1.052),(1.94,.075,.08),gold,.014,hinge)
# Decorative crest on lid front and subtle jewel (not a lock).
box('Lid crest plate',(0,-.647,1.016),(.28,.044,.18),gold,.015,hinge)
cyl('Lid crest emerald',(0,-.677,1.025),.066,.022,gem,hinge,rot=(pi/2,0,0),verts=8)
for x in [-.60,.60]:
 cyl('Rear external hinge pin',(x,.65,.95),.062,.31,brown,rot=(0,pi/2,0),verts=24)
# Bake the crafted bevels, then join static body and moving lid separately.
# This reduces mobile draw calls from many tiny objects to two grouped meshes,
# while preserving materials and the named hinge animation.
for ob in list(bpy.context.scene.objects):
 if ob.type != 'MESH': continue
 bpy.ops.object.select_all(action='DESELECT');ob.select_set(True);bpy.context.view_layer.objects.active=ob
 for mod in list(ob.modifiers): bpy.ops.object.modifier_apply(modifier=mod.name)
for is_lid in [False,True]:
 group=[o for o in bpy.context.scene.objects if o.type=='MESH' and (o.parent==hinge)==is_lid]
 bpy.ops.object.select_all(action='DESELECT')
 for ob in group:ob.select_set(True)
 bpy.context.view_layer.objects.active=group[0];bpy.ops.object.join()
 bpy.context.object.name='Emerald chest lid' if is_lid else 'Emerald chest body'
# Animation from shut to open, original lid moves as one part.
scene=bpy.context.scene
scene.render.fps=30;scene.frame_start=1;scene.frame_end=40
hinge.rotation_mode='XYZ'
for frame,angle in [(1,0),(6,0),(20,-72),(33,-108),(40,-108)]:
 hinge.rotation_euler=(math.radians(angle),0,0);hinge.keyframe_insert('rotation_euler',frame=frame)
if hinge.animation_data and hinge.animation_data.action:hinge.animation_data.action.name='OpenLid'
scene.frame_set(1)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=os.path.join(out,'emerald-chest.glb'),export_format='GLB',use_selection=True,export_animations=True,export_animation_mode='ACTIONS',export_apply=True,export_yup=True)
print('Export completed',os.path.getsize(os.path.join(out,'emerald-chest.glb')))
# Fallback assets: same mesh renders, not third-party images.
# Use workbench studio lighting for an offline poster, avoiding costly ray tracing.
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.object.camera_add(location=(3.25,-4.65,2.95));cam=bpy.context.object
def aim(obj,target):obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
aim(cam,(0,0,.92));cam.data.type='ORTHO';cam.data.ortho_scale=3.67;scene.camera=cam
scene.render.engine='BLENDER_WORKBENCH';scene.render.resolution_x=720;scene.render.resolution_y=720;scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.display.shading.light='STUDIO';scene.display.shading.studio_light='paint.sl';scene.display.shading.color_type='MATERIAL';scene.display.shading.show_shadows=True;scene.display.shading.show_cavity=True
scene.display.shading.cavity_type='BOTH';scene.display.shading.show_specular_highlight=True
for frame,name in [(1,'chest-closed.png'),(40,'chest-open.png')]:
 scene.frame_set(frame)
 scene.render.filepath=os.path.join(out,name);bpy.ops.render.render(write_still=True)
print('Posters saved')

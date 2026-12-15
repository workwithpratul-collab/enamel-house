import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import glb from './mouth.glb';
const $=s=>document.querySelector(s),t0=performance.now(),still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const N={1:'central incisor',2:'lateral incisor',3:'canine',4:'first premolar',5:'second premolar',6:'first molar',7:'second molar'};
const Q={1:['Upper','right'],2:['Upper','left'],3:['Lower','left'],4:['Lower','right']};
const label=i=>`${Q[i[0]].join(' ')} ${N[i[1]]}`;
const sel=$('#list');
for(const q of [1,2,4,3]){const g=document.createElement('optgroup');g.label=Q[q].join(' ');for(let n=1;n<8;n++){const o=new Option(label(''+q+n),''+q+n);g.append(o)}sel.append(g)}
function fail(){$('#stage').classList.add('flat');$('#verdict').textContent='3D could not start on this device. You can still choose from the list.'}
let ren;try{ren=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'})}catch(e){fail()}
let face=()=>{},pick=i=>{sel.value=i;$('#name').textContent=label(i);$('#num').textContent='Tooth '+i};
if(ren){
const stage=$('#stage');stage.append(ren.domElement);ren.domElement.setAttribute('aria-hidden','true');
ren.toneMapping=T.NeutralToneMapping;ren.toneMappingExposure=1;
const sc=new T.Scene(),cam=new T.PerspectiveCamera(26,1,.1,100);
const pm=new T.PMREMGenerator(ren);sc.environment=pm.fromScene(new RoomEnvironment(),.04).texture;sc.environmentIntensity=.55;
const key=new T.DirectionalLight(0xffffff,1.9);key.position.set(-5,9,8);sc.add(key);
const root=new T.Group(),up=new T.Group(),lo=new T.Group();sc.add(root);root.add(up,lo);
const enamel=new T.MeshPhysicalMaterial({color:0xf7f3ea,roughness:.3,clearcoat:.5,clearcoatRoughness:.2});
const gum=new T.MeshPhysicalMaterial({color:0xc45c74,roughness:.42,clearcoat:.35,clearcoatRoughness:.35});
const hot=enamel.clone();hot.color.set(0xc4006a);
const hov=enamel.clone();hov.color.set(0xf3a9cb);
const teeth={},ray=new T.Raycaster(),v2=new T.Vector2();
let yaw=-.3,ty=-.3,open=0,to=1,cur=null,dirty=true,hover=null,anim=new Map(),test=null,raf=0;
face=i=>{ty=('14'.includes(i[0])?1:-1)*i[1]*.06;wake()};
const wake=()=>{dirty=true;if(!raf)raf=requestAnimationFrame(loop)};
function size(){const w=stage.clientWidth,h=stage.clientHeight;ren.setPixelRatio(Math.min(devicePixelRatio,2));ren.setSize(w,h,false);cam.aspect=w/h;const d=Math.max(22,21.5/Math.min(1.05,w/h));cam.position.set(0,d*.16-1.15,d);cam.lookAt(0,-1.4,0);cam.updateProjectionMatrix();wake()}
let last=0;
function loop(n){raf=0;const dt=Math.min(.05,(n-last)/1000||.016);last=n;let busy=false;
 if(test){test.f.push(n);const p=(n-test.s)/5000;ty=yaw=test.y+Math.sin(p*Math.PI*2)*.9;if(p>=1){done()}busy=true}
 const k=still?1:1-Math.exp(-dt*9);
 yaw+=(ty-yaw)*k;if(Math.abs(ty-yaw)>.001)busy=true;
 open+=(to-open)*(still?1:1-Math.exp(-dt*3.2));if(Math.abs(to-open)>.002)busy=true;
 for(const[m,a]of anim){a.p+=(a.t-a.p)*k;m.position.copy(m.userData.home).addScaledVector(m.userData.out,a.p);if(Math.abs(a.t-a.p)<.002){m.position.copy(m.userData.home).addScaledVector(m.userData.out,a.t);if(!a.t)anim.delete(m);}else busy=true}
 root.rotation.y=yaw;root.position.x=-Math.sin(yaw)*1.5;lo.rotation.x=open*.27;up.rotation.x=-open*.2;
 ren.render(sc,cam);if(busy)raf=requestAnimationFrame(loop);else last=0}
function done(){const f=test.f,d=f.slice(1).map((x,i)=>x-f[i]).sort((a,b)=>a-b);const fps=Math.round(1000*d.length/(f.at(-1)-f[0])),slow=d[Math.floor(d.length*.95)];test=null;$('#run').disabled=false;$('#fps').textContent=fps;$('#verdict').textContent=fps>=50?'Smooth. The 3D mouth is safe to use on this device.':fps>=30?'Usable, but not perfectly smooth. Close other apps and run it once more.':'Too slow here. This device should get the 2D version.';$('#slow').textContent=Math.round(slow)+' ms'}
new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'',g=>{
 g.scene.updateMatrixWorld(true);const ms=[];g.scene.traverse(o=>{if(o.isMesh)ms.push(o)});
 const piv=new T.Vector3(0,.6,-3.6);up.position.copy(piv);lo.position.copy(piv);
 for(const m of ms){const n=m.name||m.parent.name,low=n==='gum_lower'||/^t[34]/.test(n);(low?lo:up).attach(m);m.position.sub(piv);
  if(n[0]==='g'){m.material=gum;continue}
  m.material=enamel;const i=n.slice(1);teeth[i]=m;m.userData.i=i;m.userData.home=m.position.clone();
  m.geometry.computeBoundingBox();m.userData.out=new T.Vector3(0,low?.42:-.42,0)}
 pick=i=>{if(cur){cur.material=enamel;anim.set(cur,{p:anim.get(cur)?.p??0,t:0})}cur=teeth[i];cur.material=hot;anim.set(cur,{p:anim.get(cur)?.p??0,t:1});sel.value=i;$('#name').textContent=label(i);$('#num').textContent='Tooth '+i;wake()};
 size();pick('36');$('#load').textContent=((performance.now()-t0)/1000).toFixed(1)+' s';stage.classList.add('ready');$('#run').disabled=false;window.__ready=1},fail);
const hit=e=>{const r=ren.domElement.getBoundingClientRect();v2.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);ray.setFromCamera(v2,cam);const h=ray.intersectObjects(root.children,true)[0];return h?.object.userData.i};
let dn=null;const c=ren.domElement;
c.addEventListener('pointerdown',e=>{dn={x:e.clientX,y:e.clientY,a:ty,m:0}});
c.addEventListener('pointermove',e=>{if(dn){const d=e.clientX-dn.x;if(Math.abs(d)>6)dn.m=1;if(dn.m&&!test){ty=Math.max(-1.2,Math.min(1.2,dn.a+d*.008));wake()}}else if(e.pointerType==='mouse'){const i=hit(e),m=i&&teeth[i];if(m!==hover){if(hover&&hover!==cur)hover.material=enamel;hover=m||null;if(hover&&hover!==cur)hover.material=hov;c.style.cursor=i?'pointer':'grab';wake()}}});
c.addEventListener('pointerup',e=>{if(dn&&!dn.m){const i=hit(e);if(i)pick(i)}dn=null});
c.addEventListener('pointercancel',()=>dn=null);c.addEventListener('pointerleave',()=>dn=null);
c.addEventListener('webglcontextlost',e=>{e.preventDefault();fail()});
new ResizeObserver(size).observe(stage);
$('#run').onclick=()=>{$('#run').disabled=true;$('#verdict').textContent='Turning the mouth for 5 seconds…';test={s:performance.now(),f:[],y:yaw};wake()};
}
sel.onchange=()=>{pick(sel.value);face(sel.value)};

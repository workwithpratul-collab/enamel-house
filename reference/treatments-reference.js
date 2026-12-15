import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import glb from './mouth.glb';
const $=s=>document.querySelector(s),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=x=>x*x*(3-2*x),seg=(p,a,b)=>ease(clamp((p-a)/(b-a)));
const TXT={
 align:[[0,'Before','Front teeth are turned and crowded.'],[.12,'Moving','Each tooth moves a little at a time, in a planned order.'],[.62,'Nearly there','The last small turns bring the edges into line.'],[.95,'Aligned','A retainer then holds the teeth in place.']],
 implant:[[0,'The gap','One molar is missing.'],[.12,'The post','A small titanium post goes where the root used to be.'],[.5,'Healing','The gum closes while the bone holds the post. This stage takes the longest.'],[.7,'The connector','A connector joins the post to the new tooth.'],[.84,'The new tooth','A crown, shaped to match, completes the bite.']]};
const X={14:[.05,-.04,-.12,.02],13:[.15,.09,.34,.03],12:[.15,-.15,-.42,-.05],11:[.03,.06,.30,.03],21:[-.05,-.05,-.12,-.05],22:[-.12,.10,-.46,.05],23:[-.15,.03,-.22,-.04],24:[-.06,-.05,.18,0],44:[.04,-.03,-.1,0],43:[.14,.07,.3,.03],42:[.13,-.12,-.5,-.05],41:[.05,.07,.36,.03],31:[-.03,-.07,-.32,-.04],32:[-.1,.09,.46,.04],33:[-.13,-.02,-.3,-.03],34:[-.04,0,.1,0]};
let mode='align',pos={align:0,implant:.4},api;
function words(){const p=pos[mode],s=TXT[mode].filter(a=>p>=a[0]).at(-1);$('#st').textContent=s[1];$('#tx').textContent=s[2];$('#sl').setAttribute('aria-valuetext',s[1])}
function go(m,p){if(m)mode=m;if(p!=null)pos[mode]=p;document.querySelectorAll('[data-m]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.m===mode));$('#sl').value=pos[mode]*1000;words();api&&api()}
$('#sl').oninput=e=>go(null,e.target.value/1000);
document.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>go(b.dataset.m));
let ren;const box=$('#stage');try{ren=new T.WebGLRenderer({antialias:true,alpha:true})}catch(e){box.textContent='3D is not available on this device.'}
if(ren){box.append(ren.domElement);ren.toneMapping=T.NeutralToneMapping;ren.localClippingEnabled=true;
const sc=new T.Scene(),cam=new T.PerspectiveCamera(26,1,.1,100);sc.environment=new T.PMREMGenerator(ren).fromScene(new RoomEnvironment(),.04).texture;sc.environmentIntensity=.55;
const key=new T.DirectionalLight(0xffffff,1.9);key.position.set(5,9,8);sc.add(key);
const root=new T.Group(),up=new T.Group(),lo=new T.Group();sc.add(root);root.add(up,lo);
const P=o=>new T.MeshPhysicalMaterial(o),en=P({color:0xf7f3ea,roughness:.3,clearcoat:.5,clearcoatRoughness:.2}),gU=P({color:0xc45c74,roughness:.42,clearcoat:.35,clearcoatRoughness:.35}),gL=gU.clone(),ti=P({color:0xaeb4bc,metalness:.95,roughness:.32});
const glass=gU.clone();glass.transparent=true;glass.depthWrite=false;let gl;
const cut=new T.Plane(new T.Vector3(0,1,0),.62),crown=P({color:0xf7f3ea,roughness:.3,clearcoat:.5,clipShadows:false,clippingPlanes:[cut],side:T.DoubleSide});
const teeth={},home={};let raf=0,yaw=0;
new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'',g=>{
 g.scene.updateMatrixWorld(true);const ms=[];g.scene.traverse(o=>{if(o.isMesh)ms.push(o)});
 for(const m of ms){const n=m.name||m.parent.name,low=n==='gum_lower'||/^t[34]/.test(n);(low?lo:up).attach(m);if(n[0]==='g'){m.material=low?gL:gU;if(low)gl=m;continue}m.material=en;const i=n.slice(1);m.geometry.computeBoundingBox();const c=m.geometry.boundingBox.getCenter(new T.Vector3());
  const h=new T.Group();h.position.copy(m.localToWorld(c.clone()));(low?lo:up).add(h);h.attach(m);teeth[i]=h;home[i]=h.position.clone()}
 const imp=new T.Group(),h=home[36];lo.add(imp);
 const prof=[[0,-1.05],[.09,-1.03],[.15,-.9],[.185,-.5],[.2,0],[0,0]].map(a=>new T.Vector2(...a));imp.add(new T.Mesh(new T.LatheGeometry(prof,28),ti));
 const pts=[];for(let k=0;k<=240;k++){const t=k/240,y=-.96+t*.9,r=.13+.075*Math.min(1,t*1.6);pts.push(new T.Vector3(Math.cos(t*Math.PI*18)*r,y,Math.sin(t*Math.PI*18)*r))}
 imp.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),300,.022,6),ti));
 const ab=new T.Mesh(new T.LatheGeometry([[0,0],[.15,0],[.21,.1],[.15,.36],[.11,.4],[0,.4]].map(a=>new T.Vector2(...a)),28),ti);lo.add(ab);
 const draw=()=>{raf=0;const p=pos[mode],w=box.clientWidth,H=box.clientHeight;ren.setPixelRatio(Math.min(devicePixelRatio,2));ren.setSize(w,H,false);cam.aspect=w/H;
  const al=mode==='align';up.visible=al;
  for(const i in teeth){const t=teeth[i];t.position.copy(home[i]);t.rotation.set(0,0,0);t.visible=true;const x=X[i];if(al&&x){const ord=(i[1]-1)*.07,k=1-seg(p,.1+ord,.75+ord);t.position.x+=x[0]*k;t.position.z+=x[1]*k;t.rotation.y=x[2]*k;t.rotation.z=x[3]*k}}
  imp.visible=ab.visible=!al;const t36=teeth[36];t36.children[0].material=al?en:crown;const o=1-.62*seg(p,.04,.16)+.62*seg(p,.9,1);gl.material=al||o>.97?gL:glass;glass.opacity=o;
  if(al){up.position.y=.14;lo.position.y=-.14;const d=Math.max(13,12/Math.min(1.25,w/H));cam.position.set(0,d*.03-.2,d+2);cam.lookAt(0,-.1,2);root.rotation.y=yaw}
  else{up.position.y=lo.position.y=0;const a=seg(p,.12,.48);imp.position.set(h.x,-.58+(1-a)*1.9,h.z);imp.rotation.y=-a*14;imp.visible=p>.05;const b=seg(p,.68,.8);ab.visible=p>.67;ab.position.set(h.x,-.58+(1-b)*1.3,h.z);const c=seg(p,.83,.97);t36.visible=p>.82;t36.position.y=home[36].y+(1-c)*1.5;cut.constant=.62-(1-c)*1.5;root.rotation.y=yaw;
   const d=Math.max(9.5,9/Math.min(1.2,w/H));cam.position.set(h.x+d*.62,d*.33-.5,h.z+d*.71);cam.lookAt(h.x-.1,-.5,h.z)}
  cam.updateProjectionMatrix();ren.render(sc,cam)};
 api=()=>{if(!raf)raf=requestAnimationFrame(draw)};new ResizeObserver(api).observe(box);
 const c=ren.domElement;let dn=null;c.onpointerdown=e=>{dn=[e.clientX,yaw];c.setPointerCapture(e.pointerId)};c.onpointermove=e=>{if(dn){yaw=clamp(dn[1]+(e.clientX-dn[0])*.006,-.6,.6);api()}};c.onpointerup=c.onpointercancel=()=>dn=null;
 api();window.__ready=1;
});
}
window.__go=go;go('align',0);

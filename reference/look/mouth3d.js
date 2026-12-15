// The 3D mouth. Same interface as mouth2d.js, so main.js can swap one for the other.
import {
  NeutralToneMapping, DirectionalLight, Group, Mesh, PCFSoftShadowMap, PlaneGeometry, ShadowMaterial, MeshPhysicalMaterial, PerspectiveCamera,
  PMREMGenerator, Raycaster, Scene, Vector2, Vector3, WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const MODEL = `${import.meta.env.BASE_URL}models/mouth.glb`;
const START_TURN = -0.3; // radians, shows the lower left molars
const MAX_TURN = 1.2;
const SLOWEST = 30; // frames a second

// Rejects when WebGL or the model is missing. Calls onSlow if the opening stutters.
export async function createMouth3d(host, { chosen, opening, onChoose, onOpen, onSlow, onMove }) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  let gltf;
  try {
    gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(MODEL);
  } catch (error) {
    renderer.dispose();
    throw error;
  }

  const canvas = renderer.domElement;
  canvas.className = 'mouth3d';
  canvas.setAttribute('aria-hidden', 'true'); // the list beside it does the same job
  renderer.toneMapping = NeutralToneMapping;

  // ---- Light ----
  const scene = new Scene();
  const camera = new PerspectiveCamera(26, 1, 0.1, 100);
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.42;
  pmrem.dispose();
  // One big studio light from the upper left, with a real shadow, and a cool rim from behind.
  const key = new DirectionalLight(0xfff4ec, 2.5);
  key.position.set(-6, 13, 8);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 4, far: 30 });
  key.shadow.radius = 7;
  key.shadow.normalBias = 0.03;
  key.shadow.intensity = 0.75;
  const rim = new DirectionalLight(0xffdfe6, 1.5);
  rim.position.set(7, 4, -8);
  scene.add(key, rim);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  const floor = new Mesh(
    new PlaneGeometry(60, 60),
    new ShadowMaterial({ color: 0x7a2a3e, opacity: 0.34 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -4.35;
  floor.receiveShadow = true;
  scene.add(floor);

  // ---- Materials ----
  const enamel = new MeshPhysicalMaterial({
    color: 0xf8f2e6, roughness: 0.24, clearcoat: 0.8, clearcoatRoughness: 0.12,
  });
  const gum = new MeshPhysicalMaterial({
    color: 0xb9475f, roughness: 0.36, clearcoat: 0.6, clearcoatRoughness: 0.28,
  });
  const dye = enamel.clone();
  dye.color.set(0xc4006a);
  const pointed = enamel.clone();
  pointed.color.set(0xf3a9cb);

  // ---- The jaws hang from a hinge behind the back teeth ----
  const mouth = new Group();
  const upper = new Group();
  const lower = new Group();
  const hinge = new Vector3(0, 0.6, -3.6);
  upper.position.copy(hinge);
  lower.position.copy(hinge);
  mouth.add(upper, lower);
  scene.add(mouth);

  const teeth = new Map();
  const lifts = new Map(); // tooth -> { now, to }
  gltf.scene.updateMatrixWorld(true);
  const meshes = [];
  gltf.scene.traverse((o) => o.isMesh && meshes.push(o));
  for (const mesh of meshes) {
    const name = mesh.name || mesh.parent.name;
    const isLower = name === 'gum_lower' || /^t[34]/.test(name);
    (isLower ? lower : upper).attach(mesh);
    mesh.position.sub(hinge);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (name.startsWith('gum')) {
      mesh.material = gum;
      continue;
    }
    mesh.material = enamel;
    mesh.userData = { id: name, home: mesh.position.clone(), up: isLower ? 0.42 : -0.42 };
    teeth.set(name, mesh);
  }

  // ---- Drawing, only while something changes ----
  let current = null;
  let hovered = null;
  let turn = START_TURN;
  let turnTo = START_TURN;
  let open = opening ? 0 : 1;
  let openingFrames = opening ? [] : null;
  let visible = true;
  let frame = 0;
  let last = 0;
  let gone = false;

  const wake = () => {
    if (!frame && visible && !document.hidden && !gone) frame = requestAnimationFrame(draw);
  };

  function draw(now) {
    frame = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    const ease = opening ? 1 - Math.exp(-dt * 9) : 1;
    let busy = false;

    turn += (turnTo - turn) * ease;
    if (Math.abs(turnTo - turn) > 0.001) busy = true;

    if (open < 1) {
      open = Math.min(1, open + dt / 1.1);
      busy = true;
      openingFrames?.push(now);
      if (open === 1) opened();
    }

    for (const [mesh, lift] of lifts) {
      lift.now += (lift.to - lift.now) * ease;
      const settled = Math.abs(lift.to - lift.now) < 0.002;
      if (settled) lift.now = lift.to;
      else busy = true;
      mesh.position.copy(mesh.userData.home);
      mesh.position.y += mesh.userData.up * lift.now;
      if (settled && !lift.to) lifts.delete(mesh);
    }

    const wide = 1 - (1 - open) ** 3;
    mouth.rotation.y = turn;
    mouth.position.x = -Math.sin(turn) * 1.5; // keeps the turned mouth in the middle
    lower.rotation.x = wide * 0.27;
    upper.rotation.x = -wide * 0.2;
    renderer.render(scene, camera);
    onMove?.();
    if (busy) wake();
    else last = 0;
  }

  function opened() {
    const times = openingFrames ?? [];
    openingFrames = null;
    onOpen?.();
    if (times.length < 2) return;
    const fps = ((times.length - 1) * 1000) / (times.at(-1) - times[0]);
    if (fps < SLOWEST) onSlow?.();
  }

  function resize() {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const away = Math.max(22.5, 21 / Math.min(1.2, w / h));
    camera.position.set(0, away * 0.16 - 1.2, away);
    camera.lookAt(0, -1.4, 0);
    camera.updateProjectionMatrix();
    wake();
  }

  // `face` turns the mouth so a tooth picked from the list can be seen.
  function select(id, { face = false } = {}) {
    if (current) {
      current.material = enamel;
      lifts.set(current, { now: lifts.get(current)?.now ?? 0, to: 0 });
    }
    current = teeth.get(id) ?? null;
    if (current) {
      current.material = dye;
      lifts.set(current, { now: lifts.get(current)?.now ?? 0, to: 1 });
      if (face) turnTo = ('14'.includes(id[1]) ? 1 : -1) * Number(id[2]) * 0.06;
    }
    wake();
  }

  // Where the chosen tooth is on the page, for the booking to open from.
  function point() {
    if (!current) return null;
    const box = canvas.getBoundingClientRect();
    if (!current.geometry.boundingBox) current.geometry.computeBoundingBox();
    const at = current.geometry.boundingBox.getCenter(new Vector3());
    current.localToWorld(at).project(camera);
    return { x: box.left + ((at.x + 1) / 2) * box.width, y: box.top + ((1 - at.y) / 2) * box.height };
  }

  // The height on the page that lies between the two jaws, at the front.
  function gap() {
    const box = canvas.getBoundingClientRect();
    const at = new Vector3(0, -0.12, 2).project(camera);
    return box.top + ((1 - at.y) / 2) * box.height;
  }

  // ---- Touch and mouse. Up and down is left to the page (touch-action in style.css). ----
  const ray = new Raycaster();
  const spot = new Vector2();
  const toothAt = (e) => {
    const box = canvas.getBoundingClientRect();
    // A fingertip is not exact, so look a little around it too.
    for (const [dx, dy] of [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9]]) {
      spot.set(
        ((e.clientX + dx - box.left) / box.width) * 2 - 1,
        1 - ((e.clientY + dy - box.top) / box.height) * 2,
      );
      ray.setFromCamera(spot, camera);
      const id = ray.intersectObject(mouth, true)[0]?.object.userData.id;
      if (id) return id;
    }
    return null;
  };
  const hover = (mesh) => {
    if (mesh === hovered) return;
    if (hovered && hovered !== current) hovered.material = enamel;
    hovered = mesh;
    if (hovered && hovered !== current) hovered.material = pointed;
    canvas.style.cursor = mesh ? 'pointer' : '';
    wake();
  };

  let drag = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (e.isPrimary && !e.button) drag = { x: e.clientX, turn: turnTo, moved: false };
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) {
      if (e.pointerType === 'mouse') hover(teeth.get(toothAt(e)) ?? null);
      return;
    }
    const moved = e.clientX - drag.x;
    if (!drag.moved) {
      if (Math.abs(moved) < 8) return;
      drag.moved = true;
      canvas.setPointerCapture(e.pointerId);
    }
    turnTo = Math.max(-MAX_TURN, Math.min(MAX_TURN, drag.turn + moved * 0.008));
    wake();
  });
  canvas.addEventListener('pointerup', (e) => {
    const tapped = drag && !drag.moved && toothAt(e);
    drag = null;
    if (tapped) onChoose(tapped);
  });
  canvas.addEventListener('pointercancel', () => (drag = null));
  canvas.addEventListener('pointerleave', () => {
    if (!drag?.moved) drag = null;
    hover(null);
  });
  canvas.addEventListener('webglcontextlost', () => !gone && onSlow?.());

  const sizes = new ResizeObserver(resize);
  sizes.observe(host);
  const sight = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    wake();
  });
  sight.observe(host);
  document.addEventListener('visibilitychange', () => {
    last = 0;
    if (openingFrames) openingFrames = null; // a hidden tab is not a slow phone
    wake();
  });

  host.replaceChildren(canvas);
  resize();
  if (chosen) select(chosen);

  return {
    select,
    point,
    gap,
    destroy() {
      gone = true;
      cancelAnimationFrame(frame);
      sizes.disconnect();
      sight.disconnect();
      for (const m of meshes) m.geometry.dispose();
      renderer.dispose();
      canvas.remove();
    },
  };
}

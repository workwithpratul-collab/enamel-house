// The studio: the page's only WebGL canvas, its light and its materials.
// A "world" (the mouth, or the treatments) is shown in one place at a time, and
// the canvas moves there. Nothing is drawn unless something has changed.
import {
  DirectionalLight, Mesh, MeshPhysicalMaterial, NeutralToneMapping, PCFShadowMap,
  PlaneGeometry, PMREMGenerator, Scene, ShadowMaterial, Vector3, WebGLRenderer,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const SLOWEST = 30; // frames a second
const UP = new Vector3(0, 1, 0);

// Throws when WebGL is missing. Calls onFail if the canvas is lost or too slow.
export function createStudio({ onFail }) {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.toneMapping = NeutralToneMapping;
  renderer.localClippingEnabled = true;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const canvas = renderer.domElement;
  canvas.className = 'mouth3d';
  canvas.setAttribute('aria-hidden', 'true'); // lists, sliders and words beside it do the same job

  const pmrem = new PMREMGenerator(renderer);
  const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const enamel = new MeshPhysicalMaterial({
    color: 0xf8f2e6, roughness: 0.24, clearcoat: 0.8, clearcoatRoughness: 0.12,
  });
  const gum = new MeshPhysicalMaterial({
    color: 0xb9475f, roughness: 0.36, clearcoat: 0.6, clearcoatRoughness: 0.28,
  });

  // One big light from the upper left with a real shadow, and a rim from behind.
  // aim() keeps it there when the camera looks from another side.
  function newSet(floorHeight) {
    const scene = new Scene();
    scene.environment = environment;
    scene.environmentIntensity = 0.42;
    const key = new DirectionalLight(0xfff4ec, 2.5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 4, far: 30 });
    key.shadow.radius = 7;
    key.shadow.normalBias = 0.03;
    key.shadow.intensity = 0.75;
    const rim = new DirectionalLight(0xffdfe6, 1.5);
    const shade = new ShadowMaterial({ color: 0x7a2a3e, opacity: 0.34 });
    const floor = new Mesh(new PlaneGeometry(60, 60), shade);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = floorHeight;
    floor.receiveShadow = true;
    scene.add(key, rim, floor);
    const aim = (angle) => {
      key.position.set(-6, 13, 8).applyAxisAngle(UP, angle);
      rim.position.set(7, 4, -8).applyAxisAngle(UP, angle);
    };
    aim(0);
    return { scene, floor, shade, aim };
  }

  // ---- Models, each fetched once and only when asked for ----
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const models = new Map();
  function load(name) {
    if (!models.has(name)) {
      const url = `${import.meta.env.BASE_URL}models/${name}.glb`;
      models.set(
        name,
        loader.loadAsync(url).then(({ scene }) => {
          scene.updateMatrixWorld(true);
          const meshes = [];
          scene.traverse((o) => o.isMesh && meshes.push(o));
          return meshes.map((mesh) => ({ name: mesh.name || mesh.parent.name, mesh }));
        }),
      );
    }
    return models.get(name);
  }

  // ---- Drawing ----
  let world = null;
  let host = null;
  let visible = false;
  let frame = 0;
  let last = 0;
  let gone = false;
  let timing = null;

  function wake(who = world) {
    if (who !== world || !world || frame || !visible || document.hidden || gone) return;
    frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    frame = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    if (last) timing?.push(now - last);
    last = now;
    const busy = world.update(dt);
    renderer.render(world.scene, world.camera);
    world.drawn?.();
    if (gone) return;
    if (busy) wake();
    else last = 0;
  }

  function resize() {
    if (!world || !host) return;
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    world.camera.aspect = w / h;
    world.resize(w, h);
    world.camera.updateProjectionMatrix();
    wake();
  }

  const sizes = new ResizeObserver(resize);
  const sight = new IntersectionObserver((entries) => {
    visible = entries.at(-1).isIntersecting;
    last = 0;
    wake();
  });
  const onVisibility = () => {
    last = 0;
    timing = null; // a hidden tab is not a slow phone
    wake();
  };
  document.addEventListener('visibilitychange', onVisibility);
  canvas.addEventListener('webglcontextlost', () => !gone && onFail());

  return {
    canvas,
    renderer,
    enamel,
    gum,
    newSet,
    load,
    wake,
    isShowing: (who) => who === world,

    show(nextWorld, nextHost) {
      if (nextWorld === world && nextHost === host) return;
      if (host) {
        sizes.unobserve(host);
        sight.unobserve(host);
      }
      world = nextWorld;
      host = nextHost;
      host.append(canvas);
      visible = true;
      last = 0;
      sizes.observe(host);
      sight.observe(host);
      resize();
    },

    // The opening doubles as a speed test. The middle frame is used, so one pause
    // while the graphics card warms up does not count against the device.
    startTiming: () => (timing = []),
    endTiming() {
      const times = timing?.sort((a, b) => a - b) ?? [];
      timing = null;
      if (times.length > 3 && 1000 / times[times.length >> 1] < SLOWEST) onFail();
    },

    destroy() {
      gone = true;
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', onVisibility);
      sizes.disconnect();
      sight.disconnect();
      for (const model of models.values()) {
        model.then((parts) => parts.forEach((p) => p.mesh.geometry.dispose())).catch(() => {});
      }
      renderer.dispose();
      canvas.remove();
    },
  };
}

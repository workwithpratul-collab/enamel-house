// The treatments in 3D, one of the studio's worlds. One number from 0 to 1 moves
// the chosen treatment forwards or backwards.
// Positions, stages and cameras for alignment and implant come from
// reference/treatments-reference.js. Light and materials are the studio's.
import {
  CatmullRomCurve3, DoubleSide, Group, LatheGeometry, Mesh, MeshPhysicalMaterial,
  PerspectiveCamera, Plane, Shape, ShapeGeometry, SphereGeometry, TubeGeometry, Vector2, Vector3,
} from 'three';
import { calm } from './dom.js';

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const part = (p, a, b) => {
  const x = clamp((p - a) / (b - a));
  return x * x * (3 - 2 * x);
};

// How far each crowded tooth starts from its place: sideways, forwards, turned, tipped.
const CROWDED = {
  14: [0.05, -0.04, -0.12, 0.02], 13: [0.15, 0.09, 0.34, 0.03],
  12: [0.15, -0.15, -0.42, -0.05], 11: [0.03, 0.06, 0.3, 0.03],
  21: [-0.05, -0.05, -0.12, -0.05], 22: [-0.12, 0.1, -0.46, 0.05],
  23: [-0.15, 0.03, -0.22, -0.04], 24: [-0.06, -0.05, 0.18, 0],
  44: [0.04, -0.03, -0.1, 0], 43: [0.14, 0.07, 0.3, 0.03],
  42: [0.13, -0.12, -0.5, -0.05], 41: [0.05, 0.07, 0.36, 0.03],
  31: [-0.03, -0.07, -0.32, -0.04], 32: [-0.1, 0.09, 0.46, 0.04],
  33: [-0.13, -0.02, -0.3, -0.03], 34: [-0.04, 0, 0.1, 0],
};

const solid = (mesh) => {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
};
const copyOf = ({ mesh: source }) => {
  const mesh = solid(source.clone());
  source.matrixWorld.decompose(mesh.position, mesh.quaternion, mesh.scale);
  return mesh;
};

// ---- Alignment and implant share one mouth ----
function buildMouth(studio, set, parts) {
  const root = new Group();
  const upper = new Group();
  const lower = new Group();
  root.add(upper, lower);
  set.scene.add(root);

  const teeth = {};
  const home = {};
  let lowerGum;
  for (const item of parts) {
    const mesh = copyOf(item);
    const jaw = item.name === 'gum_lower' || /^t[34]/.test(item.name) ? lower : upper;
    if (item.name.startsWith('gum')) {
      mesh.material = studio.gum;
      jaw.add(mesh);
      if (jaw === lower) lowerGum = mesh;
      continue;
    }
    // Each tooth turns around its own middle.
    mesh.material = studio.enamel;
    mesh.updateMatrix();
    mesh.geometry.computeBoundingBox();
    const middle = mesh.geometry.boundingBox.getCenter(new Vector3()).applyMatrix4(mesh.matrix);
    const holder = new Group();
    holder.position.copy(middle);
    mesh.position.sub(middle);
    holder.add(mesh);
    jaw.add(holder);
    const id = item.name.slice(1);
    teeth[id] = holder;
    home[id] = middle;
  }

  const titanium = new MeshPhysicalMaterial({ color: 0xaeb4bc, metalness: 0.95, roughness: 0.32 });
  const clearGum = studio.gum.clone();
  clearGum.transparent = true;
  clearGum.depthWrite = false;
  const crownCut = new Plane(new Vector3(0, 1, 0), 0.62);
  const crown = studio.enamel.clone();
  crown.side = DoubleSide;
  crown.clippingPlanes = [crownCut];

  const post = new Group();
  const outline = [[0, -1.05], [0.09, -1.03], [0.15, -0.9], [0.185, -0.5], [0.2, 0], [0, 0]];
  post.add(solid(new Mesh(new LatheGeometry(outline.map((a) => new Vector2(...a)), 28), titanium)));
  const thread = [];
  for (let k = 0; k <= 240; k++) {
    const t = k / 240;
    const r = 0.13 + 0.075 * Math.min(1, t * 1.6);
    thread.push(new Vector3(Math.cos(t * Math.PI * 18) * r, -0.96 + t * 0.9, Math.sin(t * Math.PI * 18) * r));
  }
  post.add(new Mesh(new TubeGeometry(new CatmullRomCurve3(thread), 300, 0.022, 6), titanium));
  const joint = [[0, 0], [0.15, 0], [0.21, 0.1], [0.15, 0.36], [0.11, 0.4], [0, 0.4]];
  const connector = solid(new Mesh(new LatheGeometry(joint.map((a) => new Vector2(...a)), 28), titanium));
  lower.add(post, connector);

  const gap = home[36];
  const molar = teeth[36];

  return {
    draw(mode, p, yaw) {
      const aligning = mode === 'align';
      upper.visible = aligning;
      upper.position.y = aligning ? 0.14 : 0;
      lower.position.y = aligning ? -0.14 : 0;
      root.rotation.y = yaw;
      for (const id in teeth) {
        const tooth = teeth[id];
        tooth.position.copy(home[id]);
        tooth.rotation.set(0, 0, 0);
        const off = aligning && CROWDED[id];
        if (!off) continue;
        const order = (id[1] - 1) * 0.07;
        const left = 1 - part(p, 0.1 + order, 0.75 + order);
        tooth.position.x += off[0] * left;
        tooth.position.z += off[1] * left;
        tooth.rotation.y = off[2] * left;
        tooth.rotation.z = off[3] * left;
      }

      molar.visible = aligning || p > 0.82;
      molar.children[0].material = aligning ? studio.enamel : crown;
      post.visible = !aligning && p > 0.05;
      connector.visible = !aligning && p > 0.67;
      const seen = 1 - 0.62 * part(p, 0.04, 0.16) + 0.62 * part(p, 0.9, 1);
      lowerGum.material = aligning || seen > 0.97 ? studio.gum : clearGum;
      clearGum.opacity = seen;
      if (aligning) return;

      const placed = part(p, 0.12, 0.48);
      post.position.set(gap.x, -0.58 + (1 - placed) * 1.9, gap.z);
      post.rotation.y = -placed * 14;
      connector.position.set(gap.x, -0.58 + (1 - part(p, 0.68, 0.8)) * 1.3, gap.z);
      const lift = (1 - part(p, 0.83, 0.97)) * 1.5;
      molar.position.y = gap.y + lift;
      crownCut.constant = 0.62 - lift;
    },
    look(mode, camera, aspect) {
      if (mode === 'align') {
        const d = Math.max(13, 12 / Math.min(1.25, aspect));
        camera.position.set(0, d * 0.03 - 0.2, d + 2);
        camera.lookAt(0, -0.1, 2);
        set.floor.position.y = -2.7;
        set.aim(0);
      } else {
        const d = Math.max(10.5, 10 / Math.min(1.2, aspect));
        camera.position.set(gap.x + d * 0.62, d * 0.33 - 0.5, gap.z + d * 0.71);
        camera.lookAt(gap.x - 0.1, -0.35, gap.z);
        set.floor.position.y = -2.5;
        set.aim(Math.atan2(0.62, 0.71));
      }
    },
  };
}

// ---- Root canal: one molar, cut cleanly in half from crown to root tips ----
const CUT = 2.3; // the side of the tooth towards the cheek is taken away up to here
const CHAMBER = { y: -0.58, z: -0.5 };
const CANALS = [
  [[-0.6, -0.76], [-0.85, -0.84], [-1.1, -0.88], [-1.32, -0.9]],
  [[-0.6, -0.26], [-0.85, -0.22], [-1.1, -0.33], [-1.35, -0.45], [-1.55, -0.57], [-1.68, -0.65]],
]; // [height, depth] from the chamber down

// The outline left on the tooth by the cut, as a ring of [across, height] points.
function outlineAt(mesh, x) {
  const { position } = mesh.geometry.attributes;
  const index = mesh.geometry.index.array;
  mesh.updateMatrix();
  const points = [];
  for (let i = 0; i < position.count; i++) {
    points.push(new Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrix));
  }
  const key = (v) => `${v.y.toFixed(4)},${v.z.toFixed(4)}`;
  const links = new Map();
  const link = (a, b) => links.set(key(a), [...(links.get(key(a)) ?? []), b]);
  for (let i = 0; i < index.length; i += 3) {
    const crossing = [];
    for (let k = 0; k < 3; k++) {
      // Ordered the same way from both sides of an edge, so the points match exactly.
      const pair = [points[index[i + k]], points[index[i + ((k + 1) % 3)]]];
      const [a, b] = pair.sort((m, o) => m.x - o.x || m.y - o.y || m.z - o.z);
      if (a.x < x && b.x >= x) crossing.push(a.clone().lerp(b, (x - a.x) / (b.x - a.x)));
    }
    if (crossing.length === 2) {
      link(crossing[0], crossing[1]);
      link(crossing[1], crossing[0]);
    }
  }
  const rings = [];
  const used = new Set();
  for (const start of links.keys()) {
    if (used.has(start)) continue;
    const ring = [];
    let at = start;
    while (at && !used.has(at)) {
      used.add(at);
      const next = links.get(at).find((v) => !used.has(key(v)));
      const [y, z] = at.split(',').map(Number);
      ring.push(new Vector2(-z, y));
      at = next && key(next);
    }
    rings.push(ring);
  }
  return rings.sort((a, b) => b.length - a.length)[0];
}

// Moves the outline inwards: thick enamel on the crown, almost none on the roots.
function insetOutline(ring) {
  const area = ring.reduce((sum, a, i) => sum + a.cross(ring[(i + 1) % ring.length]), 0);
  const side = Math.sign(area);
  const near = (i, step) => ring[(i + step + ring.length) % ring.length];
  let inner = ring.map((at, i) => {
    const along = near(i, 3).clone().sub(near(i, -3)).normalize();
    const depth = 0.015 + 0.1 * part(at.y, -0.75, -0.35);
    return new Vector2(at.x - along.y * side * depth, at.y + along.x * side * depth);
  });
  for (let pass = 0; pass < 6; pass++) {
    inner = inner.map((at, i) => {
      const a = inner[(i + inner.length - 1) % inner.length];
      const b = inner[(i + 1) % inner.length];
      return new Vector2((a.x + at.x * 2 + b.x) / 4, (a.y + at.y * 2 + b.y) / 4);
    });
  }
  return inner;
}

function buildTooth(studio, set, parts) {
  const group = new Group();
  set.scene.add(group);

  const keepBack = new Plane(new Vector3(-1, 0, 0), CUT);
  const cutEnamel = studio.enamel.clone();
  cutEnamel.clippingPlanes = [keepBack];
  cutEnamel.side = DoubleSide;
  const tooth = copyOf(parts[0]);
  tooth.material = cutEnamel;
  group.add(tooth);

  const flat = (color, extra) =>
    // The cut faces away from the main light, so it gives back a little light of its own.
    new MeshPhysicalMaterial({
      color, emissive: color, emissiveIntensity: 0.42, roughness: 0.55, side: DoubleSide, ...extra,
    });
  // Shapes are drawn as [across, height] and stood up against the cut.
  const onCut = (mesh, out) => {
    mesh.rotation.y = Math.PI / 2;
    mesh.position.x = CUT + out;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const ring = outlineAt(tooth, CUT);
  onCut(new Mesh(new ShapeGeometry(new Shape(ring)), flat(0xf8f2e6)), 0);
  onCut(new Mesh(new ShapeGeometry(new Shape(insetOutline(ring))), flat(0xf0d3a6)), 0.004);

  // The space inside, three times over: empty, with its soft tissue, and filled.
  const below = new Plane(new Vector3(0, -1, 0), 0);
  const belowFill = new Plane(new Vector3(0, -1, 0), 0);
  const aboveOpening = new Plane(new Vector3(0, 1, 0), 0);
  const empty = flat(0x5a2438);
  const tissue = flat(0xc4006a, { clippingPlanes: [below], roughness: 0.4 });
  const filling = flat(0xe58a9c, { clippingPlanes: [belowFill], roughness: 0.4 });

  const canal = (points, size) => {
    const curve = new CatmullRomCurve3(points.map(([y, z]) => new Vector3(0, y, z)));
    const rings = 48;
    const around = 12;
    const geometry = new TubeGeometry(curve, rings, 0.085 * size, around);
    // Narrower towards the tip of the root.
    const at = geometry.attributes.position;
    const v = new Vector3();
    for (let i = 0; i <= rings; i++) {
      const middle = curve.getPointAt(i / rings);
      const width = 1 - 0.68 * (i / rings);
      for (let k = 0; k <= around; k++) {
        const n = i * (around + 1) + k;
        v.fromBufferAttribute(at, n).sub(middle).multiplyScalar(width).add(middle);
        at.setXYZ(n, v.x, v.y, v.z);
      }
    }
    return geometry;
  };
  const inside = (material, size, thick) => {
    const space = new Group();
    for (const points of CANALS) space.add(new Mesh(canal(points, size), material));
    const chamber = new Mesh(new SphereGeometry(1, 32, 24), material);
    chamber.position.set(0, CHAMBER.y, CHAMBER.z);
    chamber.scale.set(0.1, 0.17 * size, 0.34 * size);
    space.add(chamber);
    space.scale.x = thick;
    space.position.x = CUT + 0.006;
    group.add(space);
    return space;
  };
  inside(empty, 1.12, 0.12);
  const tissueSpace = inside(tissue, 0.94, 0.5);
  const fillSpace = inside(filling, 1, 0.5);

  // The way in, from the top of the tooth to the chamber.
  const top = (z) => {
    const heights = ring.filter((v) => Math.abs(-v.x - z) < 0.05).map((v) => v.y);
    return Math.max(...heights);
  };
  const wayIn = new Shape(
    [[-0.66, top(-0.66)], [-0.5, top(-0.5)], [-0.34, top(-0.34)], [-0.38, -0.55], [-0.62, -0.55]].map(
      ([z, y]) => new Vector2(-z, y),
    ),
  );
  const opening = onCut(
    new Mesh(new ShapeGeometry(wayIn), flat(0x5a2438, { clippingPlanes: [aboveOpening] })),
    0.01,
  );
  const plug = onCut(
    new Mesh(new ShapeGeometry(wayIn), flat(0xe58a9c, { clippingPlanes: [belowFill] })),
    0.016,
  );

  const crownCut = new Plane(new Vector3(0, 1, 0), 0);
  const crownMaterial = studio.enamel.clone();
  crownMaterial.side = DoubleSide;
  crownMaterial.clippingPlanes = [crownCut];
  const crown = new Group();
  const cap = copyOf(parts[0]);
  cap.material = crownMaterial;
  const middle = new Vector3(2.19, -0.35, -0.46);
  cap.position.sub(middle);
  crown.add(cap);
  crown.scale.setScalar(1.05);
  group.add(crown);

  return {
    draw(mode, p) {
      aboveOpening.constant = -(0.15 - 0.75 * part(p, 0.03, 0.24));
      opening.visible = p > 0.03;
      below.constant = 0.1 - 1.95 * part(p, 0.3, 0.5); // washed out from the top down
      tissueSpace.visible = p < 0.5;
      belowFill.constant = -1.85 + 2 * part(p, 0.56, 0.77); // filled from the tips up
      fillSpace.visible = plug.visible = p > 0.56;
      const lift = (1 - part(p, 0.81, 0.96)) * 1.5;
      crown.visible = p > 0.8;
      crown.position.set(middle.x, middle.y + lift, middle.z);
      crownCut.constant = 0.46 - lift;
    },
    look(mode, camera, aspect, yaw) {
      const d = Math.max(5.2, 4.6 / Math.min(1, aspect));
      const angle = Math.atan2(0.9, 0.42) + yaw;
      camera.position.set(2.25 + Math.sin(angle) * d, 0.35, -0.46 + Math.cos(angle) * d);
      camera.lookAt(2.25, -0.72, -0.46);
      set.aim(Math.atan2(0.9, 0.42));
    },
  };
}

// `dark` is true on the wine background, where the floor needs a deeper shadow.
export function createTreatments3d(studio, { dark }) {
  const camera = new PerspectiveCamera(26, 1, 1.5, 60);
  const { canvas } = studio;
  const built = new Map(); // 'mouth' or 'tooth36' -> { set, scene model }
  let mode = null;
  let showing = null;
  let p = 0;
  let pTo = 0;
  let yaw = 0;
  let yawTo = 0;
  let onReady = null;

  const world = {
    camera,
    get scene() {
      return showing.set.scene;
    },
    update(dt) {
      const ease = calm ? 1 : 1 - Math.exp(-dt * 12);
      p += (pTo - p) * ease;
      yaw += (yawTo - yaw) * ease;
      const busy = Math.abs(pTo - p) > 0.0005 || Math.abs(yawTo - yaw) > 0.0005;
      if (!busy) [p, yaw] = [pTo, yawTo];
      showing.model.draw(mode, p, yaw);
      look();
      return busy;
    },
    resize: () => look(),
  };
  const wake = () => showing && studio.wake(world);
  const look = () => showing.model.look(mode, camera, camera.aspect, yaw);

  async function build(name) {
    if (!built.has(name)) {
      const parts = await studio.load(name);
      const set =
        name === 'mouth'
          ? studio.newSet(-2.6, { reach: 6, contact: [0, 0.6, 8, 6] })
          : studio.newSet(-1.95, { reach: 3.2, contact: [2, -0.5, 2.6, 2.2] });
      if (dark) {
        set.shade.color.set(0x16040b);
        set.shade.opacity = 0.5;
        set.patch.material.color.set(0x16040b);
      }
      const model = (name === 'mouth' ? buildMouth : buildTooth)(studio, set, parts);
      built.set(name, { set, model });
    }
    return built.get(name);
  }

  let drag = null;
  const listen = (type, handler) =>
    canvas.addEventListener(type, (e) => studio.isShowing(world) && handler(e));
  listen('pointerdown', (e) => {
    canvas.style.cursor = '';
    if (e.isPrimary && !e.button) drag = { x: e.clientX, yaw: yawTo };
  });
  listen('pointermove', (e) => {
    if (!drag) return;
    const moved = e.clientX - drag.x;
    if (Math.abs(moved) > 8) canvas.setPointerCapture(e.pointerId);
    const sign = mode === 'root' ? -1 : 1; // there the camera moves, not the tooth
    yawTo = clamp(drag.yaw + sign * moved * 0.006, -0.6, 0.6);
    wake();
  });
  for (const type of ['pointerup', 'pointercancel']) listen(type, () => (drag = null));

  return {
    world,
    isReady: () => showing !== null,
    // Loads what the treatment needs, then shows it. tooth36.glb waits for root canal.
    async show(next, at) {
      mode = next;
      const ready = await build(next === 'root' ? 'tooth36' : 'mouth');
      if (mode !== next) return; // the visitor has already picked another
      showing = ready;
      p = pTo = at;
      yaw = yawTo = 0;
      onReady?.();
      wake();
    },
    set(to) {
      pTo = to;
      wake();
    },
    whenReady(callback) {
      onReady = callback;
      if (showing) callback();
    },
  };
}

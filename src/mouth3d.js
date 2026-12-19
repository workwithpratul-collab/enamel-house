// The 3D mouth, one of the studio's worlds. It answers to the same calls as
// mouth2d.js, so main.js can swap one for the other.
import { Group, PerspectiveCamera, Raycaster, Vector2, Vector3 } from 'three';

const START_TURN = -0.3; // radians, shows the lower left molars
const MAX_TURN = 1.2;

export async function createMouth3d(studio, { opening, onChoose, onOpen, onMove, onHover }) {
  const parts = await studio.load('mouth');
  const { canvas, enamel, gum } = studio;
  const { scene } = studio.newSet(-4.35, { contact: [0.8, -1, 7.5, 5.5] });
  const camera = new PerspectiveCamera(26, 1, 5, 80);

  const dye = enamel.clone();
  dye.color.set(0xc4006a);
  dye.sheen = 0.12; // the dye keeps its full colour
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
  for (const { name, mesh: source } of parts) {
    const mesh = source.clone();
    source.matrixWorld.decompose(mesh.position, mesh.quaternion, mesh.scale);
    const isLower = name === 'gum_lower' || /^t[34]/.test(name);
    (isLower ? lower : upper).add(mesh);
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

  let current = null;
  let hovered = null;
  let turn = START_TURN;
  let turnTo = START_TURN;
  let open = opening ? 0 : 1; // runs once, when the page loads
  let hold = 0.25; // seconds: the still picture fades out before anything moves
  let wideness = 1; // set by scrolling, as the mouth arrives in the closing section
  if (opening) studio.startTiming();

  const world = { scene, camera, update, resize, drawn: onMove };
  const wake = () => studio.wake(world);

  function update(dt) {
    const ease = opening ? 1 - Math.exp(-dt * 9) : 1;
    let busy = false;

    turn += (turnTo - turn) * ease;
    if (Math.abs(turnTo - turn) > 0.001) busy = true;

    if (open < 1 && hold > 0) {
      hold -= dt;
      busy = true;
    } else if (open < 1) {
      open = Math.min(1, open + dt / 1.1);
      busy = true;
      if (open === 1) {
        onOpen?.();
        studio.endTiming();
      }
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

    const wide = (1 - (1 - open) ** 3) * wideness;
    mouth.rotation.y = turn;
    mouth.position.x = -Math.sin(turn) * 1.5; // keeps the turned mouth in the middle
    lower.rotation.x = wide * 0.27;
    upper.rotation.x = -wide * 0.2;
    return busy;
  }

  function resize(w, h) {
    const away = Math.max(22.5, 21 / Math.min(1.2, w / h));
    camera.position.set(0, away * 0.16 - 1.2, away);
    camera.lookAt(0, -1.4, 0);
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

  const onPage = (at) => {
    const box = canvas.getBoundingClientRect();
    at.project(camera);
    return { x: box.left + ((at.x + 1) / 2) * box.width, y: box.top + ((1 - at.y) / 2) * box.height };
  };

  // Where the chosen tooth is on the page, for its name tag and for the booking to open from.
  const middleOf = (mesh) => {
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    return onPage(mesh.localToWorld(mesh.geometry.boundingBox.getCenter(new Vector3())));
  };
  const point = (id) => {
    const mesh = teeth.get(id);
    return mesh && studio.isShowing(world) ? middleOf(mesh) : null;
  };

  // The height on the page that lies between the two jaws, at the front.
  const gap = () => onPage(new Vector3(0, -0.12, 2)).y;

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
    onHover?.(mesh?.userData.id ?? null);
    wake();
  };

  let drag = null;
  const listen = (type, handler) =>
    canvas.addEventListener(type, (e) => studio.isShowing(world) && handler(e));
  listen('pointerdown', (e) => {
    if (e.isPrimary && !e.button) drag = { x: e.clientX, turn: turnTo, moved: false };
  });
  listen('pointermove', (e) => {
    if (!drag) {
      if (e.pointerType === 'mouse') hover(teeth.get(toothAt(e)) ?? null);
      return;
    }
    const moved = e.clientX - drag.x;
    if (!drag.moved) {
      if (Math.abs(moved) < 8) return;
      drag.moved = true;
      hover(null);
      canvas.style.cursor = 'grabbing';
      canvas.setPointerCapture(e.pointerId);
    }
    turnTo = Math.max(-MAX_TURN, Math.min(MAX_TURN, drag.turn + moved * 0.008));
    wake();
  });
  listen('pointerup', (e) => {
    const tapped = drag && !drag.moved && toothAt(e);
    drag = null;
    canvas.style.cursor = tapped && e.pointerType === 'mouse' ? 'pointer' : '';
    if (tapped) onChoose(tapped);
  });
  listen('pointercancel', () => (drag = null));
  listen('pointerleave', () => {
    if (!drag?.moved) drag = null;
    hover(null);
  });

  return {
    world,
    select,
    point,
    gap,
    setOpen(amount) {
      wideness = amount;
      wake();
    },
  };
}

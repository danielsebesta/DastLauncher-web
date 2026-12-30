import {
  ACESFilmicToneMapping,
  DirectionalLight,
  Group,
  Mesh,
  Object3D,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createControls } from './controls';
import { createFinish } from './finish';
import { createLean } from './lean';
import { ENTRANCES, POSES } from './poses';
import { createReflections } from './reflections';
import { createScreen } from './screen';
import { createSpring } from './spring';

const DISTANCE = 9;
const FOV = 20;
const PHONE_HEIGHT = 2.36;
const CLOSEST = 2;
const CLOSEST_FRAMED = 1.35;
const LEAN_YAW = 0.2;
const LEAN_PITCH = 0.1;
const LEAN_SHIFT = 0.012;
const SCROLL_SHIFT = 0.075;
const IDLE_FPS = 30;
const IDLE_ANGULAR_SPEED = 2 * Math.PI / 7.5;
const LEVEL = { x: 0, y: 0 };
const GESTURES = ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'dblclick', 'keydown'];

const main = document.querySelector<HTMLElement>('main[data-model]')!;
const slots = [...main.querySelectorAll<HTMLElement>('[data-phone]')];
const inputs = [...document.querySelectorAll<HTMLInputElement>('input[name=look]')];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const compactLooks = matchMedia('(max-width: 859px)');
const look = () => inputs.find((input) => input.checked)!.value;
const media = (wallpaper: string, file: string) => `${main.dataset['media']}${wallpaper}/${file}`;

const tick = (milliseconds: number) => {
  if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(milliseconds);
};

function createPhone(model: Object3D, poster: string, wake: () => void) {
  const body = model.clone(true);
  const screen = createScreen(poster, wake);
  const display = body.getObjectByName('screen') as Mesh;
  display.material = screen.material;
  display.position.z += 0.006;
  const tint = createFinish(body);
  const group = new Group();
  group.add(body);
  return { group, screen, tint, select: createSpring() };
}

function describe(slot: HTMLElement) {
  slot.tabIndex = 0;
  slot.setAttribute('role', 'group');
  slot.setAttribute('aria-label', main.dataset['turn']!);
}

async function start() {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.setScissorTest(true);
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 4, 16);
  camera.position.z = DISTANCE;
  const generator = new PMREMGenerator(renderer);
  scene.environment = generator.fromScene(new RoomEnvironment(), 0.02).texture;
  const key = new DirectionalLight(0xffffff, 1.6);
  key.position.set(-3, 4, 5);
  const rim = new DirectionalLight(0xffffff, 1.1);
  rim.position.set(4, 1, -3);
  scene.add(key, rim);

  let isAsleep = true;
  let last = 0;
  let idleTime = 0;
  const canAnimate = () => !document.hidden && !reducedMotion.matches;
  const wake = () => {
    if (!isAsleep || !canAnimate()) return;
    isAsleep = false;
    last = performance.now();
    renderer.setAnimationLoop(frame);
  };
  const sleep = () => {
    isAsleep = true;
    renderer.setAnimationLoop(null);
  };

  const reflectionOf = createReflections(
    generator,
    (wallpaper) => main.querySelector<HTMLImageElement>(`[data-art='${wallpaper}'] img`)!.src,
    wake,
  );

  const { scene: model } = await new GLTFLoader().loadAsync(main.dataset['model']!);
  const views = slots.map((slot, index) => {
    const name = slot.dataset['phone']!;
    const canvas = slot.querySelector('canvas')!;
    const count = name === 'looks' ? inputs.length : 1;
    const phones = [...Array(count)].map(() => createPhone(model, media(look(), slot.dataset['poster']!), wake));
    for (const phone of phones) scene.add(phone.group);
    const framed = slot.matches('.framed');
    const closest = () => {
      if (name === 'looks' && !compactLooks.matches) return 1.1;
      return framed || name === 'looks' ? CLOSEST_FRAMED : CLOSEST;
    };
    const control = createControls(slot, closest);
    const side = POSES[name]!.ry > 0 ? -1 : 1;
    const appear = createSpring();
    for (const gesture of GESTURES) slot.addEventListener(gesture, wake, { passive: true });
    describe(slot);
    if (name === 'looks') slot.addEventListener('mousedown', (event) => event.preventDefault());
    const view = { slot, canvas, context: canvas.getContext('2d')!, name, phones, control, side, appear, phase: index * 0.8, lean: (_: number) => LEVEL, depth: 0, drawn: '', width: 0, height: 0, visible: false };
    if (framed) Object.assign(view, { lean: createLean(slot, () => view.visible, wake), depth: 1 });
    return view;
  });

  const size = { width: 0, height: 0 };
  const measure = () => {
    const ratio = Math.min(devicePixelRatio, 2);
    for (const view of views) {
      view.width = Math.round(view.canvas.clientWidth * ratio);
      view.height = Math.round(view.canvas.clientHeight * ratio);
      view.canvas.width = view.width;
      view.canvas.height = view.height;
      view.drawn = '';
    }
    size.width = Math.max(1, ...views.map((view) => view.width));
    size.height = Math.max(1, ...views.map((view) => view.height));
    renderer.setSize(size.width, size.height, false);
    wake();
  };
  const resizing = new ResizeObserver(measure);
  for (const view of views) resizing.observe(view.canvas);

  const seeing = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const view = views.find((candidate) => candidate.slot === entry.target)!;
        const visible = entry.intersectionRatio > 0.35;
        if (visible === view.visible) continue;
        view.visible = visible;
        if (visible) tick(8);
        for (const phone of view.phones) visible && canAnimate() ? phone.screen.play() : phone.screen.pause();
        if (visible) wake();
      }
    },
    { threshold: [0, 0.35, 0.6] },
  );
  for (const view of views) seeing.observe(view.slot);

  const syncMotion = () => {
    const running = canAnimate();
    for (const view of views) {
      if (reducedMotion.matches) {
        view.drawn = '';
        delete view.slot.dataset['drawn'];
      }
      for (const phone of view.phones) running && view.visible ? phone.screen.play() : phone.screen.pause();
    }
    if (running) wake();
    else sleep();
  };
  document.addEventListener('visibilitychange', syncMotion);
  reducedMotion.addEventListener('change', syncMotion);
  compactLooks.addEventListener('change', wake);
  addEventListener('scroll', wake, { passive: true });
  addEventListener('change', (event) => {
    if (!(event.target as Element).matches('input[name=look]')) return;
    tick(15);
    wake();
  });

  function frame(now: number) {
    const elapsed = Math.max(0, now - last) / 1000;
    const seconds = Math.min(0.05, elapsed);
    last = now;
    idleTime += elapsed;
    const idleFrame = Math.floor(idleTime * IDLE_FPS);
    const idleAngle = (idleFrame / IDLE_FPS) * IDLE_ANGULAR_SPEED;
    const current = look();
    let hasVisiblePhone = false;
    for (const view of views) {
      const box = view.slot.getBoundingClientRect();
      if (box.bottom < 0 || box.top > innerHeight || !view.width) {
        view.appear = createSpring();
        continue;
      }
      const singleLook = view.name === 'looks' && compactLooks.matches;
      const phones = singleLook ? view.phones.slice(0, 1) : view.phones;
      const comparison = phones.length > 1;
      if (!phones.every(({ screen }) => screen.isReady())) continue;
      hasVisiblePhone = true;
      const entered = view.appear(box.top < innerHeight * 0.8 ? 1 : 0, seconds);
      const away = 1 - entered;
      const from = ENTRANCES[view.name] ?? {};
      const travel = Math.max(-1, Math.min(1, (box.top + box.height / 2 - innerHeight / 2) / innerHeight));
      const pose = POSES[view.name]!;
      const aspect = view.width / view.height;
      const tall = 2 * DISTANCE * Math.tan((FOV * Math.PI) / 360);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      const user = view.control(seconds, now);
      const lean = view.lean(seconds);
      phones.forEach(({ screen }, index) => {
        const wallpaper = comparison ? inputs[index]!.value : current;
        screen.show(media(wallpaper, view.slot.dataset['screen']!));
        screen.step(seconds);
      });
      const placement = [entered, travel, user.yaw, user.pitch, user.zoom, user.idle, lean.x, lean.y].map((value) => value.toFixed(4));
      const reflection = view.depth || singleLook ? reflectionOf(current) : undefined;
      const picture = [current, Boolean(reflection), idleFrame, ...placement, ...phones.map(({ screen }) => screen.picture())].join();
      if (picture === view.drawn) continue;
      view.drawn = picture;
      view.slot.toggleAttribute('data-zoomed', !comparison && user.zoom > 1.04);
      const room = view.slot.clientHeight / view.canvas.clientHeight;
      const fit = (tall * (singleLook ? 0.8 : 0.9) * pose.scale * room) / PHONE_HEIGHT;
      const gap = Math.min(tall * aspect / (phones.length + 0.6), fit * 1.35);
      const phoneFit = comparison ? Math.min(fit, gap / (PHONE_HEIGHT * 0.54)) : fit;
      for (const other of views) {
        other.phones.forEach((phone, index) => (phone.group.visible = other === view && index < phones.length));
      }
      phones.forEach((phone, index) => {
        const rank = comparison ? index - (phones.length - 1) / 2 : 0;
        const wallpaper = comparison ? inputs[index]!.value : current;
        const active = wallpaper === current;
        const zoom = active ? user.zoom : 1;
        const emphasis = comparison ? phone.select(active ? 1 : 0, seconds) : 1;
        const scale = phoneFit * zoom * (0.84 + 0.16 * emphasis) * (1 + away * (from.scale ?? 0));
        phone.tint(wallpaper, reflection?.surroundings);
        phone.screen.reflect(view.depth ? reflection?.haze : undefined);
        const angle = idleAngle + view.phase + rank * 0.22;
        const strength = (active ? user.idle : 0.68) / Math.max(1, zoom);
        const sway = Math.sin(angle * 0.7) * strength;
        const bob = Math.sin(angle) * strength;
        const roll = (Math.sin(angle + 0.75) * 0.016 + Math.sin(angle * 2.3) * 0.004) * strength;
        const tilt = comparison ? rank * -0.1 : travel * 0.55;
        const baseline = comparison ? (scale - phoneFit) * PHONE_HEIGHT * 0.5 : 0;
        phone.group.position.set(
          rank * gap * (0.9 + entered * 0.1) + (lean.x * LEAN_SHIFT + sway * 0.01) * tall,
          (pose.y - travel * view.depth * SCROLL_SHIFT + bob * 0.015) * tall * room
            + baseline + away * (from.y ?? 0) * tall,
          comparison ? -0.18 * (1 - emphasis) : 0,
        );
        phone.group.scale.setScalar(scale);
        phone.group.rotation.set(
          pose.rx + (comparison ? 0 : travel * 0.12) + (active ? user.pitch : 0) + lean.y * LEAN_PITCH + bob * 0.018,
          pose.ry + tilt + (active ? user.yaw : 0) + lean.x * LEAN_YAW
            + away * view.side * (from.ry ?? 0) + sway * 0.032,
          pose.rz + away * view.side * (from.rz ?? 0) + roll,
        );
      });
      renderer.setViewport(0, 0, view.width, view.height);
      renderer.setScissor(0, 0, view.width, view.height);
      renderer.render(scene, camera);
      view.context.clearRect(0, 0, view.width, view.height);
      view.context.drawImage(renderer.domElement, 0, size.height - view.height, view.width, view.height, 0, 0, view.width, view.height);
      view.slot.dataset['drawn'] = '';
    }
    if (!hasVisiblePhone) sleep();
  }
}

void start().catch(() => delete document.documentElement.dataset['stage']);

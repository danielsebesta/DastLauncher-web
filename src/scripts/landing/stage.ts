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
import { ENTRANCES, POSES } from './poses';
import { createScreen } from './screen';
import { createSpring } from './spring';

const DISTANCE = 9;
const FOV = 20;
const PHONE_HEIGHT = 2.36;
const FAN = [0, -1, 1, -2, 2];

const main = document.querySelector<HTMLElement>('main[data-model]')!;
const slots = [...main.querySelectorAll<HTMLElement>('[data-phone]')];
const inputs = [...document.querySelectorAll<HTMLInputElement>('input[name=look]')];
const look = () => inputs.find((input) => input.checked)!.value;
const media = (wallpaper: string, file: string) => `${main.dataset['media']}${wallpaper}/${file}`;

const tick = (milliseconds: number) => {
  if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(milliseconds);
};

function createPhone(model: Object3D, url: string) {
  const body = model.clone(true);
  const screen = createScreen(url);
  const display = body.getObjectByName('screen') as Mesh;
  display.material = screen.material;
  display.position.z += 0.006;
  const tint = createFinish(body);
  const group = new Group();
  group.add(body);
  return { group, screen, tint };
}

async function start() {
  const renderer = new WebGLRenderer({ antialias: true, alpha: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.setScissorTest(true);
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 4, 16);
  camera.position.z = DISTANCE;
  scene.environment = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.02).texture;
  const key = new DirectionalLight(0xffffff, 1.6);
  key.position.set(-3, 4, 5);
  const rim = new DirectionalLight(0xffffff, 1.1);
  rim.position.set(4, 1, -3);
  scene.add(key, rim);

  const { scene: model } = await new GLTFLoader().loadAsync(main.dataset['model']!);
  const views = slots.map((slot) => {
    const name = slot.dataset['phone']!;
    const canvas = slot.querySelector('canvas')!;
    const count = name === 'looks' ? FAN.length : 1;
    const phones = [...Array(count)].map(() => createPhone(model, media(look(), slot.dataset['screen']!)));
    for (const phone of phones) scene.add(phone.group);
    const control = createControls(slot);
    const side = slot.closest('.flip') ? -1 : 1;
    const appear = createSpring();
    return { slot, canvas, context: canvas.getContext('2d')!, name, phones, control, side, appear, width: 0, height: 0, visible: false };
  });

  const size = { width: 0, height: 0 };
  const measure = () => {
    const ratio = Math.min(devicePixelRatio, 2);
    for (const view of views) {
      view.width = Math.round(view.canvas.clientWidth * ratio);
      view.height = Math.round(view.canvas.clientHeight * ratio);
      view.canvas.width = view.width;
      view.canvas.height = view.height;
    }
    size.width = Math.max(1, ...views.map((view) => view.width));
    size.height = Math.max(1, ...views.map((view) => view.height));
    renderer.setSize(size.width, size.height, false);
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
        for (const phone of view.phones) visible ? phone.screen.play() : phone.screen.pause();
      }
    },
    { threshold: [0, 0.35, 0.6] },
  );
  for (const view of views) seeing.observe(view.slot);

  addEventListener('change', (event) => {
    if ((event.target as Element).matches('input[name=look]')) tick(15);
  });

  let last = performance.now();
  renderer.setAnimationLoop((now) => {
    const seconds = Math.min(0.05, (now - last) / 1000);
    last = now;
    const current = look();
    const rest = inputs.map((input) => input.value).filter((value) => value !== current);
    for (const view of views) {
      const box = view.slot.getBoundingClientRect();
      if (box.bottom < 0 || box.top > innerHeight || !view.width) {
        view.appear = createSpring();
        continue;
      }
      const entered = view.appear(box.top < innerHeight * 0.8 ? 1 : 0, seconds);
      const away = 1 - entered;
      const from = ENTRANCES[view.name] ?? {};
      const travel = Math.max(-1, Math.min(1, (box.top + box.height / 2 - innerHeight / 2) / innerHeight));
      const pose = POSES[view.name]!;
      const aspect = view.width / view.height;
      const tall = 2 * DISTANCE * Math.tan((FOV * Math.PI) / 360);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      const user = view.control(seconds);
      view.slot.toggleAttribute('data-zoomed', user.zoom > 1.04);
      const room = view.slot.clientHeight / view.canvas.clientHeight;
      const fit = ((tall * 0.9) / PHONE_HEIGHT) * pose.scale * user.zoom * room;
      for (const other of views) for (const phone of other.phones) phone.group.visible = other === view;
      view.phones.forEach((phone, index) => {
        const rank = FAN[index]!;
        const wallpaper = rank === 0 ? current : rest[index - 1]!;
        const narrow = view.phones.length > 1 ? Math.min(1, aspect * 0.95) : 1;
        const scale = fit * narrow * (1 - Math.abs(rank) * 0.1) * (1 + away * (from.scale ?? 0));
        const gap = Math.min(tall * aspect * 0.2, fit * narrow * 0.92);
        phone.tint(wallpaper);
        phone.screen.show(media(wallpaper, rank === 0 ? view.slot.dataset['screen']! : 'home.webp'));
        phone.screen.step(seconds);
        phone.group.position.set(rank * gap * entered * (1 - travel * travel * 0.4), pose.y * tall * room - Math.abs(rank) * 0.12 + away * (from.y ?? 0) * tall, -Math.abs(rank) * 0.7);
        phone.group.scale.setScalar(scale);
        phone.group.rotation.set(pose.rx + travel * 0.12 + user.pitch, pose.ry + travel * 0.55 - rank * 0.16 + user.yaw + away * view.side * (from.ry ?? 0), pose.rz + away * view.side * (from.rz ?? 0));
      });
      renderer.setViewport(0, 0, view.width, view.height);
      renderer.setScissor(0, 0, view.width, view.height);
      renderer.render(scene, camera);
      view.context.clearRect(0, 0, view.width, view.height);
      view.context.drawImage(renderer.domElement, 0, size.height - view.height, view.width, view.height, 0, 0, view.width, view.height);
      view.slot.dataset['drawn'] = '';
    }
  });
}

void start().catch(() => delete document.documentElement.dataset['stage']);

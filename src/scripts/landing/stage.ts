import {
  ACESFilmicToneMapping,
  DirectionalLight,
  Group,
  Mesh,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { between, TALL, WIDE, type Pose } from './poses';
import { createScreen } from './screen';

const DISTANCE = 9;
const FOV = 24;
const FAN = 2;

const canvas = document.querySelector<HTMLCanvasElement>('canvas[data-stage]');
const sections = [...document.querySelectorAll<HTMLElement>('[data-scene]')];

const mediaRoot = canvas?.dataset['media'] ?? '';
const look = () => document.querySelector<HTMLInputElement>('input[name=look]:checked')!.value;
const media = (wallpaper: string, file: string) => `${mediaRoot}${wallpaper}/${file}`;

async function start(target: HTMLCanvasElement) {
  const renderer = new WebGLRenderer({ canvas: target, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = ACESFilmicToneMapping;
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 4, 16);
  camera.position.z = DISTANCE;
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.02).texture;
  const key = new DirectionalLight(0xffffff, 1.6);
  key.position.set(-3, 4, 5);
  const rim = new DirectionalLight(0xffffff, 1.1);
  rim.position.set(4, 1, -3);
  scene.add(key, rim);

  const { scene: model } = await new GLTFLoader().loadAsync(target.dataset['model']!);

  const looks = [...document.querySelectorAll<HTMLInputElement>('input[name=look]')].map((input) => input.value);
  const phones = [...Array(1 + FAN * 2)].map((_, index) => {
    const body = model.clone(true);
    const screen = createScreen(media(look(), 'home.webp'));
    const display = body.getObjectByName('screen') as Mesh;
    display.material = screen.material;
    display.position.z += 0.006;
    const group = new Group();
    group.add(body);
    group.visible = index === 0;
    scene.add(group);
    return { group, screen };
  });
  const [lead, ...others] = phones;

  const view = { width: 1, height: 1 };
  const resize = () => {
    const { clientWidth: width, clientHeight: height } = target;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    view.height = 2 * DISTANCE * Math.tan((FOV * Math.PI) / 360);
    view.width = view.height * camera.aspect;
  };
  new ResizeObserver(resize).observe(target);
  resize();

  const pointer = { x: 0, y: 0 };
  addEventListener('pointermove', (event) => {
    pointer.x = event.clientX / innerWidth - 0.5;
    pointer.y = event.clientY / innerHeight - 0.5;
  });

  const where = () => {
    const middle = innerHeight / 2;
    const centers = sections.map((section) => {
      const box = section.getBoundingClientRect();
      return box.top + box.height / 2;
    });
    const next = centers.findIndex((center) => center > middle);
    if (next === 0) return { from: 0, to: 0, t: 0 };
    if (next < 0) return { from: sections.length - 1, to: sections.length - 1, t: 0 };
    return { from: next - 1, to: next, t: (middle - centers[next - 1]!) / (centers[next]! - centers[next - 1]!) };
  };

  let shown: Pose | undefined;
  let last = performance.now();
  const mirrored = document.documentElement.dir === 'rtl' ? -1 : 1;

  const frame = (now: number) => {
    const seconds = Math.min(0.05, (now - last) / 1000);
    last = now;
    const tall = innerWidth < 860;
    const table = tall ? TALL : WIDE;
    const { from, to, t } = where();
    const goal = between(table[sections[from]!.dataset['scene']!]!, table[sections[to]!.dataset['scene']!]!, t);
    const follow = 1 - Math.exp(-seconds * 9);
    shown ??= { ...goal };
    for (const name of Object.keys(goal) as (keyof Pose)[]) shown[name] += (goal[name] - shown[name]) * follow;

    const active = sections[t < 0.5 ? from : to]!;
    lead!.screen.show(media(look(), active.dataset['screen']!));
    const rest = looks.filter((name) => name !== look());
    others.forEach((phone, index) => phone.screen.show(media(rest[index]!, 'home.webp')));

    const unit = view.height * 0.3;
    const fit = shown.scale * unit;
    const bob = Math.sin(now / 1400) * 0.02;
    lead!.group.position.set(shown.x * view.width * mirrored, -shown.y * view.height + bob, 0);
    lead!.group.scale.setScalar(fit);
    lead!.group.rotation.set(shown.rx + pointer.y * 0.12, shown.ry * mirrored + pointer.x * 0.22, shown.rz * mirrored);

    others.forEach((phone, index) => {
      const side = index % 2 ? 1 : -1;
      const rank = Math.floor(index / 2) + 1;
      const spread = shown!.spread;
      phone.group.visible = spread > 0.02;
      const gap = Math.min(view.width * 0.205, fit * 1.22);
      phone.group.position.set(
        lead!.group.position.x + side * rank * gap * spread,
        lead!.group.position.y - rank * 0.14 * spread + bob * (rank % 2 ? -1 : 1),
        -rank * (0.5 + 0.4 * spread),
      );
      phone.group.scale.setScalar(fit * (0.6 + 0.4 * spread));
      phone.group.rotation.set(0.02 + pointer.y * 0.08, -side * rank * 0.2 * spread + pointer.x * 0.15, -side * rank * 0.035);
    });

    for (const phone of phones) phone.screen.step(seconds);
    renderer.render(scene, camera);
  };

  renderer.setAnimationLoop(frame);
}

if (canvas) void start(canvas).catch(() => delete document.documentElement.dataset['stage']);

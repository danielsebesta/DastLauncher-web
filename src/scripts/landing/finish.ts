import { CanvasTexture, Mesh, MeshStandardMaterial, Object3D, PlaneGeometry, SRGBColorSpace, Vector3 } from 'three';

const COLOURS: Record<string, [back: string, frame: string, logo: string]> = {
  'great-wave': ['#2e3034', '#8c8d90', '#b9bbc0'],
  'luna-moth': ['#77746f', '#c2bfba', '#e8e6e2'],
  jellyfish: ['#55575b', '#a4a5a8', '#d3d5d9'],
  monarchs: ['#1f2022', '#66676a', '#94969b'],
  'starry-night-moon': ['#8a8b8e', '#d0d1d3', '#f4f5f7'],
};
const GLYPH = [
  'M599.66 187.62a85 85 0 1 1 170 0v157a85 85 0 0 1-85 85h-185c-92.79 0-168 75.22-168 168 0 90.46 69.37 168 176 168a60 60 0 0 1 0 120c-32.41 0-129.09-1.78-211.65-84.35a288 288 0 0 1 203.65-491.65h52a48 48 0 0 0 48-48z',
  'M659.66 461.62h50a60 60 0 0 1 0 120h-50a60 60 0 1 1 0-120',
  'M659.66 613.62h50a60 60 0 0 1 0 120h-50a60 60 0 1 1 0-120',
  'M659.66 765.62h50a60 60 0 0 1 0 120h-50a60 60 0 1 1 0-120',
];
const SIZE = 512;

function glyph() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const context = canvas.getContext('2d')!;
  context.scale(SIZE / 840, SIZE / 840);
  context.translate(420 - 514, 420 - 494);
  context.fillStyle = '#fff';
  for (const path of GLYPH) context.fill(new Path2D(path));
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

let mark: CanvasTexture | undefined;

function stamp(back: Mesh) {
  back.geometry.computeBoundingBox();
  const box = back.geometry.boundingBox!;
  const size = box.getSize(new Vector3());
  const centre = box.getCenter(new Vector3());
  mark ??= glyph();
  const material = new MeshStandardMaterial({ map: mark, transparent: true, metalness: 0.9, roughness: 0.2 });
  const logo = new Mesh(new PlaneGeometry(size.x * 0.24, size.x * 0.24), material);
  logo.position.set(centre.x, centre.y + size.y * 0.04, box.min.z - 0.004);
  logo.rotation.y = Math.PI;
  return logo;
}

export function createFinish(body: Object3D) {
  const parts: Mesh[] = [];
  body.traverse((part) => {
    if (part instanceof Mesh && ['back', 'frame'].includes((part.material as MeshStandardMaterial).name)) parts.push(part);
  });
  const back: MeshStandardMaterial[] = [];
  const frame: MeshStandardMaterial[] = [];
  const logos: MeshStandardMaterial[] = [];
  for (const part of parts) {
    const material = (part.material as MeshStandardMaterial).clone();
    part.material = material;
    if (material.name === 'frame') {
      frame.push(material);
      continue;
    }
    Object.assign(material, { roughness: 0.42, metalness: 0.2 });
    back.push(material);
    const logo = stamp(part);
    logos.push(logo.material);
    part.add(logo);
  }
  return (wallpaper: string) => {
    const [backColour, frameColour, logoColour] = COLOURS[wallpaper]!;
    for (const material of back) material.color.set(backColour);
    for (const material of frame) material.color.set(frameColour);
    for (const material of logos) material.color.set(logoColour);
  };
}

import {
  CanvasTexture,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  SRGBColorSpace,
  Texture,
  Vector3,
} from 'three';
import { GLYPH, GLYPH_BOX } from '../../lib/glyph';

const COLOURS: Record<string, [back: string, frame: string, logo: string]> = {
  comet: ['#293540', '#84939d', '#b8c5cd'],
  lighthouse: ['#3b4548', '#9caaaf', '#d1dbdc'],
  'torii-in-mist': ['#313a45', '#858e99', '#bec8d3'],
  'amoled-outline-2': ['#252426', '#777477', '#aca7ac'],
  'goats-beard': ['#294447', '#839c9d', '#bfd2d2'],
};
const SIZE = 512;

function glyph() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const context = canvas.getContext('2d')!;
  context.scale(SIZE / GLYPH_BOX.size, SIZE / GLYPH_BOX.size);
  context.translate(-GLYPH_BOX.left, -GLYPH_BOX.top);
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
    material.metalness = 0.2;
    back.push(material);
    const logo = stamp(part);
    logos.push(logo.material);
    part.add(logo);
  }
  return (wallpaper: string, surroundings: Texture | undefined) => {
    for (const material of frame) material.envMap = surroundings ?? null;
    const [backColour, frameColour, logoColour] = COLOURS[wallpaper]!;
    for (const material of back) {
      material.color.set(backColour);
      material.envMap = surroundings ?? null;
      material.envMapIntensity = surroundings ? 0.8 : 1;
      material.roughness = surroundings ? 0.32 : 0.42;
    }
    for (const material of frame) material.color.set(frameColour);
    for (const material of logos) material.color.set(logoColour);
  };
}

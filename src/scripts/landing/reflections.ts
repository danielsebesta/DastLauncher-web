import {
  BackSide,
  CanvasTexture,
  CylinderGeometry,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  MirroredRepeatWrapping,
  PMREMGenerator,
  SRGBColorSpace,
  Texture,
  TextureLoader,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const EYE_LEVEL = 3.5;
const GLOW = 2.4;
const SOFTNESS = 0.03;

export interface Reflection {
  surroundings: Texture;
  haze: Texture;
}

const HAZE_WIDTH = 5;
const HAZE_HEIGHT = 9;

function hazeOf(picture: CanvasImageSource) {
  const canvas = document.createElement('canvas');
  canvas.width = HAZE_WIDTH;
  canvas.height = HAZE_HEIGHT;
  const context = canvas.getContext('2d')!;
  context.imageSmoothingQuality = 'high';
  context.drawImage(picture, 0, 0, HAZE_WIDTH, HAZE_HEIGHT);
  const haze = new CanvasTexture(canvas);
  haze.flipY = false;
  haze.generateMipmaps = false;
  haze.minFilter = LinearFilter;
  return haze;
}

const surround = (picture: Texture) => {
  const wall = new MeshBasicMaterial({ map: picture, side: BackSide });
  wall.color.setScalar(GLOW);
  const panorama = new Mesh(new CylinderGeometry(9, 9, 11, 48, 1, true), wall);
  panorama.position.y = EYE_LEVEL;
  return panorama;
};

export function createReflections(generator: PMREMGenerator, urlOf: (wallpaper: string) => string, wake: () => void) {
  const known = new Map<string, Reflection | undefined>();
  const loader = new TextureLoader();

  const load = (wallpaper: string) => {
    known.set(wallpaper, undefined);
    loader.load(urlOf(wallpaper), (picture) => {
      picture.colorSpace = SRGBColorSpace;
      picture.wrapS = picture.wrapT = MirroredRepeatWrapping;
      picture.repeat.set(2, 1);
      const room = new RoomEnvironment();
      room.add(surround(picture));
      known.set(wallpaper, {
        surroundings: generator.fromScene(room, SOFTNESS).texture,
        haze: hazeOf(picture.image as HTMLImageElement),
      });
      picture.dispose();
      wake();
    });
  };

  return (wallpaper: string) => {
    if (!known.has(wallpaper)) load(wallpaper);
    return known.get(wallpaper);
  };
}

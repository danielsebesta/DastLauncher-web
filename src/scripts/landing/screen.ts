import { LinearFilter, ShaderMaterial, Texture, TextureLoader, VideoTexture } from 'three';

const VERTEX = `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const FRAGMENT = `uniform sampler2D a,b;uniform float t;varying vec2 v;void main(){gl_FragColor=mix(texture2D(a,v),texture2D(b,v),t);}`;

const loader = new TextureLoader();
const cache = new Map<string, Texture>();
const videos = new Map<Texture, HTMLVideoElement>();

function mediaTexture(url: string) {
  const known = cache.get(url);
  if (known) return known;
  let texture: Texture;
  if (url.endsWith('.mp4')) {
    const video = document.createElement('video');
    Object.assign(video, { src: url, muted: true, playsInline: true, preload: 'auto' });
    texture = new VideoTexture(video);
    texture.minFilter = LinearFilter;
    videos.set(texture, video);
  } else {
    texture = loader.load(url);
  }
  texture.anisotropy = 8;
  texture.flipY = false;
  cache.set(url, texture);
  return texture;
}

export function createScreen(url: string) {
  const first = loader.load(url.replace('.mp4', '.webp'));
  first.flipY = false;
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { a: { value: first }, b: { value: first }, t: { value: 1 } },
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const { a, b, t } = material.uniforms as { a: { value: Texture }; b: { value: Texture }; t: { value: number } };
  const play = () => {
    const video = videos.get(b.value);
    if (!video) return;
    video.currentTime = 0;
    void video.play().catch(() => {});
  };
  return {
    material,
    show(next: string) {
      const texture = mediaTexture(next);
      if (texture === b.value) return;
      videos.get(b.value)?.pause();
      a.value = b.value;
      b.value = texture;
      t.value = 0;
      play();
    },
    play,
    pause: () => videos.get(b.value)?.pause(),
    step(seconds: number) {
      const video = videos.get(b.value);
      if (video ? video.readyState < 2 : !b.value.image) return;
      t.value = Math.min(1, t.value + seconds * 4);
    },
  };
}

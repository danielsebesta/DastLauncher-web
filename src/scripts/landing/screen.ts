import { LinearFilter, ShaderMaterial, Texture, TextureLoader, VideoTexture } from 'three';

const VERTEX = `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const FRAGMENT = `uniform sampler2D a,b;uniform float t;varying vec2 v;void main(){gl_FragColor=mix(texture2D(a,v),texture2D(b,v),t);}`;

const loader = new TextureLoader();
const cache = new Map<string, Texture>();
const videos = new Map<Texture, HTMLVideoElement>();
const COUNTS_FRAMES = 'requestVideoFrameCallback' in HTMLVideoElement.prototype;

function videoTexture(url: string, wake: () => void) {
  const video = document.createElement('video');
  Object.assign(video, { src: url, muted: true, playsInline: true, preload: 'auto' });
  for (const event of ['loadeddata', 'playing', 'ended']) video.addEventListener(event, wake);
  const texture = new VideoTexture(video);
  texture.minFilter = LinearFilter;
  videos.set(texture, video);
  return texture;
}

function mediaTexture(url: string, wake: () => void) {
  const known = cache.get(url);
  if (known) return known;
  const texture = url.endsWith('.mp4') ? videoTexture(url, wake) : loader.load(url, wake);
  texture.anisotropy = 8;
  texture.flipY = false;
  cache.set(url, texture);
  return texture;
}

export function createScreen(url: string, wake: () => void) {
  const first = loader.load(url.replace('.mp4', '.webp'), wake);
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
  const isLoaded = () => {
    const video = videos.get(b.value);
    return video ? video.readyState >= 2 : Boolean(b.value.image);
  };
  const play = () => {
    const video = videos.get(b.value);
    if (!video) return;
    video.currentTime = 0;
    void video.play().catch(() => {});
  };
  return {
    material,
    show(next: string) {
      const texture = mediaTexture(next, wake);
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
      if (isLoaded()) t.value = Math.min(1, t.value + seconds * 4);
    },
    isReady: () => Boolean(first.image),
    isPlaying() {
      const video = videos.get(b.value);
      return Boolean(video && !video.paused && !video.ended);
    },
    picture() {
      const video = videos.get(b.value);
      const moment = video && !COUNTS_FRAMES ? video.currentTime : b.value.version;
      return `${b.value.id}:${moment}:${t.value}`;
    },
  };
}

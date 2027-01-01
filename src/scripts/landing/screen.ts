import { LinearFilter, ShaderMaterial, Texture, TextureLoader, VideoTexture } from 'three';

const VERTEX = `varying vec2 v;varying vec3 n;void main(){v=uv;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const FRAGMENT = `uniform sampler2D a,b,haze;uniform float t,glow;varying vec2 v;varying vec3 n;
void main(){
  gl_FragColor=mix(texture2D(a,v),texture2D(b,v),t);
  vec2 side=abs(v-.5)*2.;
  float edge=.12+.88*smoothstep(.25,1.05,max(side.x,side.y*.9));
  float turned=1.+1.6*n.x*(v.x-.5)*2.;
  vec3 light=texture2D(haze,.2+.6*v+vec2(n.x,-n.y)*.35).rgb*edge*turned*glow;
  gl_FragColor.rgb=1.-(1.-gl_FragColor.rgb)*(1.-light);
}`;

const GLOW = 0.3;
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

export function createScreen(poster: string, wake: () => void) {
  const first = loader.load(poster, wake);
  first.flipY = false;
  const material = new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { a: { value: first }, b: { value: first }, haze: { value: null }, t: { value: 1 }, glow: { value: 0 } },
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const { a, b, haze, t, glow } = material.uniforms as Record<'a' | 'b', { value: Texture }> &
    Record<'haze', { value: Texture | null }> &
    Record<'t' | 'glow', { value: number }>;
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
    reflect(around: Texture | undefined) {
      haze.value = around ?? null;
      glow.value = around ? GLOW : 0;
    },
    play,
    pause: () => videos.get(b.value)?.pause(),
    step(seconds: number) {
      if (isLoaded()) t.value = Math.min(1, t.value + seconds * 4);
    },
    isReady: () => Boolean(first.image),
    isPlaying: () => videos.get(b.value)?.paused === false,
    picture() {
      const video = videos.get(b.value);
      const moment = video && !COUNTS_FRAMES ? video.currentTime : b.value.version;
      return `${b.value.id}:${moment}:${t.value}`;
    },
  };
}

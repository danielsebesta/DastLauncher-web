export interface Pose {
  x: number;
  y: number;
  scale: number;
  rx: number;
  ry: number;
  rz: number;
  spread: number;
}

const pose = (x: number, y: number, scale: number, rx: number, ry: number, rz = 0, spread = 0): Pose => ({
  x,
  y,
  scale,
  rx,
  ry,
  rz,
  spread,
});

export const WIDE: Record<string, Pose> = {
  hero: pose(0.22, 0.02, 0.9, 0.04, -0.42, 0.07),
  rail: pose(-0.21, 0.02, 1.12, -0.04, 0.46, -0.02),
  popup: pose(0.22, 0.04, 1.22, -0.2, -0.28, 0.04),
  search: pose(-0.22, 0.02, 0.98, -0.12, 0.34, -0.09),
  day: pose(0.21, 0.2, 1.4, 0.14, -0.18, 0),
  private: pose(-0.21, 0.02, 1.02, 0.06, Math.PI + 0.42, -0.06),
  looks: pose(0, 0.25, 0.6, 0.02, Math.PI * 2, 0, 1),
  get: pose(0.22, 0.02, 0.9, 0.03, Math.PI * 2 - 0.3, 0.04),
};

export const TALL: Record<string, Pose> = {
  hero: pose(0, -0.23, 0.56, 0.05, -0.34, 0.06),
  rail: pose(0, -0.2, 0.7, -0.04, 0.3, -0.02),
  popup: pose(0, -0.19, 0.74, -0.16, -0.2, 0.03),
  search: pose(0, -0.2, 0.68, -0.1, 0.24, -0.06),
  day: pose(0, -0.14, 0.82, 0.1, -0.14, 0),
  private: pose(0, -0.19, 0.68, 0.06, Math.PI + 0.36, -0.05),
  looks: pose(0, -0.16, 0.6, 0.02, Math.PI * 2, 0, 1),
  get: pose(0, -0.27, 0.5, 0.03, Math.PI * 2 - 0.24, 0.04),
};

const ease = (t: number) => t * t * (3 - 2 * t);

export function between(from: Pose, to: Pose, t: number): Pose {
  const k = ease(Math.min(1, Math.max(0, (t - 0.12) / 0.76)));
  const mix = (a: number, b: number) => a + (b - a) * k;
  return pose(
    mix(from.x, to.x),
    mix(from.y, to.y),
    mix(from.scale, to.scale),
    mix(from.rx, to.rx),
    mix(from.ry, to.ry),
    mix(from.rz, to.rz),
    mix(from.spread, to.spread),
  );
}

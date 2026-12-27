export interface Pose {
  scale: number;
  x: number;
  y: number;
  rx: number;
  ry: number;
  rz: number;
}

const pose = (scale: number, ry: number, rz = 0, rx = 0.02, y = 0, x = 0): Pose => ({ scale, x, y, rx, ry, rz });

export const POSES: Record<string, Pose> = {
  hero: pose(1, -0.36, 0.05),
  rail: pose(1, 0.34, -0.03),
  popup: pose(1, -0.3, 0.03),
  search: pose(1, 0.32, -0.05),
  day: pose(1.42, -0.18, 0, 0.1, -0.2),
  looks: pose(0.95, 0),
  get: pose(1, -0.28, 0.04),
};

export const ENTRANCES: Record<string, Partial<Pose>> = {
  hero: { y: -0.08, scale: -0.05 },
  rail: { y: -0.22 },
  popup: { scale: -0.1, rz: 0.08 },
  search: { ry: 0.55 },
  day: { y: -0.25 },
  get: { ry: -0.45, y: -0.08 },
};

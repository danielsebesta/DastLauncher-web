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
  hero: pose(1.1, -0.34, 0.05, 0.02, 0.07),
  popup: pose(1.85, -0.24, 0.03, 0.04, -0.38),
  search: pose(1.62, 0.24, -0.03, -0.04, 0.29),
  day: pose(1.7, -0.3, 0.06, 0.04, -0.3),
  looks: pose(0.95, 0),
  get: pose(1.1, 0.3, -0.04, 0.02, 0.07),
};

export const ENTRANCES: Record<string, Partial<Pose>> = {
  hero: { y: -0.08, scale: -0.05 },
  popup: { scale: -0.1, rz: 0.08 },
  search: { ry: 0.55 },
  day: { y: -0.25 },
  get: { ry: -0.45, y: -0.08 },
};

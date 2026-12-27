const POINTS = 120;

function blob(lobes: number, depth: number, turn = 0) {
  const points = Array.from({ length: POINTS }, (_, index) => {
    const angle = (index / POINTS) * Math.PI * 2;
    const radius = 50 * (1 - depth + depth * Math.cos(lobes * (angle + turn)));
    const at = (value: number) => `${(50 + radius * value).toFixed(2)}%`;
    return `${at(Math.cos(angle))} ${at(Math.sin(angle))}`;
  });
  return `polygon(${points.join(',')})`;
}

const SHAPES: Record<string, string> = {
  hero: blob(9, 0.06),
  rail: blob(4, 0.13, Math.PI / 4),
  popup: blob(12, 0.05),
  search: blob(2, 0.12, -Math.PI / 4),
  day: blob(8, 0.09),
  private: blob(12, 0.06),
  looks: blob(5, 0.07, Math.PI / 2),
  get: blob(7, 0.08),
};

export const shapeCss = () =>
  Object.entries(SHAPES)
    .map(([scene, shape]) => `[data-phone='${scene}'] .shape,.shape[data-shape='${scene}']{clip-path:${shape}}`)
    .join('');

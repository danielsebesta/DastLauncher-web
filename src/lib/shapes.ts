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

export const shapeCss = () => `.shape[data-shape='hero']{clip-path:${blob(9, 0.06)}}`;

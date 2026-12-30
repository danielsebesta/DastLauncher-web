const DEGREES_TO_EDGE = 22;
const SMALLEST_CHANGE = 0.03;
const RECENTER_SHARE = 0.02;

const limit = (value: number) => Math.min(1, Math.max(-1, value));

export function createLean(slot: HTMLElement, isVisible: () => boolean, wake: () => void) {
  const goal = { x: 0, y: 0 };
  const now = { x: 0, y: 0 };
  const level = { beta: NaN, gamma: NaN };
  const scene = slot.closest('section')!;

  const lean = (x: number, y: number) => {
    if (Math.abs(x - goal.x) + Math.abs(y - goal.y) < SMALLEST_CHANGE) return;
    Object.assign(goal, { x: limit(x), y: limit(y) });
    wake();
  };

  scene.addEventListener('pointermove', ({ pointerType, clientX, clientY }) => {
    if (pointerType === 'mouse') lean((clientX / innerWidth) * 2 - 1, (clientY / innerHeight) * 2 - 1);
  });
  scene.addEventListener('pointerleave', () => lean(0, 0));
  addEventListener('deviceorientation', ({ beta, gamma }) => {
    if (beta === null || gamma === null || !isVisible()) return;
    if (Number.isNaN(level.beta)) Object.assign(level, { beta, gamma });
    level.beta += (beta - level.beta) * RECENTER_SHARE;
    level.gamma += (gamma - level.gamma) * RECENTER_SHARE;
    lean((gamma - level.gamma) / DEGREES_TO_EDGE, (beta - level.beta) / DEGREES_TO_EDGE);
  });

  return (seconds: number) => {
    const follow = 1 - Math.exp(-seconds * 5);
    now.x += (goal.x - now.x) * follow;
    now.y += (goal.y - now.y) * follow;
    slot.style.setProperty('--lean-x', now.x.toFixed(3));
    slot.style.setProperty('--lean-y', now.y.toFixed(3));
    return now;
  };
}

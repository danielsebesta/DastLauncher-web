const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export function createControls(slot: HTMLElement) {
  const goal = { yaw: 0, pitch: 0, zoom: 1 };
  const now = { ...goal };
  const pointers = new Map<number, PointerEvent>();
  let spin = 0;
  let held = false;

  const turn = (yaw: number, pitch: number) => {
    goal.yaw += yaw;
    goal.pitch = clamp(goal.pitch + pitch, -0.6, 0.6);
  };
  const zoom = (factor: number) => (goal.zoom = clamp(goal.zoom * factor, 0.7, 2));
  const reset = () => {
    Object.assign(goal, { yaw: Math.round(goal.yaw / (Math.PI * 2)) * Math.PI * 2, pitch: 0, zoom: 1 });
    spin = 0;
  };
  const spread = () => {
    const [first, second] = [...pointers.values()];
    return Math.hypot(first!.clientX - second!.clientX, first!.clientY - second!.clientY);
  };
  const release = (event: PointerEvent) => pointers.delete(event.pointerId);

  slot.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    slot.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, event);
    held = true;
    spin = 0;
  });
  slot.addEventListener('pointermove', (event) => {
    const before = pointers.get(event.pointerId);
    if (!before) return;
    const gap = pointers.size > 1 ? spread() : 0;
    pointers.set(event.pointerId, event);
    if (pointers.size > 1) {
      zoom(spread() / gap);
      return;
    }
    spin = (event.clientX - before.clientX) * 0.01;
    turn(spin, event.pointerType === 'mouse' ? (event.clientY - before.clientY) * 0.006 : 0);
  });
  slot.addEventListener('pointerup', release);
  slot.addEventListener('pointercancel', release);
  slot.addEventListener('pointerleave', () => (held = pointers.size > 0));
  slot.addEventListener('dblclick', reset);
  slot.addEventListener(
    'wheel',
    (event) => {
      if (!held && !event.ctrlKey) return;
      event.preventDefault();
      zoom(Math.exp(-event.deltaY * 0.0015));
    },
    { passive: false },
  );
  slot.addEventListener('keydown', (event) => {
    const action = {
      ArrowLeft: () => turn(-0.3, 0),
      ArrowRight: () => turn(0.3, 0),
      '+': () => zoom(1.15),
      '-': () => zoom(1 / 1.15),
      '0': reset,
    }[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  });

  return (seconds: number) => {
    if (!pointers.size && Math.abs(spin) > 0.001) {
      turn(spin, 0);
      spin *= Math.exp(-seconds * 6);
    }
    const follow = 1 - Math.exp(-seconds * 14);
    now.yaw += (goal.yaw - now.yaw) * follow;
    now.pitch += (goal.pitch - now.pitch) * follow;
    now.zoom += (goal.zoom - now.zoom) * follow;
    return now;
  };
}

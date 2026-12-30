const FULL_TURN = Math.PI * 2;
const RETURN_DELAY = 1500;
const RETURN_DURATION = 700;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export function createControls(slot: HTMLElement, closest: () => number) {
  const goal = { yaw: 0, pitch: 0, zoom: 1 };
  const now = { ...goal, idle: 1 };
  const pointers = new Map<number, PointerEvent>();
  let spin = 0;
  let held = false;
  let returnAt = Infinity;
  let returning: { start: number; yaw: number; pitch: number } | undefined;

  const front = () => Math.round(now.yaw / FULL_TURN) * FULL_TURN;
  const deferReturn = () => {
    if (returning) {
      goal.yaw = now.yaw;
      goal.pitch = now.pitch;
      returning = undefined;
    }
    returnAt = performance.now() + RETURN_DELAY;
  };

  const turn = (yaw: number, pitch: number) => {
    goal.yaw += yaw;
    goal.pitch = clamp(goal.pitch + pitch, -0.6, 0.6);
  };
  const zoom = (factor: number) => (goal.zoom = clamp(goal.zoom * factor, 0.7, closest()));
  const reset = () => {
    Object.assign(goal, { yaw: front(), pitch: 0, zoom: 1 });
    spin = 0;
    returning = undefined;
    returnAt = Infinity;
  };
  const spread = () => {
    const [first, second] = [...pointers.values()];
    return Math.hypot(first!.clientX - second!.clientX, first!.clientY - second!.clientY);
  };
  const release = (event: PointerEvent) => {
    if (pointers.delete(event.pointerId) && !pointers.size) deferReturn();
  };

  slot.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    deferReturn();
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
  slot.addEventListener('lostpointercapture', release);
  slot.addEventListener('pointerleave', () => (held = pointers.size > 0));
  slot.addEventListener('dblclick', reset);
  slot.addEventListener(
    'wheel',
    (event) => {
      if (!held && !event.ctrlKey) return;
      event.preventDefault();
      deferReturn();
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
    deferReturn();
    action();
  });

  return (seconds: number, time: number) => {
    if (!pointers.size && time >= returnAt) {
      returning = { start: time, yaw: now.yaw, pitch: now.pitch };
      goal.yaw = front();
      goal.pitch = 0;
      spin = 0;
      returnAt = Infinity;
    }
    if (!pointers.size && Math.abs(spin) > 0.001) {
      turn(spin, 0);
      spin *= Math.exp(-seconds * 6);
    }
    const follow = 1 - Math.exp(-seconds * 14);
    if (returning) {
      const progress = clamp((time - returning.start) / RETURN_DURATION, 0, 1);
      const blend = progress * progress * (3 - 2 * progress);
      now.yaw = returning.yaw + (goal.yaw - returning.yaw) * blend;
      now.pitch = returning.pitch * (1 - blend);
      if (progress === 1) returning = undefined;
    } else {
      now.yaw += (goal.yaw - now.yaw) * follow;
      now.pitch += (goal.pitch - now.pitch) * follow;
    }
    goal.zoom = Math.min(goal.zoom, closest());
    now.zoom += (goal.zoom - now.zoom) * follow;
    const idle = pointers.size ? 0.15 : 1;
    now.idle += (idle - now.idle) * follow;
    return now;
  };
}

export function createSpring(stiffness = 55, damping = 14) {
  let value = 0;
  let speed = 0;
  return (target: number, seconds: number) => {
    speed += ((target - value) * stiffness - speed * damping) * seconds;
    value += speed * seconds;
    return value;
  };
}

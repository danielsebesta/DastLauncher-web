const MODULES = [
  '#######.#.#.##.##..#..#######',
  '#.....#....##..##..#..#.....#',
  '#.###.#...######....#.#.###.#',
  '#.###.#.#..#.#.##.###.#.###.#',
  '#.###.#..##...##...#..#.###.#',
  '#.....#....##.#.##.##.#.....#',
  '#######.#.#.#.#.#.#.#.#######',
  '..........###.####.#.........',
  '..#.###.#.##.#.#..#..#...#..#',
  '.###...##.#####.....###..#..#',
  '.#######..#.#...###.....#####',
  '.##....###....##.#.#.####..#.',
  '##.####....###....#.#.##.#...',
  '##..##..#..#.#####..####...##',
  '..##..#....####..##.####..###',
  '#....#.#####.##....##..#...#.',
  '.#.##.##.##..##.#.#.###..#.#.',
  '....##.#.#..#######.#.#....##',
  '#...#.#..##....#.##.##.#.####',
  '.#.#.#..######.###..#.##...#.',
  '#.....#..#.#.#.##..######....',
  '........###..#.######...#..##',
  '#######..##.#####.###.#.#.###',
  '#.....#.##..##.#.##.#...#..#.',
  '#.###.#.#.#..####.#.######.##',
  '#.###.#..###........##..#.#..',
  '#.###.#.#.#...##.#.#...##...#',
  '#.....#...###...#..###.#...#.',
  '#######....####..#..#...#..##',
];

const EYE = 7;
const LOGO = 5;

export const QR_SIZE = MODULES.length;
export const QR_EYES = [
  [0, 0],
  [QR_SIZE - EYE, 0],
  [0, QR_SIZE - EYE],
] as const;
export const QR_LOGO = { start: (QR_SIZE - LOGO) / 2, size: LOGO };

const isInside = (value: number, start: number, size: number) => value >= start && value < start + size;
const isCovered = (x: number, y: number) =>
  QR_EYES.some(([left, top]) => isInside(x, left, EYE) && isInside(y, top, EYE)) ||
  (isInside(x, QR_LOGO.start, LOGO) && isInside(y, QR_LOGO.start, LOGO));
const isDark = (x: number, y: number) => MODULES[y]?.[x] === '#' && !isCovered(x, y);

function blockAt(x: number, y: number) {
  const [up, right, down, left] = [isDark(x, y - 1), isDark(x + 1, y), isDark(x, y + 1), isDark(x - 1, y)];
  const radius = (first: boolean, second: boolean) => (first || second ? 0 : 0.5);
  const [a, b, c, d] = [radius(up, left), radius(up, right), radius(down, right), radius(down, left)];
  return (
    `M${x + a} ${y}H${x + 1 - b}a${b} ${b} 0 0 1 ${b} ${b}V${y + 1 - c}a${c} ${c} 0 0 1-${c} ${c}` +
    `H${x + d}a${d} ${d} 0 0 1-${d}-${d}V${y + a}a${a} ${a} 0 0 1 ${a}-${a}z`
  );
}

export const qrPath = () =>
  MODULES.flatMap((row, y) => Array.from(row, (_, x) => (isDark(x, y) ? blockAt(x, y) : ''))).join('');

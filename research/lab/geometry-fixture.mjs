// Synthetic 2D landmark fixture, measured in physical image pixels.
// No real person, game asset, or generated measurement is used.
const coords = {
  10: [200, 60], 152: [200, 360], 234: [100, 200], 454: [300, 200],
  33: [125, 150], 133: [173, 150], 362: [227, 150], 263: [275, 150],
  159: [150, 143], 145: [150, 157], 386: [250, 143], 374: [250, 157],
  168: [200, 155], 2: [210, 230], 49: [175, 230], 279: [235, 230],
  61: [158, 265], 291: [242, 265], 13: [200, 264], 14: [200, 276],
  17: [200, 320], 172: [128, 307], 397: [272, 307],
  147: [116, 255], 376: [284, 255], 70: [150, 128], 300: [250, 128],
  468: [150, 150], 473: [250, 150],
};

export function fixture({ width, height }, scale = 1, offset = [0, 0]) {
  const normalize = ([x, y]) => ({
    x: (x * scale + offset[0]) / width,
    y: (y * scale + offset[1]) / height,
    z: 0,
  });
  const points = Array.from({ length: 478 }, () => normalize([200, 200]));
  for (const [key, xy] of Object.entries(coords)) points[Number(key)] = normalize(xy);
  return points;
}

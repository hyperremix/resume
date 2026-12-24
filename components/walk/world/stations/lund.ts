import { createBicycle, parkedBicycle } from '../bicycle';
import { clamp, Model } from '../kit';
import { paint } from '../palette';
import { BICYCLE, SPACING } from '../rides';
import { bush, roundTree } from '../scenery';
import { StationModel } from '../station';

const STONE = '#c9b48d';
const DARK = '#a8926c';

const archWindow = (m: Model, x: number, y: number, z: number, w: number, h: number) => {
  m.box(DARK, [w + 0.06, h, 0.04], [x, y, z], { round: 0.01 });
  m.disc(DARK, w / 2 + 0.03, 0.04, [x, y + h, z]);
  m.pane(paint.glass, [w, h, 0.05], [x, y, z + 0.006]);
  m.add(
    // The rounded head of the window
    new Model().disc(paint.glass, w / 2, 0.05, [0, 0, 0]).take(),
    paint.glass,
    [x, y + h, z + 0.006],
    {},
    true,
  );
};

// The cathedral with its twin towers, the coffee Java is named after, and bicycles. One of them is his.
export const lund: StationModel = ({ model, glass }) => {
  const m = model();
  const [x, z] = [3.15, -3.7];

  // Nave, seen behind the front
  m.box(STONE, [1.5, 1.4, 3], [x, 0, z - 1.4], { round: 0.02 });
  m.sawn(
    STONE,
    [
      [-0.55, 0],
      [0.55, 0],
      [0.55, 1.42],
      [0, 2],
      [-0.55, 1.42],
    ],
    0.9,
    [x, 0, z],
  );
  for (const side of [-1, 1]) {
    m.box('#5d6a86', [0.86, 0.06, 1.05], [x + side * 0.31, 1.7, z], {
      rotate: [0, 0, -side * 0.81],
      round: 0.015,
    });
    const tx = x + side * 1.02;
    m.box(STONE, [0.95, 2.35, 0.95], [tx, 0, z], { round: 0.025 });
    for (const y of [0.72, 1.28, 1.84, 2.3]) {
      m.box(DARK, [1, 0.045, 1], [tx, y, z], { round: 0.012 });
    }
    m.turned('#5d6a86', [0.02, 0.74, 1.05], [tx, 2.36, z], {
      sides: 4,
      edge: 0.02,
      rotate: [0, Math.PI / 4, 0],
    });
    m.ball(paint.butter, 0.045, [tx, 3.44, z]);
    for (const [y, count] of [
      [0.86, 2],
      [1.42, 3],
      [1.95, 3],
    ]) {
      for (let i = 0; i < count; i++) {
        archWindow(m, tx + (i - (count - 1) / 2) * 0.27, y, z + 0.476, 0.12, 0.2);
      }
    }
  }
  // Portal
  m.box(DARK, [0.72, 0.66, 0.1], [x, 0, z + 0.46], { round: 0.02 });
  m.disc(DARK, 0.36, 0.1, [x, 0.66, z + 0.46]);
  m.box(paint.walnut, [0.5, 0.64, 0.1], [x, 0, z + 0.49], { round: 0.015 });
  m.disc(paint.walnut, 0.25, 0.1, [x, 0.64, z + 0.49]);
  m.box(paint.ink, [0.015, 0.86, 0.02], [x, 0, z + 0.545], { round: 0.004 });
  m.disc(DARK, 0.21, 0.06, [x, 1.36, z + 0.45]);
  m.ring(STONE, 0.12, 0.02, [x, 1.36, z + 0.49]);
  for (let i = 0; i < 3; i++) {
    m.box(paint.stone, [1.2 - i * 0.18, 0.05, 0.5 - i * 0.1], [x, i * 0.05 - 0.02, z + 0.72], {
      round: 0.012,
    });
  }

  roundTree(m, [0.75, -3.3], 1.15, paint.rose);
  roundTree(m, [5.5, -3.9], 1.35, paint.rose);
  roundTree(m, [6.6, -2.9], 1, paint.moss);
  roundTree(m, [-2.4, -3.4], 1.2, paint.rose);
  roundTree(m, [-3.7, -4.4], 1, paint.moss);
  bush(m, [1.6, -2.4], 0.8);
  bush(m, [-1.1, -2.6], 0.9);
  parkedBicycle(m, -2.9, -1.4, paint.blue);
  parkedBicycle(m, -1.75, -1.55, paint.butter);
  parkedBicycle(m, 5.5, -1.4, paint.rose);

  // A pavement table with one very large cup
  const [cx, cz] = [1.75, -1.35];
  m.turned(paint.beech, [0.36, 0.36, 0.05], [cx, 0.52, cz], { bare: 1, edge: 0.018 });
  m.turned(paint.oak, [0.035, 0.045, 0.52], [cx, 0, cz], { bare: 1 });
  m.turned(paint.oak, [0.17, 0.2, 0.04], [cx, 0, cz], { bare: 1, edge: 0.015 });
  m.turned(paint.white, [0.24, 0.24, 0.02], [cx, 0.57, cz], { edge: 0.008 });
  m.lathe(
    paint.blue,
    [
      [0, 0],
      [0.09, 0],
      [0.17, 0.1],
      [0.19, 0.24],
      [0.17, 0.24],
      [0.155, 0.2],
      [0, 0.2],
    ],
    [cx, 0.59, cz],
  );
  m.turned(paint.walnut, [0.16, 0.16, 0.01], [cx, 0.785, cz], { edge: 0.003 });
  m.ring(paint.blue, 0.06, 0.018, [cx + 0.21, 0.72, cz]);
  for (const [dx, high] of [
    [-0.05, 0.36],
    [0.06, 0.46],
  ]) {
    m.tube(
      paint.white,
      [0, 1, 2, 3, 4].map((i) => [cx + dx + Math.sin(i * 1.7) * 0.035, 0.87 + (i * high) / 4, cz]),
      0.016,
    );
  }

  const object = m.build(glass);
  const bicycle = createBicycle(paint.red);
  object.add(bicycle.object);

  return {
    object,
    move: (t, turn, phase) => {
      const along = clamp(t, BICYCLE[0], BICYCLE[1]);
      bicycle.object.position.x = along * SPACING;
      bicycle.object.rotation.y = t === along ? turn : 0;
      if (t === along) bicycle.pedal(phase);
    },
  };
};

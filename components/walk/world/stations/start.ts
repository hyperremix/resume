import { paint } from '../palette';
import { birch, bush, cloud, fence, pane, spruce } from '../scenery';
import { StationModel } from '../station';

// A red cottage with a pennant, where a Swedish walk ought to begin
export const start: StationModel = ({ model, glass }) => {
  const m = model();
  const [x, z] = [3.1, -2.6];

  m.box(paint.stone, [2.9, 0.12, 1.7], [x, 0, z], { round: 0.03 });
  m.box(paint.red, [2.7, 1.12, 1.5], [x, 0.1, z], { round: 0.02 });
  for (let i = 0; i < 17; i++) {
    m.box('#9c2f22', [0.035, 1.08, 0.03], [x - 1.28 + i * 0.16, 0.12, z + 0.752], { round: 0.008 });
  }
  for (const side of [-1, 1]) {
    m.box(paint.white, [0.13, 1.14, 0.13], [x + side * 1.33, 0.1, z + 0.72], { round: 0.015 });
    m.box(paint.ink, [2.95, 0.085, 1.24], [x, 1.5, z + side * 0.42], {
      rotate: [side * 0.72, 0, 0],
      round: 0.02,
    });
  }
  // Gable ends under the roof
  for (const side of [-1, 1]) {
    m.sawn(
      paint.red,
      [
        [-0.75, 0],
        [0.75, 0],
        [0, 0.68],
      ],
      0.08,
      [x + side * 1.31, 1.2, z],
      { rotate: [0, Math.PI / 2, 0] },
    );
  }
  m.box('#8f4a33', [0.26, 0.62, 0.26], [x + 0.72, 1.62, z - 0.12], { round: 0.02 });
  m.box(paint.ink, [0.32, 0.05, 0.32], [x + 0.72, 2.24, z - 0.12], { round: 0.02 });

  pane(m, [x - 0.86, 0.5, z + 0.77], [0.44, 0.48]);
  pane(m, [x + 0.86, 0.5, z + 0.77], [0.44, 0.48]);
  m.box(paint.white, [0.5, 0.98, 0.06], [x, 0.12, z + 0.77], { round: 0.015 });
  m.box(paint.butter, [0.38, 0.88, 0.07], [x, 0.12, z + 0.785], { round: 0.015 });
  m.pane(paint.glass, [0.2, 0.24, 0.03], [x, 0.64, z + 0.815]);
  m.ball(paint.ink, 0.022, [x + 0.13, 0.52, z + 0.83]);
  for (const side of [-1, 1]) {
    m.turned(paint.white, [0.035, 0.035, 0.98], [x + side * 0.4, 0.12, z + 1.12]);
    m.box(paint.ink, [0.62, 0.05, 0.56], [x + side * 0.24, 1.2, z + 1.02], {
      rotate: [0, 0, -side * 0.52],
      round: 0.015,
    });
  }
  m.box(paint.oak, [1, 0.08, 0.5], [x, 0.04, z + 1.02], { bare: 1 });
  m.box(paint.oak, [0.7, 0.05, 0.25], [x, 0, z + 1.36], { bare: 1 });

  m.turned(paint.white, [0.022, 0.035, 3.5], [x + 2.05, 0, z + 0.4]);
  m.ball(paint.butter, 0.05, [x + 2.05, 3.53, z + 0.4]);
  m.sawn(
    paint.blue,
    [
      [0, 0],
      [0, 0.15],
      [0.95, -0.2],
    ],
    0.025,
    [x + 2.08, 3.2, z + 0.4],
    { bevel: 0.005 },
  );
  m.sawn(
    paint.butter,
    [
      [0, 0],
      [0.95, -0.2],
      [0, -0.15],
    ],
    0.025,
    [x + 2.08, 3.2, z + 0.4],
    { bevel: 0.005 },
  );

  birch(m, [0.95, -3.4], 1.15);
  birch(m, [0.2, -4.4], 0.95);
  spruce(m, [5.9, -4.6], 1.5);
  spruce(m, [6.8, -3.9], 1.15);
  spruce(m, [-2.6, -4.2], 1.35);
  spruce(m, [-3.6, -3.4], 1);
  birch(m, [-1.4, -3.1], 0.9);
  fence(m, -4.6, 0.6, -1.35);
  // Where he waits until the visitor has picked a version
  spruce(m, [-13.4, -5.6], 1.6);
  spruce(m, [-12.4, -4.4], 1.15);
  birch(m, [-10.2, -4.2], 1.05);
  bush(m, [-9.3, -2.6], 0.9, paint.rose);
  bush(m, [1.6, -1.65], 0.9, paint.rose);
  bush(m, [4.45, -1.55], 1, paint.rose);
  // The mailbox by the road
  m.turned(paint.oak, [0.035, 0.035, 0.75], [1.05, 0, -1.1], { bare: 1 });
  m.box(paint.butter, [0.36, 0.24, 0.22], [1.05, 0.72, -1.1], { round: 0.08 });
  cloud(m, [6.5, 7, -27], 1.9);

  return { object: m.build(glass) };
};

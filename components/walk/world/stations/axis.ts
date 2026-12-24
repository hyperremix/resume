import { Group } from 'three';
import { icon } from '../icons';
import { Model } from '../kit';
import { paint } from '../palette';
import { SPACING } from '../rides';
import { pane, roundTree, spruce } from '../scenery';
import { StationModel } from '../station';

const camera = () =>
  new Model()
    .box(paint.white, [0.42, 0.21, 0.23], [-0.04, -0.105, 0], { round: 0.05 })
    .turned(paint.ink, [0.105, 0.105, 0.1], [0.15, 0, 0], {
      rotate: [0, 0, -Math.PI / 2],
      edge: 0.02,
    })
    .ball(paint.blue, 0.062, [0.245, 0, 0], { scale: [0.5, 1, 1] })
    .box(paint.white, [0.5, 0.03, 0.27], [0.02, 0.115, 0], { round: 0.012 })
    .ball(paint.red, 0.018, [-0.1, 0.02, 0.118])
    .build();

// Network cameras are what Axis makes, so every one of them keeps an eye on him
export const axis: StationModel = ({ model, glass }) => {
  const m = model();
  const [x, z] = [3.35, -3.1];

  m.box('#8b9ab4', [2.5, 2.35, 1.7], [x, 0, z], { round: 0.03 });
  m.box(paint.ink, [2.62, 0.1, 1.82], [x, 2.33, z], { round: 0.03 });
  m.box('#66759a', [1.6, 1.65, 1.5], [x + 2.02, 0, z - 0.1], { round: 0.03 });
  m.box(paint.ink, [1.7, 0.09, 1.6], [x + 2.02, 1.63, z - 0.1], { round: 0.03 });
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 3; column++) {
      pane(m, [x + 1.55 + column * 0.45, 0.16 + row * 0.5, z + 0.655], [0.3, 0.3]);
    }
  }
  m.box(paint.white, [0.74, 0.86, 0.05], [x - 0.72, 0, z + 0.86], { round: 0.015 });
  m.pane(paint.glass, [0.3, 0.78, 0.05], [x - 0.89, 0.02, z + 0.875]);
  m.pane(paint.glass, [0.3, 0.78, 0.05], [x - 0.55, 0.02, z + 0.875]);
  pane(m, [x + 0.05, 0.2, z + 0.86], [0.42, 0.5]);
  pane(m, [x + 0.72, 0.2, z + 0.86], [0.42, 0.5]);

  for (const dx of [-0.72, 0.05, 0.72]) pane(m, [x + dx, 1.32, z + 0.86], [0.42, 0.62]);

  // The logo on the roof
  const [lx, ly, lz] = [x - 0.32, 2.62, z + 0.62];
  for (const dx of [-0.6, 0.6]) m.box(paint.ink, [0.06, 0.3, 0.06], [lx + dx, 2.36, lz - 0.05]);
  m.box(paint.white, [1.84, 0.68, 0.08], [lx, ly, lz], { round: 0.03 });
  icon(m, 'axis', paint.ink, 1.6, [lx, ly + 0.34, lz + 0.04]);
  icon(m, 'axisYellow', '#ffcc33', 1.6, [lx, ly + 0.34, lz + 0.04]);
  icon(m, 'axisRed', '#e4002b', 1.6, [lx, ly + 0.34, lz + 0.04]);

  spruce(m, [0.4, -4], 1.35);
  spruce(m, [-0.5, -3.3], 1);
  spruce(m, [6.9, -2.7], 1.1);
  roundTree(m, [-3, -3.6], 1.2, '#b9a88a');
  roundTree(m, [-2, -2.7], 0.85, '#b9a88a');

  const object = m.build(glass);

  const mounts = (
    [
      [x + 1.02, 2.58, z + 0.8],
      [x + 2.5, 1.86, z + 0.6],
      [1.45, 1.62, -1.4],
      [-2.6, 1.9, -1.5],
    ] as [number, number, number][]
  ).map(([cx, cy, cz], i) => {
    const post = new Model();
    if (i > 1) post.turned(paint.slate, [0.035, 0.05, cy - 0.1], [cx, 0, cz]);
    else post.turned(paint.slate, [0.03, 0.03, 0.2], [cx, cy - 0.25, cz]);
    object.add(post.build());
    const head = new Group();
    head.add(camera());
    head.position.set(cx, cy, cz);
    object.add(head);
    return head;
  });

  return {
    object,
    move: (t) =>
      mounts.forEach((head) => {
        const [dx, dy, dz] = [
          t * SPACING - head.position.x,
          1.45 - head.position.y,
          -head.position.z,
        ];
        head.rotation.set(0, Math.atan2(-dz, dx), Math.atan2(dy, Math.hypot(dx, dz)), 'YXZ');
      }),
  };
};

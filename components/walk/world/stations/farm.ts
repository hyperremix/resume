import { Group } from 'three';
import { clamp, Model } from '../kit';
import { paint } from '../palette';
import { cloud, roundTree } from '../scenery';
import { StationModel } from '../station';

const wheel = (radius: number, width: number, hub: string) => {
  const m = new Model()
    .turned(paint.ink, [radius, radius, width], [0, 0, -width / 2], {
      rotate: [Math.PI / 2, 0, 0],
      edge: 0.05,
    })
    .turned(hub, [radius * 0.55, radius * 0.55, width + 0.04], [0, 0, -width / 2 - 0.02], {
      rotate: [Math.PI / 2, 0, 0],
      edge: 0.02,
    });
  for (let i = 0; i < 12; i++) {
    const turn = (i / 12) * Math.PI * 2;
    m.box(
      paint.ink,
      [0.05, 0.05, width + 0.02],
      [Math.cos(turn) * radius, Math.sin(turn) * radius - 0.025, 0],
      { round: 0.015 },
    );
  }
  for (let i = 0; i < 5; i++) {
    const turn = (i / 5) * Math.PI * 2;
    m.ball(paint.ink, radius * 0.07, [
      Math.cos(turn) * radius * 0.34,
      Math.sin(turn) * radius * 0.34,
      width / 2 + 0.02,
    ]);
  }
  return m.build();
};

// 2021: a marketplace for used machinery, started on an empty field. The tractor draws the first furrows.
export const farm: StationModel = ({ model, glass }) => {
  const m = model();

  // Barn and silo
  const [bx, bz] = [5.9, -5.2];
  m.sawn(
    paint.red,
    [
      [-1.1, 0],
      [1.1, 0],
      [1.1, 1.3],
      [0.7, 1.95],
      [0, 2.3],
      [-0.7, 1.95],
      [-1.1, 1.3],
    ],
    2,
    [bx, 0, bz],
  );
  for (const side of [-1, 1]) {
    m.box(paint.white, [0.82, 0.08, 2.2], [bx + side * 0.92, 1.6, bz], {
      rotate: [0, 0, -side * 1.02],
      round: 0.02,
    });
    m.box(paint.white, [0.84, 0.08, 2.2], [bx + side * 0.36, 2.1, bz], {
      rotate: [0, 0, -side * 0.46],
      round: 0.02,
    });
  }
  m.box(paint.white, [0.98, 1.12, 0.05], [bx, 0, bz + 1.01], { round: 0.015 });
  m.box('#8f2b1f', [0.86, 1.04, 0.05], [bx, 0, bz + 1.025], { round: 0.015 });
  m.peg(paint.white, 0.03, [bx - 0.38, 0.08, bz + 1.06], [bx + 0.38, 0.98, bz + 1.06]);
  m.peg(paint.white, 0.03, [bx + 0.38, 0.08, bz + 1.06], [bx - 0.38, 0.98, bz + 1.06]);
  m.disc(paint.white, 0.23, 0.05, [bx, 1.62, bz + 1.01]);
  m.disc(paint.ink, 0.17, 0.06, [bx, 1.62, bz + 1.015]);
  m.turned(paint.slate, [0.52, 0.52, 2.3], [7.7, 0, -5.4]);
  m.ball(paint.white, 0.53, [7.7, 2.3, -5.4], { scale: [1, 0.7, 1] });
  for (let i = 1; i < 5; i++)
    m.ring(paint.white, 0.525, 0.018, [7.7, i * 0.45, -5.4], { rotate: [Math.PI / 2, 0, 0] });

  // Ripe wheat behind the empty field
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 42; i++) {
      const wx = -4.2 + i * 0.215 + (row % 2) * 0.1;
      const wz = -3.75 - row * 0.3;
      m.box('#e3b04b', [0.03, 0.42, 0.03], [wx, 0, wz], { round: 0.01 });
      m.ball('#f0c25c', 0.055, [wx, 0.5, wz], { scale: [0.85, 2, 0.85] });
    }
  }
  m.box('#a77448', [9.2, 0.04, 2], [0.6, -0.1, -2.2], { round: 0.015 });
  roundTree(m, [-3.6, -5.6], 1.3);
  roundTree(m, [3.4, -5.9], 1.2);
  cloud(m, [0.5, 6.6, -27], 1.7);
  const object = m.build(glass);

  const furrows = Array.from({ length: 5 }, (_, i) => {
    const row = new Model()
      .peg('#7c5233', 0.08, [0.08, 0, 0], [6.9, 0, 0], { scale: [1, 0.8, 1] })
      .build();
    row.position.set(-3.8, -0.05, -1.42 - i * 0.38);
    object.add(row);
    return row;
  });

  const tractor = new Group();
  const body = new Model()
    .box(paint.blue, [1.15, 0.42, 0.52], [0.75, 0.62, 0], { round: 0.09 })
    .box('#2f63a0', [0.14, 0.34, 0.44], [1.34, 0.64, 0], { round: 0.03 })
    .box(paint.ink, [1.5, 0.16, 0.36], [0.6, 0.46, 0], { round: 0.03 })
    .box(paint.blue, [0.86, 0.3, 0.86], [-0.1, 0.62, 0], { round: 0.06 })
    .box(paint.white, [0.98, 0.09, 0.96], [-0.08, 1.72, 0], { round: 0.035 })
    .pane(paint.glass, [0.7, 0.72, 0.7], [-0.1, 0.96, 0])
    .turned(paint.ink, [0.035, 0.035, 0.6], [0.95, 1, 0.12])
    .turned(paint.ink, [0.05, 0.05, 0.2], [0.95, 1.2, 0.12])
    .ball(paint.butter, 0.055, [1.42, 0.86, 0.15])
    .ball(paint.butter, 0.055, [1.42, 0.86, -0.15]);
  for (const [px, pz] of [
    [-0.46, 0.38],
    [-0.46, -0.38],
    [0.26, 0.38],
    [0.26, -0.38],
  ]) {
    body.peg(paint.blue, 0.03, [px, 0.9, pz], [px, 1.74, pz]);
  }
  for (const side of [-1, 1]) {
    body.sawn(
      paint.blue,
      [
        [-0.62, 0],
        [-0.4, 0.42],
        [0.1, 0.5],
        [0.5, 0.2],
        [0.42, 0.14],
        [0.06, 0.4],
        [-0.34, 0.32],
        [-0.5, 0],
      ],
      0.24,
      [-0.12, 0.55, side * 0.56],
    );
  }
  tractor.add(body.build(glass));
  const wheels = (
    [
      [-0.12, 0.52, 0.56, 0.52],
      [-0.12, 0.52, -0.56, 0.52],
      [1.15, 0.3, 0.44, 0.3],
      [1.15, 0.3, -0.44, 0.3],
    ] as const
  ).map(([wx, wy, wz, radius]) => {
    const part = wheel(radius, radius > 0.4 ? 0.3 : 0.2, paint.butter);
    part.position.set(wx, wy, wz);
    tractor.add(part);
    return { part, radius };
  });
  // For sale: the price hangs from the mirror
  const tag = new Model()
    .sawn(
      paint.white,
      [
        [-0.17, 0],
        [0.17, 0],
        [0.17, 0.34],
        [0, 0.48],
        [-0.17, 0.34],
      ],
      0.04,
      [0, -0.5, 0],
      { bevel: 0.01 },
    )
    .ring(paint.red, 0.03, 0.01, [0, -0.1, 0.012])
    .box(paint.red, [0.2, 0.035, 0.02], [0, -0.28, 0.02], { round: 0.006 })
    .box(paint.red, [0.2, 0.035, 0.02], [0, -0.38, 0.02], { round: 0.006 })
    .peg(paint.ink, 0.007, [0, -0.08, 0], [0, 0.12, 0])
    .build();
  tag.position.set(0.44, 1.62, 0.5);
  tractor.add(tag);
  object.add(tractor);

  return {
    object,
    move: (t) => {
      const drive = clamp(t + 0.7, 0, 1.2) * 2.1;
      tractor.position.set(1.05 + drive, -0.06, -2.1);
      for (const { part, radius } of wheels) part.rotation.z = -drive / radius;
      tag.rotation.z = Math.sin(drive * 9) * 0.12;
      for (const row of furrows) row.scale.x = Math.max(0.001, (4.4 + drive) / 7);
    },
  };
};

import { Group } from 'three';
import { Model } from '../kit';
import { paint } from '../palette';
import { bush, doll, pane, roundTree } from '../scenery';
import { StationModel } from '../station';

const bean = (m: Model, x: number, y: number, z: number, size: number, turn: number) => {
  m.ball('#6b4128', size, [x, y, z], { scale: [1, 0.72, 0.66], rotate: [0, 0, turn] });
  m.box('#3d2415', [size * 1.6, size * 0.09, 0.02], [x, y - size * 0.045, z + size * 0.65], {
    rotate: [0, 0, turn],
    round: 0.01,
  });
};

// Since 2025: three teams outside the roastery, and a small robot that brings the coffee
export const tchibo: StationModel = ({ model, glass }) => {
  const m = model();
  const [x, z] = [4.4, -3.4];

  m.box('#24376b', [4, 1.95, 1.9], [x, 0, z], { round: 0.03 });
  m.box(paint.butter, [4.12, 0.1, 2.02], [x, 1.93, z], { round: 0.03 });
  m.box(paint.walnut, [1.9, 1.24, 0.06], [x - 0.85, 0.24, z + 0.96], { round: 0.02 });
  m.box('#f6dcae', [1.76, 1.1, 0.04], [x - 0.85, 0.31, z + 0.985], { round: 0.01 });
  m.box(paint.walnut, [0.72, 1.4, 0.06], [x + 0.72, 0, z + 0.96], { round: 0.02 });
  m.pane(paint.glass, [0.56, 1.18, 0.05], [x + 0.72, 0.12, z + 0.98]);
  pane(m, [x + 1.52, 0.5, z + 0.96], [0.5, 0.7]);
  for (let i = 0; i < 17; i++) {
    m.box(
      i % 2 ? paint.white : paint.butter,
      [0.235, 0.04, 0.62],
      [x - 1.88 + i * 0.235, 1.6, z + 1.2],
      { rotate: [0.4, 0, 0], round: 0.015 },
    );
  }

  // The cup on the roof
  m.turned(paint.white, [0.95, 0.8, 0.09], [x - 0.4, 2.03, z], { edge: 0.03 });
  m.lathe(
    paint.white,
    [
      [0, 0],
      [0.36, 0],
      [0.58, 0.28],
      [0.68, 0.82],
      [0.62, 0.82],
      [0.56, 0.7],
      [0, 0.7],
    ],
    [x - 0.4, 2.1, z],
  );
  m.turned(paint.walnut, [0.57, 0.57, 0.02], [x - 0.4, 2.8, z]);
  m.ring(paint.white, 0.23, 0.065, [x + 0.42, 2.52, z]);
  bean(m, x - 0.42, 2.46, z + 0.53, 0.19, 0.5);

  // Hamburg behind it all: the concert hall, the church everybody calls Michel, a harbour crane
  const skyline = model();
  const [ex, ez] = [8, -11];
  skyline.box('#a65a43', [3.2, 2.2, 1.6], [ex, 0, ez], { round: 0.03 });
  const wave: [number, number][] = [
    [-1.6, 0],
    [1.6, 0],
  ];
  for (let i = 0; i <= 24; i++) {
    const u = 1 - i / 24;
    wave.push([
      -1.6 + u * 3.2,
      1.7 + Math.abs(Math.cos(u * Math.PI * 2.4 + 0.5)) * 0.6 + (1 - u) * 0.55,
    ]);
  }
  skyline.sawn('#a9cadb', wave, 1.5, [ex, 2.24, ez]);
  const [mx, mz] = [-1.2, -11.5];
  skyline.box('#a65a43', [1.7, 2, 1.4], [mx, 0, mz], { round: 0.03 });
  skyline.box('#a65a43', [1, 3.2, 1], [mx, 0, mz], { round: 0.03 });
  skyline.turned('#5f8a86', [0.42, 0.52, 0.5], [mx, 3.2, mz]);
  for (let i = 0; i < 6; i++) {
    const turn = (i / 6) * Math.PI * 2;
    skyline.turned(
      '#5f8a86',
      [0.05, 0.05, 0.7],
      [mx + Math.cos(turn) * 0.34, 3.68, mz + Math.sin(turn) * 0.34],
    );
  }
  skyline.turned('#5f8a86', [0.12, 0.46, 0.55], [mx, 4.34, mz]);
  skyline.turned('#5f8a86', [0.01, 0.09, 1.1], [mx, 4.86, mz]);
  const [hx, hz] = [3, -12];
  for (const dx of [-0.5, 0.5])
    skyline.peg(paint.red, 0.09, [hx + dx, 0, hz], [hx + dx * 0.5, 3.4, hz]);
  skyline.box(paint.red, [4.2, 0.18, 0.3], [hx + 0.7, 3.4, hz], { round: 0.03 });
  skyline.peg(paint.red, 0.06, [hx, 3.5, hz], [hx, 4.4, hz]);
  skyline.peg(paint.ink, 0.02, [hx, 4.4, hz], [hx + 2.7, 3.55, hz]);
  skyline.peg(paint.ink, 0.02, [hx + 2.2, 3.4, hz], [hx + 2.2, 2, hz]);
  skyline.box(paint.blue, [0.9, 0.42, 0.4], [hx + 2.2, 1.6, hz], { round: 0.02 });
  const hamburg = skyline.build();
  hamburg.scale.setScalar(0.74);
  hamburg.position.set(0.9, 0, -3);

  // The teams: Customer Account, Customer Growth, Product Presentation
  const dark = '#241a16';
  doll(m, [1.5, -1.65], {
    shirt: paint.red,
    skin: paint.skin,
    hair: '#6b3f22',
    style: 'long',
    turn: -0.85,
    wave: true,
  });
  doll(m, [2.05, -2.05], { shirt: paint.red, skin: '#8a5a3c', hair: dark, turn: -0.6 });
  doll(m, [2.9, -1.5], {
    shirt: paint.butter,
    skin: '#b97f57',
    hair: '#7a2f3f',
    style: 'scarf',
    turn: -0.7,
  });
  doll(m, [3.45, -1.9], {
    shirt: paint.butter,
    skin: paint.skin,
    hair: '#c4612d',
    turn: -0.6,
    wave: true,
  });
  doll(m, [4.75, -1.5], {
    shirt: paint.blue,
    skin: '#6f4630',
    hair: dark,
    style: 'bun',
    turn: -0.75,
    wave: true,
  });
  doll(m, [5.3, -1.9], { shirt: paint.blue, skin: paint.skin, hair: '#d9d4cc', turn: -0.6 });
  m.turned(paint.walnut, [0.36, 0.36, 0.05], [6.2, 0.62, -1.6], { edge: 0.018 });
  m.turned(paint.ink, [0.035, 0.05, 0.62], [6.2, 0, -1.6]);
  m.turned(paint.white, [0.07, 0.055, 0.1], [6.1, 0.67, -1.55]);
  m.turned(paint.white, [0.07, 0.055, 0.1], [6.32, 0.67, -1.65]);
  roundTree(m, [7.3, -3.2], 1.25);
  roundTree(m, [0.7, -3.7], 1.25);
  roundTree(m, [9, -2.4], 1);
  roundTree(m, [10.6, -3.6], 1.3);
  bush(m, [-1.5, -2.7], 0.9);
  bush(m, [8.2, -1.9], 0.9);
  const object = m.build(glass);
  object.add(hamburg);

  // Beans turning in the window
  const drum = new Group();
  const roast = new Model()
    .ring(paint.butter, 0.42, 0.055, [0, 0, 0])
    .disc('#8a4a2c', 0.4, 0.04, [0, 0, -0.03])
    .ball(paint.butter, 0.06, [0, 0, 0.03]);
  for (let i = 0; i < 12; i++) {
    const turn = i * 2.399;
    const out = 0.1 + (i % 4) * 0.08;
    bean(roast, Math.cos(turn) * out, Math.sin(turn) * out, 0.02, 0.075, turn);
  }
  drum.add(roast.build());
  drum.position.set(x - 0.85, 0.86, z + 1.02);
  object.add(drum);

  const steam = [-0.24, 0.02, 0.28].map((dx, i) => {
    const wisp = new Model()
      .tube(
        paint.white,
        Array.from({ length: 7 }, (_, k) => [
          Math.sin(k * 1.3) * 0.08,
          k * 0.13 * (1 + (i % 2) * 0.3),
          0,
        ]),
        0.035,
      )
      .build();
    wisp.position.set(x - 0.4 + dx, 2.95, z);
    object.add(wisp);
    return wisp;
  });

  const robot = new Group();
  robot.add(
    new Model()
      .box(paint.white, [0.44, 0.42, 0.36], [0, 0.3, 0], { round: 0.09 })
      .box(paint.white, [0.52, 0.36, 0.4], [0, 0.8, 0], { round: 0.11 })
      .box(paint.ink, [0.4, 0.22, 0.03], [0, 0.87, 0.195], { round: 0.012 })
      .ball('#8fe3ff', 0.035, [-0.09, 0.98, 0.21])
      .ball('#8fe3ff', 0.035, [0.09, 0.98, 0.21])
      .turned(paint.slate, [0.05, 0.05, 0.12], [0, 0.7, 0])
      .peg(paint.slate, 0.014, [0, 1.15, 0], [0, 1.32, 0])
      .ball(paint.red, 0.045, [0, 1.35, 0])
      .turned(paint.ink, [0.11, 0.11, 0.36], [0, 0.16, -0.18], { rotate: [Math.PI / 2, 0, 0] })
      .peg(paint.slate, 0.035, [-0.24, 0.6, 0.05], [-0.2, 0.62, 0.36])
      .peg(paint.slate, 0.035, [0.24, 0.6, 0.05], [0.2, 0.62, 0.36])
      .box(paint.oak, [0.56, 0.035, 0.28], [0, 0.63, 0.44], { bare: 1, round: 0.012 })
      .turned(paint.white, [0.06, 0.045, 0.1], [-0.14, 0.665, 0.44])
      .turned(paint.white, [0.06, 0.045, 0.1], [0.12, 0.665, 0.44])
      .build(),
  );
  object.add(robot);

  return {
    object,
    move: (t) => {
      drum.rotation.z = -t * 12;
      robot.position.set(3.95 + Math.sin(t * 7) * 0.35, 0, -1.15);
      robot.rotation.y = -0.5 + Math.sin(t * 9) * 0.25;
      steam.forEach((wisp, i) => wisp.scale.set(1, 0.8 + Math.sin(t * 16 + i * 2) * 0.22, 1));
    },
  };
};

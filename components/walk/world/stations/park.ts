import { Group, Mesh, MeshStandardMaterial, Shape } from 'three';
import { clamp, Model } from '../kit';
import { paint } from '../palette';
import { HANDLE, PRAM, SPACING } from '../rides';
import { bush, pane, roundTree } from '../scenery';
import { StationModel } from '../station';

const pram = () => {
  const m = new Model();
  // Basket and hood
  m.lathe(
    paint.navy,
    [
      [0, 0],
      [0.2, 0.02],
      [0.31, 0.14],
      [0.35, 0.3],
      [0.33, 0.3],
      [0.27, 0.16],
      [0, 0.1],
    ],
    [0.78, 0.44, 0],
    { scale: [1.25, 1, 0.8] },
  );
  m.ring(paint.white, 0.34, 0.022, [0.78, 0.745, 0], {
    rotate: [Math.PI / 2, 0, 0],
    scale: [1.25, 0.8, 1],
  });
  const hood = new Shape();
  hood.absarc(0, 0, 0.42, Math.PI * 0.02, Math.PI * 0.62, false);
  hood.lineTo(0, 0);
  m.sawn(paint.blue, hood, 0.52, [0.8, 0.73, 0], { bevel: 0.05 });
  // Who all this is for: the family hair is already there
  m.ball(paint.skin, 0.125, [0.62, 0.82, 0]);
  m.ball(paint.hair, 0.07, [0.6, 0.94, 0], { scale: [1.2, 0.7, 1] });
  for (const side of [-1, 1]) m.ball(paint.ink, 0.013, [0.52, 0.845, side * 0.045]);
  m.ball(paint.white, 0.2, [0.86, 0.74, 0], { scale: [1.2, 0.4, 1] });
  // Frame
  for (const side of [-0.2, 0.2]) {
    m.peg(paint.beech, 0.018, [0.46, 0.22, side], [1.02, 0.56, side], { bare: 1 });
    m.peg(paint.beech, 0.018, [1.1, 0.22, side], [0.54, 0.56, side], { bare: 1 });
    m.peg(paint.beech, 0.02, [0.5, 0.6, side], [HANDLE[0], HANDLE[1] - 0.01, side], { bare: 1 });
  }
  m.peg(paint.walnut, 0.022, [...HANDLE, -0.24], [...HANDLE, 0.24]);
  return m.build();
};

const pramWheel = () => {
  const m = new Model().ring(paint.ink, 0.185, 0.022, [0, 0, 0]).ball(paint.red, 0.04, [0, 0, 0]);
  for (let i = 0; i < 4; i++) {
    const turn = (i / 4) * Math.PI;
    m.peg(
      paint.white,
      0.009,
      [Math.cos(turn) * -0.18, Math.sin(turn) * -0.18, 0],
      [Math.cos(turn) * 0.18, Math.sin(turn) * 0.18, 0],
    );
  }
  return m.build();
};

// 2024: parental leave, on call, nights included. The sky is a mobile over a cot.
export const park: StationModel = ({ model, glass }) => {
  const m = model();

  // Home, one light on
  const [x, z] = [5, -3.9];
  m.box('#d9b48c', [2.3, 1.5, 1.5], [x, 0, z], { round: 0.03 });
  for (const side of [-1, 1]) {
    m.box(paint.navy, [1.58, 0.1, 1.76], [x + side * 0.66, 1.86, z], {
      rotate: [0, 0, -side * 0.62],
      round: 0.025,
    });
  }
  m.sawn(
    '#d9b48c',
    [
      [-1.15, 0],
      [1.15, 0],
      [0, 0.82],
    ],
    1.46,
    [x, 1.48, z],
  );
  pane(m, [x - 0.62, 0.5, z + 0.76], [0.4, 0.44]);
  pane(m, [x, 1.55, z + 0.74], [0.32, 0.36]);
  m.box(paint.white, [0.46, 0.98, 0.05], [x + 0.55, 0, z + 0.76], { round: 0.015 });
  m.box(paint.red, [0.36, 0.9, 0.06], [x + 0.55, 0, z + 0.77], { round: 0.015 });

  // The line with the week's washing, and one very small green polo
  const [from, to, lz] = [1.35, 4.05, -2];
  for (const px of [from, to]) {
    m.turned(paint.oak, [0.04, 0.055, 1.5], [px, 0, lz], { bare: 1 });
    m.peg(paint.oak, 0.03, [px, 1.42, lz - 0.2], [px, 1.42, lz + 0.2], { bare: 1 });
  }
  const sag = (u: number) => 1.42 - Math.sin(u * Math.PI) * 0.14;
  m.tube(
    paint.white,
    Array.from({ length: 9 }, (_, i) => [from + ((to - from) * i) / 8, sag(i / 8), lz]),
    0.01,
  );
  const garment = (u: number, color: string, outline: [number, number][]) => {
    const [gx, gy] = [from + (to - from) * u, sag(u)];
    m.sawn(color, outline, 0.05, [gx, gy, lz], { bevel: 0.014 });
    for (const side of [-1, 1])
      m.box(paint.beech, [0.03, 0.09, 0.06], [gx + side * 0.1, gy - 0.04, lz], {
        round: 0.01,
        bare: 1,
      });
  };
  const shirt: [number, number][] = [
    [-0.13, -0.44],
    [0.13, -0.44],
    [0.13, -0.2],
    [0.23, -0.26],
    [0.28, -0.14],
    [0.12, 0],
    [-0.12, 0],
    [-0.28, -0.14],
    [-0.23, -0.26],
    [-0.13, -0.2],
  ];
  garment(0.16, paint.butter, [
    [-0.12, -0.3],
    [0, -0.38],
    [0.12, -0.3],
    [0.14, 0],
    [-0.14, 0],
  ]);
  garment(0.38, paint.polo, shirt);
  garment(0.6, paint.rose, [
    [-0.13, -0.5],
    [-0.02, -0.5],
    [0, -0.3],
    [0.02, -0.5],
    [0.13, -0.5],
    [0.14, 0],
    [-0.14, 0],
  ]);
  garment(0.82, paint.white, [
    [-0.17, -0.42],
    [0.17, -0.42],
    [0.17, 0],
    [-0.17, 0],
  ]);

  // A bench and a lamp
  const [bx, bz] = [-2, -1.5];
  for (const [y, dz] of [
    [0.36, 0],
    [0.36, 0.17],
    [0.6, -0.1],
    [0.76, -0.13],
  ]) {
    m.box(paint.oak, [1.4, dz < 0 ? 0.11 : 0.045, dz < 0 ? 0.04 : 0.14], [bx, y, bz + dz], {
      bare: 1,
      round: 0.015,
    });
  }
  for (const side of [-0.55, 0.55]) {
    m.box(paint.ink, [0.06, 0.4, 0.4], [bx + side, 0, bz + 0.05], { round: 0.02 });
    m.box(paint.ink, [0.06, 0.9, 0.05], [bx + side, 0, bz - 0.14], { round: 0.02 });
  }
  roundTree(m, [0.2, -3.4], 1.25);
  roundTree(m, [-3.4, -3.6], 1.3);
  roundTree(m, [7.1, -3], 1.1);
  bush(m, [3.5, -3], 0.9);
  const object = m.build(glass);

  // Moon and stars hang from one bar, low enough to stay clear of the text above them
  const shine = new MeshStandardMaterial({
    color: '#ffdf8f',
    emissive: '#ffb93f',
    emissiveIntensity: 0.55,
    roughness: 0.5,
  });
  const mobile = new Group();
  mobile.position.set(3.3, 0, -4.6);
  const BAR = 5.05;
  const frame = new Model()
    .peg(paint.beech, 0.05, [-4, BAR, 0], [2.7, BAR, 0], { bare: 1 })
    .ball(paint.red, 0.09, [-4, BAR, 0])
    .ball(paint.red, 0.09, [2.7, BAR, 0])
    .peg(paint.white, 0.01, [1, BAR, 0], [1, 14, 0]);
  const hang = (x: number, y: number) => frame.peg(paint.white, 0.008, [x, y, 0], [x, BAR, 0]);
  const crescent = new Shape();
  crescent.absarc(0, 0, 0.62, Math.PI * 0.32, Math.PI * 1.68, false);
  crescent.absarc(0.3, 0, 0.5, Math.PI * 1.62, Math.PI * 0.38, true);
  const moon = new Mesh(
    new Model().sawn(paint.white, crescent, 0.2, [0, 0, 0], { bevel: 0.05 }).take(),
    shine,
  );
  moon.position.set(-0.3, 3.7, 0);
  mobile.add(moon);
  hang(-0.45, 4.3);
  const star: [number, number][] = Array.from({ length: 10 }, (_, i) => {
    const turn = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const reach = i % 2 ? 0.12 : 0.27;
    return [Math.cos(turn) * reach, Math.sin(turn) * reach];
  });
  const stars = (
    [
      [-2.3, 3.35],
      [1.3, 4.15],
      [2.4, 3.2],
      [-3.7, 4.2],
    ] as const
  ).map(([sx, sy]) => {
    const mesh = new Mesh(
      new Model().sawn(paint.white, star, 0.12, [0, 0, 0], { bevel: 0.03 }).take(),
      shine,
    );
    mesh.position.set(sx, sy, 0);
    mobile.add(mesh);
    hang(sx, sy + 0.25);
    return mesh;
  });
  mobile.add(frame.build());
  object.add(mobile);

  const pushed = new Group();
  pushed.add(pram());
  const wheels = [0.46, 1.1].flatMap((wx) =>
    [-0.25, 0.25].map((wz) => {
      const part = pramWheel();
      part.position.set(wx, 0.21, wz);
      pushed.add(part);
      return part;
    }),
  );
  object.add(pushed);

  return {
    object,
    move: (t, turn) => {
      const along = clamp(t, PRAM[0], PRAM[1]);
      pushed.position.x = along * SPACING;
      pushed.rotation.y = t === along ? turn : 0;
      for (const wheel of wheels) wheel.rotation.z = -(along * SPACING) / 0.2;
      moon.rotation.y = Math.sin(t * 5) * 0.5;
      stars.forEach((mesh, i) => (mesh.rotation.y = t * 6 + i));
    },
  };
};

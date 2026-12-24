import { Color, Mesh, MeshStandardMaterial, PlaneGeometry } from 'three';
import { Model, ramp } from '../kit';
import { paint } from '../palette';
import { doll, spruce } from '../scenery';
import { StationModel } from '../station';

const radiator = (m: Model, x: number, y: number, z: number) => {
  for (let i = 0; i < 6; i++)
    m.box(paint.white, [0.055, 0.26, 0.07], [x + i * 0.065, y, z], { round: 0.022 });
  m.box(paint.white, [0.36, 0.03, 0.05], [x + 0.16, y + 0.03, z - 0.015], { round: 0.01 });
};

// 2022: a doll's house in the snow. Its rooms warm up one after the other as he walks past.
export const heating: StationModel = ({ model, glass }) => {
  const m = model();
  const [x, z] = [3.6, -2.6];
  const [room, storey, deep] = [1.12, 0.84, 1.1];

  m.box(paint.stone, [3.75, 0.12, 1.45], [x, -0.04, z], { round: 0.03 });
  for (let i = 0; i <= 3; i++) {
    m.box('#a9583f', [0.09, 3 * storey + 0.08, deep], [x - 1.68 + i * room, 0.06, z], {
      round: 0.015,
    });
    m.box(paint.beech, [3.45, 0.08, deep], [x, 0.04 + i * storey, z], { bare: 0.8, round: 0.015 });
  }
  m.box('#a9583f', [3.45, 3 * storey, 0.08], [x, 0.06, z - deep / 2], { round: 0.015 });
  const top = 3 * storey + 0.1;
  for (const side of [-1, 1]) {
    m.box('#5d6a86', [2.14, 0.1, 1.34], [x + side * 0.93, top + 0.36, z], {
      rotate: [0, 0, -side * 0.42],
      round: 0.03,
    });
    m.box(paint.snow, [2.06, 0.13, 1.36], [x + side * 0.9, top + 0.44, z], {
      rotate: [0, 0, -side * 0.42],
      round: 0.06,
    });
  }
  m.sawn(
    '#a9583f',
    [
      [-1.72, 0],
      [1.72, 0],
      [0, 0.78],
    ],
    1,
    [x, top - 0.02, z],
  );
  m.disc(paint.white, 0.2, 0.06, [x, top + 0.3, z + 0.5]);
  m.pane(paint.glass, [0.22, 0.2, 0.05], [x, top + 0.2, z + 0.51]);
  m.box('#a9583f', [0.3, 0.6, 0.3], [x + 0.95, top + 0.35, z - 0.2], { round: 0.02 });
  m.box(paint.snow, [0.36, 0.09, 0.36], [x + 0.95, top + 0.93, z - 0.2], { round: 0.04 });

  // Somebody lives in every room
  const floor = (row: number) => 0.12 + row * storey;
  const left = (column: number) => x - 1.68 + column * room;
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 3; column++) {
      radiator(m, left(column) + 0.16, floor(row) + 0.03, z - 0.42);
      m.disc(paint.white, 0.05, 0.03, [left(column) + 0.95, floor(row) + 0.54, z - 0.5]);
      m.ball(paint.red, 0.013, [left(column) + 0.95, floor(row) + 0.54, z - 0.48]);
    }
  }
  const small = { size: 0.46 };
  doll(m, [left(0) + 0.8, z - 0.05], {
    ...small,
    shirt: paint.butter,
    skin: paint.skin,
    hair: '#d8d3cb',
    style: 'bun',
  });
  const above = (row: number, build: (part: Model) => void) => {
    const part = new Model();
    build(part);
    const group = part.build(glass);
    group.position.y = floor(row);
    return group;
  };
  const furniture = [
    above(0, (p) => {
      p.box(paint.blue, [0.6, 0.18, 0.32], [left(1) + 0.68, 0, z + 0.1], { round: 0.05 });
      p.box(paint.blue, [0.6, 0.36, 0.12], [left(1) + 0.68, 0, z - 0.06], { round: 0.05 });
      p.box(paint.oak, [0.5, 0.3, 0.3], [left(2) + 0.72, 0, z + 0.05], { bare: 1 });
      p.turned(paint.white, [0.05, 0.04, 0.08], [left(2) + 0.62, 0.3, z + 0.1]);
      p.ball(paint.pine, 0.11, [left(2) + 0.84, 0.42, z + 0.05]);
    }),
    above(1, (p) => {
      p.box(paint.white, [0.7, 0.14, 0.42], [left(0) + 0.66, 0, z + 0.06], { round: 0.04 });
      p.box(paint.rose, [0.5, 0.1, 0.44], [left(0) + 0.76, 0.1, z + 0.06], { round: 0.045 });
      p.box(paint.white, [0.16, 0.07, 0.3], [left(0) + 0.42, 0.13, z + 0.06], { round: 0.03 });
      doll(p, [left(1) + 0.72, z], {
        ...small,
        shirt: paint.navy,
        skin: '#8a5a3c',
        hair: '#1f1612',
      });
      p.turned(paint.butter, [0.05, 0.14, 0.14], [left(2) + 0.76, 0.5, z + 0.06]);
      p.peg(paint.ink, 0.008, [left(2) + 0.76, 0.62, z + 0.06], [left(2) + 0.76, 0.74, z + 0.06]);
      p.turned(paint.oak, [0.24, 0.24, 0.03], [left(2) + 0.76, 0.24, z + 0.06], { bare: 1 });
      p.turned(paint.oak, [0.03, 0.05, 0.24], [left(2) + 0.76, 0, z + 0.06], { bare: 1 });
    }),
    above(2, (p) => {
      p.box(paint.walnut, [0.42, 0.56, 0.16], [left(0) + 0.8, 0, z - 0.3], { round: 0.015 });
      for (let i = 0; i < 6; i++) {
        p.box(
          [paint.red, paint.butter, paint.blue][i % 3],
          [0.045, 0.14, 0.1],
          [left(0) + 0.66 + i * 0.055, 0.3, z - 0.22],
          { round: 0.008 },
        );
      }
      p.ball('#c77d3e', 0.1, [left(1) + 0.66, 0.08, z + 0.14], { scale: [1.5, 0.85, 1] });
      p.ball('#c77d3e', 0.065, [left(1) + 0.82, 0.15, z + 0.16]);
      doll(p, [left(2) + 0.74, z], {
        ...small,
        shirt: paint.red,
        skin: paint.skin,
        hair: '#7c4a2a',
        style: 'long',
      });
    }),
  ];

  // The gateway on the roof that listens to all those sensors
  m.turned(paint.ink, [0.02, 0.03, 0.5], [x - 0.3, top + 0.66, z]);
  m.ball(paint.red, 0.05, [x - 0.3, top + 1.2, z]);

  for (let i = 0; i < 46; i++) {
    m.ball(paint.white, 0.032 + (i % 3) * 0.011, [
      -4.5 + ((i * 37) % 46) * 0.25,
      0.7 + ((i * 17) % 23) * 0.21,
      -1.2 - ((i * 11) % 9) * 0.5,
    ]);
  }
  spruce(m, [0.7, -3.6], 1.35, true);
  spruce(m, [-0.7, -4.4], 1.6, true);
  spruce(m, [-2.6, -3.5], 1.2, true);
  spruce(m, [6.5, -3.4], 1.5, true);
  // A snowman, waiting for the walker
  m.ball(paint.snow, 0.34, [1.35, 0.26, -1.4]);
  m.ball(paint.snow, 0.24, [1.35, 0.72, -1.4]);
  m.ball(paint.snow, 0.17, [1.35, 1.06, -1.4]);
  m.turned(paint.butter, [0.004, 0.03, 0.16], [1.35, 1.06, -1.24], { rotate: [Math.PI / 2, 0, 0] });
  for (const side of [-1, 1]) m.ball(paint.ink, 0.017, [1.35 + side * 0.06, 1.12, -1.245]);
  m.turned(paint.ink, [0.13, 0.14, 0.2], [1.35, 1.19, -1.42]);
  m.turned(paint.ink, [0.21, 0.21, 0.025], [1.35, 1.18, -1.42]);
  for (const y of [0.62, 0.76]) m.ball(paint.ink, 0.02, [1.35, y, -1.17]);
  for (const [dx, dz] of [
    [-3.8, -2.2],
    [4.9, -1.5],
    [5.8, -2],
  ])
    m.ball(paint.snow, 0.5, [dx, -0.2, dz], { scale: [2, 0.7, 1] });

  const object = m.build(glass);
  object.add(...furniture);

  const rings = [0.16, 0.27, 0.38].map((radius) => {
    const ring = new Model().ring(paint.red, radius, 0.016, [0, 0, 0]).build();
    ring.position.set(x - 0.3, top + 1.2, z);
    object.add(ring);
    return ring;
  });

  const cold = new Color('#7f92b8');
  const warm = new Color('#ffc27a');
  const walls = Array.from({ length: 9 }, (_, i) => {
    const [row, column] = [Math.floor(i / 3), i % 3];
    const wall = new Mesh(
      new PlaneGeometry(room - 0.09, storey - 0.08),
      new MeshStandardMaterial({ roughness: 0.8, emissive: '#ff9d3c', emissiveIntensity: 0 }),
    );
    wall.position.set(
      left(column) + room / 2,
      floor(row) + (storey - 0.08) / 2,
      z - deep / 2 + 0.045,
    );
    wall.receiveShadow = true;
    object.add(wall);
    return { material: wall.material, when: -0.5 + column * 0.11 + row * 0.05 };
  });

  return {
    object,
    move: (t) => {
      for (const { material, when } of walls) {
        const heat = ramp(t, when, when + 0.1);
        material.color.copy(cold).lerp(warm, heat);
        material.emissiveIntensity = heat * 0.42;
      }
      rings.forEach((ring, i) =>
        ring.scale.setScalar(Math.max(0.0001, ramp(Math.sin(t * 14 - i * 0.9), -0.4, 0.9))),
      );
    },
  };
};

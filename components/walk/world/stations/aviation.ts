import { Group } from 'three';
import { Model } from '../kit';
import { paint } from '../palette';
import { doll } from '../scenery';
import { StationModel } from '../station';

const fan = () => {
  const m = new Model();
  for (let i = 0; i < 16; i++) {
    // Each blade is pitched around its own length first, then set into the hub
    const blade = new Model()
      .sawn(
        paint.white,
        [
          [-0.035, 0.05],
          [0.035, 0.05],
          [0.07, 0.42],
          [0.045, 0.45],
          [-0.045, 0.45],
          [-0.07, 0.42],
        ],
        0.02,
        [0, 0, 0],
        { bevel: 0.006, rotate: [0, 0.55, 0] },
      )
      .take();
    m.add(blade, i % 4 ? '#93a1bb' : paint.white, [0, 0, 0], {
      rotate: [0, 0, (i / 16) * Math.PI * 2],
    });
  }
  m.turned(paint.ink, [0.02, 0.13, 0.2], [0, 0, 0], { rotate: [Math.PI / 2, 0, 0] });
  m.tube(
    paint.white,
    [
      [0.075, 0, 0.09],
      [0.02, 0.055, 0.13],
      [-0.03, 0.02, 0.16],
      [0, -0.01, 0.18],
    ],
    0.012,
  );
  return m;
};

// 2018: maintenance, repair and overhaul. The jet engine turns with every step he takes.
export const hangar: StationModel = ({ model, glass }) => {
  const m = model();
  const [x, z] = [4.2, -5.4];

  // The hall, a vault of bent boards
  const vault: [number, number][] = [];
  const inner: [number, number][] = [];
  for (let i = 0; i <= 24; i++) {
    const turn = (i / 24) * Math.PI;
    vault.push([Math.cos(turn) * 3.5, Math.sin(turn) * 3.15]);
    inner.push([Math.cos(turn) * 3.32, Math.sin(turn) * 2.97]);
  }
  for (let i = 0; i < 5; i++) {
    m.sawn(i % 2 ? '#a9b6cb' : '#8f9fb9', [...vault, ...[...inner].reverse()], 0.62, [
      x,
      0,
      z + 0.9 - i * 0.6,
    ]);
  }
  m.sawn('#56648a', vault, 0.1, [x, 0, z - 1.8]);
  for (let i = 0; i < 3; i++) {
    m.box(paint.butter, [0.9, 0.1, 0.16], [x - 1.5 + i * 1.5, 2.3, z + 0.2], { round: 0.03 });
    m.pane('#fff1c4', [0.8, 0.03, 0.12], [x - 1.5 + i * 1.5, 2.28, z + 0.2]);
  }
  m.box(paint.stone, [7.2, 0.05, 3.6], [x, -0.1, z + 0.4], { round: 0.015 });

  // The aircraft, nose towards him
  const [ax, ay, az] = [4, 0.98, -3.9];
  m.lathe(
    paint.white,
    [
      [0, -2.35],
      [0.12, -2.2],
      [0.34, -1.5],
      [0.42, -0.8],
      [0.42, 1],
      [0.36, 1.45],
      [0.22, 1.74],
      [0, 1.84],
    ],
    [ax, ay, az],
    { rotate: [0, 0, Math.PI / 2] },
  );
  m.box(paint.blue, [3, 0.09, 0.02], [ax + 0.1, ay - 0.02, az + 0.415], { round: 0.008 });
  for (let i = 0; i < 11; i++)
    m.pane(paint.glass, [0.09, 0.12, 0.03], [ax - 0.95 + i * 0.2, ay + 0.11, az + 0.395]);
  m.pane(paint.glass, [0.2, 0.13, 0.3], [ax - 1.52, ay + 0.12, az], { rotate: [0, 0, 0.45] });
  m.sawn(
    paint.blue,
    [
      [0, 0],
      [0.62, 0],
      [0.92, 1.05],
      [0.55, 1.05],
    ],
    0.09,
    [ax + 1.44, ay + 0.2, az],
  );
  for (const side of [-1, 1]) {
    m.sawn(
      paint.white,
      [
        [-0.42, 0],
        [0.42, 0],
        [0.86, 1.75],
        [0.5, 1.75],
      ],
      0.08,
      [ax - 0.05, ay - 0.16, az + side * 0.25],
      {
        rotate: [side * (Math.PI / 2 - 0.1), 0, 0],
      },
    );
    m.sawn(
      paint.white,
      [
        [0, 0],
        [0.5, 0],
        [0.72, 0.72],
        [0.44, 0.72],
      ],
      0.06,
      [ax + 1.6, ay + 0.12, az + side * 0.1],
      {
        rotate: [side * (Math.PI / 2 - 0.1), 0, 0],
      },
    );
    m.turned(paint.blue, [0.17, 0.2, 0.62], [ax + 0.42, ay - 0.34, az + side * 0.98], {
      rotate: [0, 0, Math.PI / 2],
    });
  }
  for (const [wx, wz] of [
    [-1.1, 0],
    [0.35, 0.3],
    [0.35, -0.3],
  ]) {
    m.turned(paint.slate, [0.03, 0.03, 0.5], [ax + wx, 0.12, az + wz]);
    m.turned(paint.ink, [0.13, 0.13, 0.1], [ax + wx, 0.12, az + wz + 0.05], {
      rotate: [Math.PI / 2, 0, 0],
    });
  }

  // An engine on its stand, opened up for whoever walks past
  const [ex, ey, ez] = [1.75, 0.98, -1.55];
  m.ring(paint.white, 0.53, 0.095, [ex, ey, ez + 0.16]);
  m.add(
    new Model().turned(paint.blue, [0.56, 0.6, 0.62], [0, 0, 0]).take(),
    paint.blue,
    [ex, ey, ez - 0.5],
    { rotate: [Math.PI / 2, 0, 0] },
  );
  m.disc(paint.ink, 0.5, 0.03, [ex, ey, ez + 0.11]);
  for (const side of [-1, 1]) {
    m.peg(paint.oak, 0.045, [ex + side * 0.66, 0, ez + 0.1], [ex + side * 0.45, 0.62, ez], {
      bare: 1,
    });
  }
  m.box(paint.oak, [1.56, 0.08, 0.5], [ex, 0, ez], { bare: 1 });

  doll(m, [3.05, -1.55], {
    shirt: paint.butter,
    legs: paint.butter,
    skin: paint.skin,
    hair: '#8c3b22',
    style: 'bun',
    turn: -0.9,
    wave: true,
  });
  doll(m, [5.7, -2.2], {
    shirt: paint.butter,
    legs: paint.butter,
    skin: '#7d4f34',
    hair: '#1d1512',
    turn: -0.5,
  });
  // Steps and cones
  for (let i = 0; i < 4; i++) {
    m.box(paint.red, [0.24, 0.24 * (i + 1), 0.5], [6.5 - i * 0.24, 0, -2.75], { round: 0.02 });
  }
  for (const cx of [4.35, 6.4, -1.4]) {
    m.box(paint.red, [0.26, 0.03, 0.26], [cx, 0, -1.25], { round: 0.01 });
    m.turned(paint.red, [0.03, 0.1, 0.34], [cx, 0.02, -1.25]);
    m.turned(paint.white, [0.052, 0.072, 0.09], [cx, 0.16, -1.25], { edge: 0.005 });
  }
  // Windsock
  m.turned(paint.white, [0.03, 0.045, 2.3], [-1.6, 0, -2.6]);
  m.turned(paint.red, [0.07, 0.17, 0.8], [-1.56, 2.18, -2.6], { rotate: [0, 0, -1.72] });
  m.turned(paint.white, [0.125, 0.14, 0.2], [-1.24, 2.14, -2.6], {
    rotate: [0, 0, -1.72],
    edge: 0.005,
  });

  const object = m.build(glass);
  const wheel = new Group();
  wheel.add(fan().build());
  wheel.position.set(ex, ey, ez + 0.18);
  object.add(wheel);
  return { object, move: (t) => void (wheel.rotation.z = -t * 26) };
};

import { createBird } from '../bird';
import { icon } from '../icons';
import { Model, ramp } from '../kit';
import { paint } from '../palette';
import { bush, doll, roundTree, townhouse } from '../scenery';
import { StationModel } from '../station';

// The birds of the logo, each on its own round: the middle of it, how far it goes, and where it starts
const flock = [
  { color: '#7443cf', size: 0.95, at: [0.25, 3.3, -0.9], round: [1.1, 0.14, 0.4], off: 5.2 },
  { color: '#a681f0', size: 0.78, at: [3.2, 3.28, -1.4], round: [1.1, 0.16, 0.4], off: 4.3 },
];

// One employer, six clients: a signpost with an arm for every project that lies ahead
export const netlight: StationModel = ({ model, glass }) => {
  const m = model();
  const [x, z] = [2.4, -1.45];

  m.turned(paint.white, [0.055, 0.075, 3.05], [x, 0, z]);
  m.ball(paint.butter, 0.1, [x, 3.1, z]);
  m.turned(paint.stone, [0.24, 0.28, 0.1], [x, -0.03, z]);

  const arms: [string, number, (at: [number, number, number]) => void][] = [
    [paint.red, 1.5, (at) => icon(m, 'glasses', paint.white, 0.34, at)],
    [paint.blue, 1.3, (at) => icon(m, 'plane', paint.white, 0.3, at)],
    [
      paint.rose,
      1.42,
      ([ax, ay, az]) => {
        m.box(paint.white, [0.22, 0.22, 0.05], [ax, ay - 0.11, az + 0.02], { round: 0.02 });
        for (const [dx, dy] of [
          [-0.06, 0.06],
          [0, 0],
          [0.06, -0.06],
        ]) {
          m.disc(paint.rose, 0.02, 0.02, [ax + dx, ay + dy, az + 0.045]);
        }
      },
    ],
    [
      paint.butter,
      1.22,
      ([ax, ay, az]) => {
        m.disc(paint.ink, 0.1, 0.04, [ax - 0.08, ay - 0.02, az + 0.02]);
        m.disc(paint.butter, 0.04, 0.05, [ax - 0.08, ay - 0.02, az + 0.022]);
        m.disc(paint.ink, 0.06, 0.04, [ax + 0.13, ay - 0.06, az + 0.02]);
        m.box(paint.ink, [0.2, 0.07, 0.04], [ax + 0.06, ay - 0.01, az + 0.015], { round: 0.01 });
        m.box(paint.ink, [0.1, 0.13, 0.04], [ax - 0.05, ay + 0.02, az + 0.012], { round: 0.01 });
      },
    ],
    [
      paint.slate,
      1.46,
      ([ax, ay, az]) => {
        for (let i = 0; i < 5; i++) {
          m.box(paint.white, [0.036, 0.2, 0.04], [ax - 0.1 + i * 0.05, ay - 0.1, az + 0.02], {
            round: 0.014,
          });
        }
      },
    ],
    [paint.navy, 1.3, (at) => icon(m, 'van', paint.white, 0.32, at)],
  ];
  arms.forEach(([color, length, draw], i) => {
    const y = 2.72 - i * 0.36;
    m.sawn(
      color,
      [
        [-0.2, -0.145],
        [length - 0.16, -0.145],
        [length, 0],
        [length - 0.16, 0.145],
        [-0.2, 0.145],
      ],
      0.07,
      [x, y, z + 0.08],
      { bevel: 0.015 },
    );
    draw([x + length - 0.42, y, z + 0.11]);
  });

  townhouse(m, [5.2, -4.4], {
    color: paint.rose,
    roof: paint.walnut,
    width: 1.6,
    height: 2.3,
    depth: 1.5,
    floors: 3,
    columns: 3,
  });
  townhouse(m, [6.75, -4.4], {
    color: paint.white,
    roof: paint.navy,
    width: 1.4,
    height: 2,
    depth: 1.5,
    floors: 3,
    columns: 2,
    gable: 'steps',
  });
  townhouse(m, [-0.9, -4.6], {
    color: '#8fa7c9',
    roof: paint.navy,
    width: 1.5,
    height: 2.1,
    depth: 1.5,
    floors: 3,
    columns: 3,
  });
  townhouse(m, [-2.4, -4.6], {
    color: paint.butter,
    roof: paint.red,
    width: 1.4,
    height: 2.5,
    depth: 1.5,
    floors: 4,
    columns: 2,
    gable: 'steps',
  });
  doll(m, [4.9, -1.9], {
    shirt: paint.navy,
    skin: '#a86f4c',
    hair: '#2a1d18',
    style: 'bun',
    turn: -0.7,
    wave: true,
  });
  doll(m, [5.6, -2.1], { shirt: paint.rose, skin: paint.skin, hair: '#7c4a2a', turn: -0.4 });
  roundTree(m, [1, -3.5], 1);
  bush(m, [3.5, -2.9], 0.9);

  const object = m.build(glass);
  const birds = flock.map(({ color, ...way }) => {
    const bird = createBird(color);
    bird.object.scale.setScalar(way.size);
    object.add(bird.object);
    return { ...bird, ...way };
  });

  return {
    object,
    live: (clock) => {
      for (const { object: bird, flap, at, round, off } of birds) {
        const turn = clock * 0.55 + off;
        bird.position.set(
          at[0] + Math.cos(turn) * round[0],
          at[1] + Math.sin(turn * 2) * round[1],
          at[2] - Math.sin(turn) * round[2],
        );
        // Nose along the round, and always banking towards the reader, the way the logo shows it
        const [dx, dz] = [-Math.sin(turn) * round[0], -Math.cos(turn) * round[2]];
        const heading = Math.atan2(-dz, dx);
        bird.rotation.set(
          Math.cos(heading) * 0.75,
          heading,
          Math.cos(turn * 2) * 0.2 + 0.12,
          'YXZ',
        );
        flap(clock * 1.7 + off * 0.7);
      }
    },
  };
};

// Letters of an optician's chart are one letter, turned
const tumbling = (m: Model, x: number, y: number, z: number, size: number, turn: number) => {
  const unit = size / 5;
  const [cos, sin] = [Math.cos((turn * Math.PI) / 2), Math.sin((turn * Math.PI) / 2)].map(
    Math.round,
  );
  const bar = (dx: number, dy: number, w: number, h: number) => {
    const [px, py] = [dx * cos - dy * sin, dx * sin + dy * cos];
    const [bw, bh] = turn % 2 ? [h, w] : [w, h];
    m.box(paint.ink, [bw * unit, bh * unit, 0.02], [x + px * unit, y + (py - bh / 2) * unit, z], {
      round: 0.002,
    });
  };
  bar(-2, 0, 1, 5);
  bar(0.5, 2, 4, 1);
  bar(0.5, 0, 4, 1);
  bar(0.5, -2, 4, 1);
};

const spectacles = (color: string, size: number, lens: boolean) => {
  const m = new Model();
  for (const side of [-1, 1]) {
    m.ring(color, 0.5 * size, 0.075 * size, [side * 0.64 * size, 0, 0]);
    if (lens) {
      m.add(
        new Model().disc(paint.glass, 0.47 * size, 0.03, [0, 0, 0]).take(),
        paint.glass,
        [side * 0.64 * size, 0, 0],
        {},
        true,
      );
    }
    m.peg(
      color,
      0.06 * size,
      [side * 1.18 * size, 0.1 * size, 0],
      [side * 1.26 * size, 0.1 * size, -0.75 * size],
    );
  }
  m.tube(
    color,
    [
      [-0.18 * size, 0.1 * size, 0],
      [0, 0.19 * size, 0.03 * size],
      [0.18 * size, 0.1 * size, 0],
    ],
    0.06 * size,
  );
  return m;
};

// 2016: contact lenses in every shop. The spectacles on the roof flip up when he arrives.
export const optician: StationModel = ({ model, glass }) => {
  const m = model();
  const [x, z] = [3.9, -2.8];

  m.box('#e9d9c0', [3, 1.75, 1.7], [x, 0, z], { round: 0.03 });
  m.box(paint.red, [3.12, 0.34, 1.82], [x, 1.42, z], { round: 0.03 });
  m.box(paint.white, [3.2, 0.09, 1.9], [x, 1.75, z], { round: 0.03 });
  m.box(paint.walnut, [1.78, 1.02, 0.06], [x - 0.46, 0.2, z + 0.86], { round: 0.02 });
  m.box('#f8ecd2', [1.64, 0.9, 0.04], [x - 0.46, 0.26, z + 0.885], { round: 0.01 });
  for (const y of [0.28, 0.72]) {
    m.box(paint.oak, [1.64, 0.035, 0.12], [x - 0.46, y, z + 0.93], { bare: 1, round: 0.01 });
  }
  m.box(paint.walnut, [0.6, 1.2, 0.06], [x + 0.98, 0, z + 0.86], { round: 0.02 });
  m.pane(paint.glass, [0.44, 0.98, 0.05], [x + 0.98, 0.12, z + 0.88]);
  m.ball(paint.butter, 0.03, [x + 0.76, 0.58, z + 0.92]);
  for (let i = 0; i < 9; i++) {
    m.box(
      i % 2 ? paint.white : paint.red,
      [0.225, 0.04, 0.5],
      [x - 1.36 + i * 0.225, 1.28, z + 1.08],
      {
        rotate: [0.42, 0, 0],
        round: 0.015,
      },
    );
  }

  // The chart by the road
  const [cx, cz] = [1.65, -1.4];
  m.peg(paint.oak, 0.028, [cx - 0.3, 0, cz + 0.05], [cx - 0.16, 1.5, cz - 0.08], { bare: 1 });
  m.peg(paint.oak, 0.028, [cx + 0.3, 0, cz + 0.05], [cx + 0.16, 1.5, cz - 0.08], { bare: 1 });
  m.box(paint.white, [0.92, 1.24, 0.05], [cx, 0.38, cz], { round: 0.02 });
  tumbling(m, cx, 1.36, cz + 0.03, 0.32, 0);
  [
    [2, 0.2, 1.03],
    [3, 0.14, 0.79],
    [4, 0.1, 0.61],
    [5, 0.065, 0.48],
  ].forEach(([count, size, y], row) => {
    for (let i = 0; i < count; i++) {
      tumbling(m, cx + (i - (count - 1) / 2) * size * 1.65, y, cz + 0.03, size, (i * 3 + row) % 4);
    }
  });

  doll(m, [5.9, -1.6], { shirt: paint.blue, skin: '#8a5a3c', hair: '#201713', turn: -0.6 });
  townhouse(m, [0.4, -4.7], {
    color: '#b9c7b0',
    roof: paint.walnut,
    width: 1.5,
    height: 2.2,
    depth: 1.4,
    floors: 3,
    columns: 3,
  });
  townhouse(m, [-1.1, -4.7], {
    color: paint.rose,
    roof: paint.navy,
    width: 1.4,
    height: 1.9,
    depth: 1.4,
    floors: 3,
    columns: 2,
    gable: 'steps',
  });
  roundTree(m, [6.7, -3.4], 1.1);
  roundTree(m, [-2.6, -3.7], 1.1);
  const object = m.build(glass);

  [
    paint.red,
    paint.navy,
    paint.blue,
    paint.walnut,
    paint.butter,
    paint.ink,
    paint.rose,
    paint.slate,
  ].forEach((color, i) => {
    const pair = spectacles(color, 0.125, false).build();
    pair.position.set(x - 1.06 + (i % 4) * 0.4, i < 4 ? 0.4 : 0.84, z + 0.97);
    object.add(pair);
  });

  const sign = spectacles(paint.ink, 0.95, true).build(glass);
  object.add(sign);
  return {
    object,
    move: (t) => {
      const up = ramp(t, -0.5, -0.12);
      sign.position.set(x, 1.86 + up * 0.52, z + 0.55);
      sign.rotation.x = -(1 - up) * 1.45;
    },
  };
};

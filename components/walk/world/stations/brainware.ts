import { Group, Mesh, MeshStandardMaterial, SphereGeometry } from 'three';
import { icon } from '../icons';
import { clamp, mix, Model, ramp } from '../kit';
import { paint } from '../palette';
import { bush, roundTree, townhouse } from '../scenery';
import { StationModel } from '../station';

// What is on the front of each box of software, drawn around the middle of its label
const software: [string, (m: Model, x: number, y: number, z: number) => void][] = [
  [
    paint.blue,
    // A window
    (m, x, y, z) => {
      m.box(paint.white, [0.26, 0.22, 0.02], [x, y - 0.11, z], { round: 0.008 });
      m.box(paint.navy, [0.26, 0.055, 0.03], [x, y + 0.055, z], { round: 0.008 });
    },
  ],
  [
    paint.butter,
    // A spreadsheet
    (m, x, y, z) => {
      m.box(paint.white, [0.26, 0.24, 0.02], [x, y - 0.12, z], { round: 0.008 });
      for (const d of [-0.045, 0.035]) {
        m.box(paint.oak, [0.26, 0.014, 0.026], [x, y + d, z], { round: 0.003 });
        m.box(paint.oak, [0.014, 0.24, 0.026], [x + d, y - 0.12, z], { round: 0.003 });
      }
    },
  ],
  [
    paint.rose,
    // A chart
    (m, x, y, z) => {
      [0.1, 0.17, 0.24].forEach((h, i) =>
        m.box(paint.white, [0.065, h, 0.025], [x - 0.09 + i * 0.09, y - 0.12, z], { round: 0.008 }),
      );
    },
  ],
  [
    paint.navy,
    // A letter
    (m, x, y, z) => {
      m.box(paint.white, [0.28, 0.2, 0.02], [x, y - 0.1, z], { round: 0.008 });
      m.peg(paint.slate, 0.008, [x - 0.12, y + 0.08, z + 0.012], [x, y - 0.02, z + 0.012]);
      m.peg(paint.slate, 0.008, [x + 0.12, y + 0.08, z + 0.012], [x, y - 0.02, z + 0.012]);
    },
  ],
  [
    paint.slate,
    // A database
    (m, x, y, z) => {
      for (const d of [-0.1, -0.02, 0.06]) {
        m.box(paint.white, [0.22, 0.062, 0.03], [x, y + d, z], { round: 0.014 });
      }
    },
  ],
  [
    paint.red,
    // A drawing
    (m, x, y, z) => {
      m.peg(paint.white, 0.024, [x - 0.08, y - 0.08, z], [x + 0.08, y + 0.09, z]);
      m.ball(paint.butter, 0.03, [x - 0.095, y - 0.096, z]);
    },
  ],
];

const verdict = (fine: boolean, size: number) => {
  const m = new Model()
    .disc(paint.white, size, 0.03, [0, 0, 0])
    .disc(fine ? paint.moss : paint.red, size * 0.84, 0.03, [0, 0, 0.012]);
  const strokes: [number, number, number, number][] = fine
    ? [
        [-0.4, 0, -0.1, -0.32],
        [-0.1, -0.32, 0.42, 0.32],
      ]
    : [
        [-0.32, -0.32, 0.32, 0.32],
        [-0.32, 0.32, 0.32, -0.32],
      ];
  for (const [ax, ay, bx, by] of strokes) {
    m.peg(paint.white, size * 0.12, [ax * size, ay * size, 0.03], [bx * size, by * size, 0.03]);
  }
  return m.build();
};

// A licence audit. The magnifying glass recognises what is installed, box by box, and ticks it off
// on the licence next to the shelf. The last one nobody has paid for.
export const brainware: StationModel = ({ model, glass }) => {
  const m = model();
  const [sx, sz] = [2, -2.1];

  // The shelf with everything that is installed
  const front = sz + 0.12;
  for (const side of [-1, 1]) {
    m.box(paint.oak, [0.08, 1.96, 0.44], [sx + side * 0.94, -0.1, sz], { bare: 1, round: 0.02 });
  }
  for (const y of [0.1, 0.92, 1.78]) {
    m.box(paint.oak, [1.88, 0.07, 0.44], [sx, y, sz], { bare: 1, round: 0.015 });
  }
  m.box(paint.walnut, [1.84, 1.7, 0.04], [sx, 0.12, sz - 0.2], { round: 0.01 });
  // Along the top row and back along the bottom one
  const spots = software.map(([color, draw], i) => {
    const column = i < 3 ? i : 5 - i;
    const [x, y] = [sx - 0.58 + column * 0.58, i < 3 ? 0.99 : 0.17];
    m.box(color, [0.44, 0.6, 0.24], [x, y, sz], { round: 0.02 });
    m.box(paint.white, [0.4, 0.07, 0.02], [x, y + 0.49, front], { round: 0.006 });
    draw(m, x, y + 0.26, front);
    return [x, y + 0.3] as const;
  });

  // The licence, on an easel
  const [lx, ly, lz] = [3.72, 0.42, -2.05];
  for (const side of [-1, 1]) {
    m.peg(paint.oak, 0.032, [lx + side * 0.42, -0.08, lz + 0.1], [lx + side * 0.2, 2.2, lz - 0.1], {
      bare: 1,
    });
  }
  m.peg(paint.oak, 0.032, [lx, -0.08, lz - 0.7], [lx, 2.1, lz - 0.12], { bare: 1 });
  m.box(paint.butter, [1.2, 1.62, 0.05], [lx, ly, lz], { round: 0.02 });
  m.box(paint.white, [1.08, 1.5, 0.06], [lx, ly + 0.06, lz + 0.01], { round: 0.012 });
  m.box(paint.navy, [0.62, 0.11, 0.02], [lx, ly + 1.33, lz + 0.045], { round: 0.02 });
  m.box(paint.slate, [0.4, 0.045, 0.02], [lx, ly + 1.22, lz + 0.045], { round: 0.015 });
  const lines = software.map(([color], i) => {
    const y = ly + 1.04 - i * 0.12;
    m.box(color, [0.09, 0.09, 0.02], [lx - 0.4, y, lz + 0.045], { round: 0.012 });
    m.box(
      '#c9c3b4',
      [i % 2 ? 0.38 : 0.46, 0.04, 0.02],
      [lx - 0.28 + (i % 2 ? 0.19 : 0.23), y + 0.025, lz + 0.045],
      {
        round: 0.012,
      },
    );
    return y + 0.045;
  });
  // Its seal, with two ribbons
  const [wx, wy, wz] = [lx + 0.28, ly + 0.2, lz + 0.06];
  for (const side of [-1, 1]) {
    m.sawn(
      paint.red,
      [
        [-0.05, 0],
        [0.05, 0],
        [0.05, -0.32],
        [0, -0.27],
        [-0.05, -0.32],
      ],
      0.02,
      [wx + side * 0.05, wy, wz],
      { bevel: 0.004, rotate: [0, 0, side * 0.25] },
    );
  }
  const teeth = Array.from({ length: 32 }, (_, i): [number, number] => {
    const [turn, out] = [(i / 32) * Math.PI * 2, i % 2 ? 0.155 : 0.18];
    return [Math.cos(turn) * out, Math.sin(turn) * out];
  });
  m.sawn(paint.red, teeth, 0.05, [wx, wy, wz + 0.01], { bevel: 0.01 });
  m.disc(paint.butter, 0.105, 0.03, [wx, wy, wz + 0.035]);

  // The logo above them both, beside his speech bubble and whole on a phone
  const [bx, by, bz] = [3.28, 2.68, -2.5];
  for (const dx of [-0.6, 0.6]) m.box(paint.ink, [0.07, 3, 0.07], [bx + dx, -0.1, bz - 0.06]);
  m.box(paint.white, [1.66, 0.72, 0.08], [bx, by, bz], { round: 0.03 });
  // Such thin letters stay flat: most of their depth is inside the board
  icon(m, 'brainware', '#fbb615', 1.48, [bx, by + 0.36, bz - 0.025]);
  icon(m, 'brainwareDot', '#000000', 1.48, [bx, by + 0.36, bz - 0.025]);
  icon(m, 'brainwareGroup', '#85878c', 1.48, [bx, by + 0.36, bz - 0.025]);

  // The licence key
  const [kx, kz] = [4.75, -1.75];
  m.ring(paint.butter, 0.2, 0.055, [kx, 1.2, kz]);
  m.box(paint.butter, [0.1, 1.08, 0.09], [kx, -0.08, kz], { round: 0.03 });
  for (const [y, w] of [
    [0, 0.26],
    [0.2, 0.2],
  ]) {
    m.box(paint.butter, [w, 0.12, 0.08], [kx + w / 2, y, kz], { round: 0.02 });
  }

  townhouse(m, [6.2, -4], {
    color: '#e3b98f',
    roof: paint.red,
    width: 1.7,
    height: 2,
    depth: 1.5,
    floors: 3,
    columns: 3,
  });
  townhouse(m, [7.75, -4.3], {
    color: paint.stone,
    roof: paint.navy,
    width: 1.4,
    height: 2.5,
    depth: 1.5,
    floors: 4,
    columns: 2,
    gable: 'steps',
  });
  roundTree(m, [0.2, -3.9], 1.15);
  roundTree(m, [-1.6, -4.5], 1.4);
  bush(m, [5.1, -2.6], 1);
  bush(m, [-0.7, -2.7], 0.8);
  const object = m.build(glass);

  const loupe = new Group();
  loupe.add(
    new Model()
      .ring(paint.ink, 0.36, 0.045, [0, 0, 0])
      .peg(paint.butter, 0.036, [0.26, -0.26, 0], [0.34, -0.34, 0])
      .peg(paint.red, 0.055, [0.36, -0.36, 0], [0.72, -0.72, 0])
      .build(),
  );
  const lens = new Mesh(
    new SphereGeometry(0.35, 32, 20),
    new MeshStandardMaterial({
      color: '#dff2ff',
      transparent: true,
      opacity: 0.26,
      roughness: 0.04,
      depthWrite: false,
    }),
  );
  lens.scale.z = 0.12;
  loupe.add(lens);
  object.add(loupe);

  const last = spots.length - 1;
  const verdicts = spots.flatMap(([x, y], i) => {
    const [onBox, onPaper] = [verdict(i < last, i < last ? 0.12 : 0.17), verdict(i < last, 0.062)];
    // The last one has to be seen past the magnifying glass that stays on it
    onBox.position.set(x + 0.19, y + 0.24, front + (i < last ? 0.05 : 0.4));
    onPaper.position.set(lx + 0.38, lines[i], lz + 0.055);
    object.add(onBox, onPaper);
    // Judged when the glass moves on, and the last one when it has arrived
    return [onBox, onPaper].map((mark) => ({ mark, when: i < last ? i + 0.05 : last - 0.35 }));
  });

  return {
    object,
    move: (t) => {
      // Which box it is looking at. It rests on the last one while he stands here.
      const at = clamp((t + 0.66) / 0.56) * last;
      const from = Math.min(Math.floor(at), last - 1);
      const step = ramp(at - from, 0.25, 1);
      loupe.position.set(
        mix(spots[from][0], spots[from + 1][0], step),
        mix(spots[from][1], spots[from + 1][1], step) - 0.04,
        front + 0.32,
      );
      for (const { mark, when } of verdicts) {
        mark.scale.setScalar(Math.max(0.0001, ramp(at, when, when + 0.3)));
      }
    },
  };
};

import {
  AdditiveBlending,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
} from 'three';
import { icon } from '../icons';
import { Model, ramp, Triple } from '../kit';
import { paint } from '../palette';
import { StationModel } from '../station';

const ladybird = () => {
  const m = new Model()
    .ball(paint.red, 0.13, [0, 0.07, 0], { scale: [1.15, 0.75, 1] })
    .ball(paint.ink, 0.065, [0.14, 0.07, 0])
    .box(paint.ink, [0.24, 0.02, 0.012], [-0.01, 0.155, 0], { round: 0.004 });
  for (const [x, z] of [
    [-0.05, 0.07],
    [0.05, 0.075],
    [-0.05, -0.07],
    [0.05, -0.075],
  ]) {
    m.ball(paint.ink, 0.024, [x, 0.145, z]);
  }
  for (const x of [-0.07, 0, 0.07]) {
    m.peg(paint.ink, 0.009, [x, 0.04, -0.17], [x, 0.04, 0.17]);
  }
  return m.build();
};

// A wheel of 24 pockets, red and black in turn and one for zero, with the ball in its groove
const roulette = (radius: number) => {
  const m = new Model();
  const pockets = 24;
  const at = (turn: number, out: number): [number, number] => [
    Math.cos(turn) * out * radius,
    Math.sin(turn) * out * radius,
  ];
  m.disc(paint.walnut, radius, 0.16, [0, 0, -0.08], { bare: 1 });
  m.ring(paint.oak, radius * 0.97, radius * 0.06, [0, 0, 0], { bare: 1 });
  for (let i = 0; i < pockets; i++) {
    const [from, to] = [i, i + 1].map((k) => (k / pockets) * Math.PI * 2);
    const middle = (from + to) / 2;
    const color = i === 0 ? paint.moss : i % 2 ? paint.red : paint.ink;
    m.sawn(
      color,
      [at(from, 0.56), at(from, 0.9), at(middle, 0.907), at(to, 0.9), at(to, 0.56)],
      0.05,
      [0, 0, 0.02],
      { bevel: 0.004 },
    );
    const [x, y] = at(from, 0.73);
    m.box(paint.butter, [radius * 0.34, 0.02, 0.05], [x, y, 0.045], {
      round: 0.006,
      rotate: [0, 0, from],
    });
  }
  m.ring(paint.butter, radius * 0.55, 0.03, [0, 0, 0.05]);
  m.turned(paint.oak, [0.16, radius * 0.54, 0.16], [0, 0, 0], {
    rotate: [Math.PI / 2, 0, 0],
    bare: 1,
  });
  for (let i = 0; i < 4; i++) {
    const [x, y] = at((i / 4) * Math.PI * 2 + 0.4, 0.3);
    m.peg(paint.butter, 0.035, [0, 0, 0.22], [x, y, 0.22]);
    m.ball(paint.butter, 0.075, [x, y, 0.22]);
  }
  m.ball(paint.butter, 0.13, [0, 0, 0.24]);
  m.ball(paint.white, 0.09, [...at(1.7, 0.84), 0.1]);
  return m.build();
};

// Four pictures around a drum, the seven in front
const reel = (radius: number, width: number) => {
  const m = new Model();
  m.add(
    new CylinderGeometry(radius, radius, width, 28).rotateZ(Math.PI / 2),
    paint.white,
    [0, 0, 0],
  );
  const around = (quarter: number, color: string, part: Model) =>
    m.add(part.take(), color, [0, 0, 0], { rotate: [(quarter * Math.PI) / 2, 0, 0] });
  const z = radius;
  const seven: [number, number][] = [
    [-0.055, 0.075],
    [0.06, 0.075],
    [0.06, 0.04],
    [0.005, -0.085],
    [-0.035, -0.085],
    [0.015, 0.035],
    [-0.055, 0.035],
  ];
  around(0, paint.red, new Model().sawn(paint.red, seven, 0.03, [0, 0, z], { bevel: 0.004 }));
  for (const side of [-1, 1]) {
    around(1, paint.red, new Model().ball(paint.red, 0.034, [side * 0.034, -0.03, z - 0.005]));
    around(
      1,
      paint.moss,
      new Model().peg(paint.moss, 0.007, [side * 0.034, 0, z], [0, 0.06, z - 0.01]),
    );
  }
  around(2, paint.butter, new Model().disc(paint.butter, 0.06, 0.03, [0, 0, z]));
  around(3, paint.navy, new Model().box(paint.navy, [0.13, 0.07, 0.03], [0, -0.035, z]));
  return m.build();
};

// A one-armed bandit. Its reels run until he is there and stop on three sevens.
const slotMachine = (color: string) => {
  const object = new Group();
  const m = new Model();
  m.box(color, [0.86, 1.42, 0.5], [0, 0, 0], { round: 0.05 });
  m.disc(color, 0.43, 0.5, [0, 1.38, 0]);
  m.disc(paint.butter, 0.33, 0.04, [0, 1.42, 0.25]);
  m.box(paint.butter, [0.76, 0.44, 0.04], [0, 0.82, 0.245], { round: 0.03 });
  m.box(paint.ink, [0.68, 0.36, 0.04], [0, 0.86, 0.255], { round: 0.02 });
  m.box(paint.butter, [0.6, 0.06, 0.16], [0, 0.6, 0.27], { round: 0.02 });
  m.box(paint.ink, [0.56, 0.2, 0.04], [0, 0.18, 0.24], { round: 0.03 });
  m.box(paint.butter, [0.64, 0.07, 0.2], [0, 0.12, 0.3], { round: 0.025 });
  for (let i = 0; i < 9; i++) {
    m.turned(
      paint.butter,
      [0.05, 0.05, 0.02],
      [-0.2 + (i % 5) * 0.1, 0.185 + (i % 2) * 0.02, 0.29 + (i % 3) * 0.03],
    );
  }
  icon(m, 'diamond', paint.red, 0.42, [0, 1.42, 0.27]);
  object.add(m.build());

  const reels = [-0.21, 0, 0.21].map((x) => {
    const part = reel(0.2, 0.19);
    part.position.set(x, 1.04, 0.115);
    object.add(part);
    return part;
  });
  const lever = new Group();
  lever.add(
    new Model()
      .peg(paint.stone, 0.024, [0, 0, 0], [0, 0.42, 0])
      .ball(paint.red, 0.065, [0, 0.46, 0])
      .build(),
  );
  lever.position.set(0.48, 0.86, 0.06);
  object.add(lever);

  return {
    object,
    play: (t: number) => {
      reels.forEach(({ rotation }, i) => {
        const stop = -0.2 + i * 0.07;
        rotation.x = Math.max(0, stop - t) * 50 + Math.max(0, t - 0.12) * 50;
      });
      lever.rotation.x = 1.5 * (ramp(t, -0.62, -0.5) - ramp(t, -0.46, -0.36));
    },
  };
};

const playingCard = (
  m: Model,
  suit: 'spade' | 'heart' | 'diamond',
  [x, y, z]: Triple,
  lean: number,
) => {
  const color = suit === 'spade' ? paint.ink : paint.red;
  const [cos, sin] = [Math.cos(lean), Math.sin(lean)];
  // Everything on the card turns around the middle of its lower edge
  const on = (dx: number, dy: number, dz: number): Triple => [
    x + dx * cos - dy * sin,
    y + dx * sin + dy * cos,
    z + dz,
  ];
  m.box(paint.white, [0.82, 1.18, 0.05], [x, y, z], { round: 0.02, rotate: [0, 0, lean] });
  icon(m, suit, color, 0.46, on(0, 0.59, 0.03));
  icon(m, suit, color, 0.17, on(-0.29, 1.02, 0.03));
  icon(m, suit, color, 0.17, on(0.29, 0.16, 0.03));
};

const PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [
    [-1, 1],
    [1, -1],
  ],
  3: [
    [-1, 1],
    [0, 0],
    [1, -1],
  ],
  5: [
    [-1, 1],
    [1, 1],
    [0, 0],
    [-1, -1],
    [1, -1],
  ],
  6: [
    [-1, 1],
    [1, 1],
    [-1, 0],
    [1, 0],
    [-1, -1],
    [1, -1],
  ],
};

// A die with three sides to be seen: front, right and top
const die = (color: string, pip: string, size: number, [front, right, top]: number[]) => {
  const m = new Model().box(color, [size, size, size], [0, -size / 2, 0], { round: size * 0.14 });
  const [d, r] = [size * 0.25, size * 0.085];
  const half = size / 2 - r * 0.72;
  for (const [a, b] of PIPS[front]) m.ball(pip, r, [a * d, b * d, half]);
  for (const [a, b] of PIPS[right]) m.ball(pip, r, [half, b * d, a * d]);
  for (const [a, b] of PIPS[top]) m.ball(pip, r, [a * d, half, b * d]);
  return m.build();
};

const chips = (m: Model, x: number, z: number, color: string, count: number) => {
  for (let i = 0; i < count; i++) {
    const [cx, cy] = [x + ((i * 7) % 3) * 0.012, i * 0.07 - 0.1];
    m.turned(color, [0.21, 0.21, 0.064], [cx, cy, z], { edge: 0.014 });
    for (let k = 0; k < 8; k++) {
      const turn = (k / 8) * Math.PI * 2 + i * 0.4;
      m.box(
        paint.white,
        [0.07, 0.04, 0.02],
        [cx + Math.sin(turn) * 0.205, cy + 0.012, z + Math.cos(turn) * 0.205],
        { round: 0.006, rotate: [0, turn, 0] },
      );
    }
  }
};

// 2020: he turns the lights on in the arcade, and there they are, the bugs nobody knew about
export const lottery: StationModel = ({ model, glass }) => {
  const m = model();
  const [x, z] = [3.7, -2.9];
  const [w, h, d] = [4.5, 2.75, 2.4];

  m.box('#34406e', [w, 0.1, d], [x, -0.08, z], { round: 0.02 });
  m.box('#3f4c80', [w, h, 0.1], [x, 0, z - d / 2], { round: 0.02 });
  m.box('#46548b', [0.1, h, d], [x - w / 2, 0, z], { round: 0.02 });
  m.box('#46548b', [0.1, h, d], [x + w / 2, 0, z], { round: 0.02 });
  m.box(paint.rose, [w + 0.2, 0.14, d + 0.1], [x, h, z], { round: 0.03 });

  // Two pipes, two platforms, into one machine
  m.tube(
    paint.blue,
    [
      [x - 1.9, h, z - 0.5],
      [x - 1.9, 2.1, z - 0.5],
      [x - 1.4, 1.95, z - 0.5],
      [x - 0.5, 1.95, z - 0.5],
      [x - 0.14, 1.8, z - 0.5],
      [x - 0.1, 1.5, z - 0.4],
    ],
    0.09,
  );
  m.tube(
    paint.butter,
    [
      [x + 1.9, h, z - 0.5],
      [x + 1.9, 2.1, z - 0.5],
      [x + 1.4, 1.95, z - 0.5],
      [x + 0.5, 1.95, z - 0.5],
      [x + 0.14, 1.8, z - 0.5],
      [x + 0.1, 1.5, z - 0.4],
    ],
    0.09,
  );
  m.turned(paint.white, [0.2, 0.17, 0.16], [x, 1.52, z - 0.4]);
  m.lathe(
    paint.red,
    [
      [0, 0],
      [0.5, 0],
      [0.46, 0.08],
      [0.2, 0.2],
      [0.16, 0.36],
      [0, 0.36],
    ],
    [x, -0.02, z - 0.4],
  );
  m.ring(paint.white, 0.66, 0.045, [x, 0.95, z - 0.4], { rotate: [Math.PI / 2, 0, 0] });
  // The tray with the numbers that have come up
  m.box(paint.white, [1.5, 0.14, 0.26], [x, -0.02, z + 0.6], { round: 0.05 });
  [paint.red, paint.blue, paint.butter, paint.rose, paint.navy].forEach((color, i) => {
    m.ball(color, 0.115, [x - 0.52 + i * 0.26, 0.2, z + 0.6]);
    m.disc(paint.white, 0.056, 0.02, [x - 0.52 + i * 0.26, 0.21, z + 0.712]);
  });
  // Outside: a hand of cards, and what is at stake
  playingCard(m, 'heart', [0.66, -0.08, -2.5], 0.3);
  playingCard(m, 'diamond', [0.76, -0.06, -2.42], 0.02);
  playingCard(m, 'spade', [0.88, -0.08, -2.34], -0.26);
  chips(m, -0.75, -2, paint.red, 6);
  chips(m, -1.24, -2.15, paint.blue, 9);
  chips(m, -0.98, -1.62, paint.butter, 3);
  const object = m.build(glass);

  const wheel = roulette(1.75);
  wheel.position.set(x - 0.2, 2.35, z - 2.1);
  object.add(wheel);
  const bandits = [-1.55, 1.55].map((dx, i) => {
    const { object: machine, play } = slotMachine(i ? paint.blue : paint.red);
    machine.position.set(x + dx, 0, z - 0.75);
    object.add(machine);
    return play;
  });
  const dice = [
    { part: die(paint.red, paint.white, 0.5, [5, 3, 6]), at: [-2.05, 0.15, -1.65], turn: -0.5 },
    { part: die(paint.white, paint.ink, 0.42, [6, 2, 1]), at: [-2.6, 0.11, -1.35], turn: -0.25 },
  ].map((one) => {
    object.add(one.part);
    return one;
  });

  const lamps = [-1.35, 0, 1.35].map((dx, i) => {
    const shade = new Model()
      .peg(paint.ink, 0.012, [0, 0.2, 0], [0, 0.65, 0])
      .turned(paint.butter, [0.07, 0.26, 0.2], [0, 0, 0])
      .build();
    shade.position.set(x + dx, 2.1, z + 0.45);
    object.add(shade);
    const bulb = new Mesh(
      new SphereGeometry(0.09, 16, 12),
      new MeshBasicMaterial({ color: '#ffffff' }),
    );
    bulb.position.set(x + dx, 2.09, z + 0.45);
    const cone = new Mesh(
      new ConeGeometry(0.82, 2.05, 32, 1, true),
      new MeshBasicMaterial({
        color: '#ffd98a',
        transparent: true,
        opacity: 0,
        blending: AdditiveBlending,
        depthWrite: false,
        side: DoubleSide,
        fog: false,
      }),
    );
    cone.position.set(x + dx, 1.06, z + 0.45);
    object.add(bulb, cone);
    return { bulb, cone, when: -0.42 + i * 0.09 };
  });

  const drum = new Group();
  drum.position.set(x, 0.95, z - 0.4);
  const balls = new Model();
  const colors = [paint.red, paint.blue, paint.butter, paint.white, paint.rose, paint.navy];
  for (let i = 0; i < 26; i++) {
    const turn = i * 2.399;
    const out = 0.16 + ((i * 13) % 26) * 0.0135;
    const depth = (((i * 7) % 11) / 11 - 0.5) * 0.55;
    balls.ball(colors[i % colors.length], 0.092, [
      Math.cos(turn) * out,
      Math.sin(turn) * out,
      depth,
    ]);
  }
  drum.add(balls.build());
  const globe = new Mesh(
    new SphereGeometry(0.66, 40, 28),
    new MeshStandardMaterial({
      color: '#dff2ff',
      transparent: true,
      opacity: 0.2,
      roughness: 0.04,
      depthWrite: false,
    }),
  );
  globe.position.copy(drum.position);
  object.add(drum, globe);

  const bugs = (
    [
      [x - 1.5, z + 0.7, 0.3],
      [x - 0.95, z + 0.3, 2.4],
      [x + 1.1, z + 0.5, -0.4],
      [x + 1.65, z + 0.85, 2.9],
      [x + 0.95, z + 0.95, 1.2],
    ] as const
  ).map(([bx, bz, turn], i) => {
    const bug = ladybird();
    object.add(bug);
    return { bug, bx, bz, turn, when: -0.36 + (i % 3) * 0.08 };
  });

  const lit = new Color('#fff0c2');
  const unlit = new Color('#4a4f6a');
  return {
    object,
    move: (t) => {
      for (const { bulb, cone, when } of lamps) {
        const on = ramp(t, when, when + 0.03);
        (bulb.material as MeshBasicMaterial).color
          .copy(unlit)
          .lerp(lit, on)
          .multiplyScalar(1 + on * 1.5);
        (cone.material as MeshBasicMaterial).opacity = on * 0.15;
      }
      drum.rotation.z = -t * 9;
      wheel.rotation.z = -t * 5;
      for (const play of bandits) play(t);
      // The dice roll in next to him and lie still when he does
      for (const { part, at, turn } of dice) {
        const left = 1 - ramp(t, -0.5, -0.08);
        part.position.set(
          at[0] - left * 1.6,
          at[1] + Math.abs(Math.sin(left * 9)) * 0.28 * left,
          at[2],
        );
        part.rotation.set(0, turn, left * Math.PI * 2);
      }
      for (const { bug, bx, bz, turn, when } of bugs) {
        const run = Math.max(0, t - when) * 1.1;
        bug.position.set(bx + Math.cos(turn) * run * 0.8, 0.02, bz - Math.sin(turn) * run * 0.5);
        bug.rotation.y = turn + Math.sin(t * 40 + bx) * 0.18;
        bug.scale.setScalar(Math.max(0.0001, ramp(t, when, when + 0.05)));
      }
    },
  };
};

import { Group } from 'three';
import { clamp, Model } from '../kit';
import { paint } from '../palette';
import { BOW, DECK, FERRY, FERRY_SIDE, SEA, SPACING, STERN } from '../rides';
import { cloud } from '../scenery';
import { StationModel } from '../station';

const waterEdge = (length: number, waves: number): [number, number][] => {
  const top: [number, number][] = [];
  for (let i = 0; i <= waves * 8; i++) {
    const u = i / (waves * 8);
    top.push([(u - 0.5) * length, 0.2 + Math.cos(u * waves * 2 * Math.PI) * 0.045]);
  }
  return [[length / 2, 0], ...top.reverse(), [-length / 2, 0]];
};

const ferry = () => {
  const m = new Model();
  m.sawn(
    paint.white,
    [
      [-STERN + 0.1, -0.35],
      [BOW - 0.75, -0.35],
      [BOW - 0.35, 0.05],
      [BOW, DECK],
      [-STERN, DECK],
      [-STERN, 0],
    ],
    1.5,
    [0, 0, 0],
    { bevel: 0.05 },
  );
  m.sawn(
    paint.blue,
    [
      [-STERN - 0.01, 0.02],
      [BOW - 0.36, 0.02],
      [BOW - 0.18, 0.26],
      [-STERN - 0.01, 0.26],
    ],
    1.53,
    [0, 0, 0],
    { bevel: 0.01 },
  );
  m.box(paint.butter, [STERN + BOW - 0.24, 0.05, 1.54], [(BOW - STERN) / 2 - 0.13, 0.27, 0], {
    round: 0.012,
  });
  m.box(paint.beech, [STERN + BOW - 0.6, 0.03, 1.36], [0.18, DECK - 0.015, 0], {
    bare: 1,
    round: 0.01,
  });
  for (let i = 0; i < 8; i++) m.disc(paint.navy, 0.055, 0.04, [-1.35 + i * 0.42, 0.39, 0.755]);

  // Saloon, bridge and funnel, on the far side so that he can walk past them
  const far = -0.33;
  m.box(paint.white, [1.5, 0.62, 0.74], [1.35, DECK, far], { round: 0.05 });
  m.box(paint.blue, [1.52, 0.07, 0.76], [1.35, DECK + 0.5, far], { round: 0.02 });
  for (let i = 0; i < 4; i++) {
    m.pane(paint.glass, [0.22, 0.22, 0.03], [0.82 + i * 0.35, DECK + 0.2, far + 0.37]);
  }
  m.box(paint.white, [0.86, 0.46, 0.6], [1.5, DECK + 0.62, far], { round: 0.05 });
  m.pane(paint.glass, [0.72, 0.2, 0.03], [1.5, DECK + 0.78, far + 0.295]);
  m.pane(paint.glass, [0.03, 0.2, 0.46], [1.925, DECK + 0.78, far]);
  m.turned(paint.red, [0.2, 0.24, 0.62], [0.9, DECK + 0.6, far], { edge: 0.04 });
  m.turned(paint.butter, [0.225, 0.23, 0.13], [0.9, DECK + 0.84, far], { edge: 0.01 });
  m.ball(paint.white, 0.15, [0.78, DECK + 1.46, far]);
  m.ball(paint.white, 0.21, [0.52, DECK + 1.66, far]);
  m.ball(paint.white, 0.15, [0.22, DECK + 1.84, far]);
  m.peg(paint.beech, 0.018, [1.62, DECK + 1.05, far], [1.62, DECK + 1.6, far]);

  // The rail. On our side it goes on past the saloon.
  for (const [z, posts] of [
    [-0.66, 6],
    [0.66, 10],
  ]) {
    const end = -1.57 + (posts - 1) * 0.42;
    for (let i = 0; i < posts; i++) {
      m.peg(paint.white, 0.014, [-1.62 + i * 0.42, DECK, z], [-1.62 + i * 0.42, DECK + 0.36, z]);
    }
    m.peg(paint.white, 0.018, [-1.64, DECK + 0.37, z], [end, DECK + 0.37, z]);
    m.peg(paint.white, 0.012, [-1.64, DECK + 0.19, z], [end, DECK + 0.19, z]);
  }
  m.ring(paint.red, 0.12, 0.04, [-0.78, DECK + 0.2, 0.7]);
  return m;
};

// A flag on a pole, and the right way round: the pole is on the left
const flag = (m: Model, country: 'sweden' | 'germany', x: number) => {
  const [z, top, w, h] = [-1.9, 3, 1, 0.62];
  m.turned(paint.white, [0.03, 0.045, top], [x, 0, z]);
  m.ball(paint.butter, 0.055, [x, top + 0.02, z]);
  const [left, bottom] = [x + 0.04, top - 0.08 - h];
  const middle = left + w / 2;
  if (country === 'sweden') {
    m.box(paint.blue, [w, h, 0.03], [middle, bottom, z], { round: 0.01 });
    m.box(paint.butter, [w, h / 5, 0.04], [middle, bottom + h * 0.4, z], { round: 0.006 });
    m.box(paint.butter, [w / 8, h, 0.04], [left + w * 0.375, bottom, z], { round: 0.006 });
  } else {
    [paint.butter, paint.red, '#1f1d1d'].forEach((color, i) =>
      m.box(color, [w, h / 3, 0.03], [middle, bottom + (i * h) / 3, z], { round: 0.006 }),
    );
  }
};

// 2014: by sea from Sweden to Germany
export const crossing: StationModel = ({ model, glass }) => {
  const m = model();
  const [west, east] = SEA;
  const middle = (west + east) / 2;

  m.box('#215a8c', [east - west, 0.05, 30], [middle, -0.12, -10.5], { round: 0.01 });

  // Quays, with a gangway each
  for (const side of [-1, 1]) {
    const edge = side < 0 ? west : east;
    for (let i = 0; i < 9; i++) {
      m.box(
        i % 2 ? '#b8a88a' : paint.stone,
        [0.5, 0.5, 1.2],
        [edge + side * 0.22, -0.46, 3 - i * 1.22],
        {
          round: 0.04,
        },
      );
    }
    m.turned(paint.ink, [0.1, 0.08, 0.2], [edge + side * 0.25, 0.04, -1.1], { edge: 0.03 });
    m.turned(paint.ink, [0.1, 0.08, 0.2], [edge + side * 0.25, 0.04, 1.1], { edge: 0.03 });
  }
  flag(m, 'sweden', west - 0.22);
  flag(m, 'germany', east + 0.22);
  m.box(paint.stone, [1.9, 0.12, 1.5], [west - 0.95, -0.13, 0], { round: 0.02 });
  m.box(paint.stone, [1.1, 0.12, 1.5], [east + 0.5, -0.13, 0], { round: 0.02 });
  const slope = Math.atan2(DECK, 1);
  m.box(paint.oak, [1.16, 0.05, 0.7], [west - 0.5, DECK / 2 - 0.03, FERRY_SIDE], {
    rotate: [0, 0, slope],
    bare: 1,
    round: 0.012,
  });
  m.box(paint.oak, [1.16, 0.05, 0.7], [east + 0.5, DECK / 2 - 0.03, FERRY_SIDE], {
    rotate: [0, 0, -slope],
    bare: 1,
    round: 0.012,
  });

  // A lighthouse on its rock
  const [lx, lz] = [4.2, -4.6];
  m.ball(paint.slate, 0.85, [lx, -0.2, lz], { scale: [1.3, 0.5, 0.9] });
  m.turned(paint.white, [0.34, 0.42, 0.6], [lx, 0.15, lz]);
  m.turned(paint.red, [0.29, 0.35, 0.5], [lx, 0.73, lz]);
  m.turned(paint.white, [0.25, 0.3, 0.5], [lx, 1.21, lz]);
  m.turned(paint.red, [0.21, 0.26, 0.4], [lx, 1.69, lz]);
  m.turned(paint.ink, [0.33, 0.3, 0.07], [lx, 2.08, lz]);
  m.add(
    new Model().turned(paint.glass, [0.17, 0.17, 0.34], [0, 0, 0]).take(),
    paint.glass,
    [lx, 2.14, lz],
    {},
    true,
  );
  m.turned(paint.red, [0.03, 0.27, 0.26], [lx, 2.47, lz]);
  cloud(m, [-0.5, 6.4, -27], 1.7);
  cloud(m, [8, 7.6, -27], 2);

  const object = m.build(glass);

  // Waves are sawn boards standing one behind the other, and rock like the ones in a toy theatre
  const rows = [
    4.4, 3.7, 3, 2.35, 1.7, 1.05, -0.3, -0.95, -1.6, -2.3, -3, -3.8, -4.7, -5.7, -6.9, -8.4, -10.2,
  ].map((z, row) => {
    const length = east - west + (z < -3 ? 0 : -0.02);
    const board = new Model()
      .sawn(row % 2 ? paint.sea : '#3a86c2', waterEdge(length, 12 + (row % 3)), 0.5, [0, 0, 0], {
        bevel: 0.03,
      })
      .build();
    board.position.set(middle, -0.26, z);
    object.add(board);
    return board;
  });

  const ship = new Group();
  ship.add(ferry().build(glass));
  object.add(ship);

  return {
    object,
    move: (t) => {
      const along = clamp(t, FERRY[0], FERRY[1]);
      ship.position.x = along * SPACING;
      const roll = Math.sin(along * 22);
      const sailing = clamp(Math.min(along - FERRY[0], FERRY[1] - along) * 12);
      ship.rotation.z = roll * 0.012 * sailing;
      rows.forEach((board, i) => {
        board.position.y = -0.26 + Math.sin(t * 20 + i * 1.9) * 0.035;
      });
    },
  };
};

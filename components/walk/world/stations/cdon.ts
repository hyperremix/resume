import { Group } from 'three';
import { icon } from '../icons';
import { clamp, Model, ramp } from '../kit';
import { paint } from '../palette';
import { SPACING } from '../rides';
import { bush, cloud, pane, roundTree } from '../scenery';
import { StationModel } from '../station';

const parcel = (m: Model, x: number, y: number, z: number, size: number, turn = 0) => {
  const rotate: [number, number, number] = [0, turn, 0];
  m.box(paint.oak, [size, size * 0.8, size], [x, y, z], { round: 0.02, rotate, bare: 1 });
  m.box(paint.butter, [size * 0.16, size * 0.81, size * 1.015], [x, y, z], {
    round: 0.006,
    rotate,
  });
};

// Films, music, games and books
const goods = [
  () =>
    new Model()
      .disc(paint.white, 0.17, 0.03, [0, 0.17, 0])
      .ring(paint.rose, 0.1, 0.025, [0, 0.17, 0.006])
      .disc(paint.ink, 0.03, 0.036, [0, 0.17, 0]),
  () =>
    new Model()
      .box(paint.red, [0.34, 0.08, 0.26], [0, 0, 0], { round: 0.015 })
      .box(paint.white, [0.3, 0.07, 0.24], [0.02, 0.08, 0], { round: 0.012 })
      .box(paint.navy, [0.33, 0.08, 0.25], [-0.01, 0.15, 0], { round: 0.015 }),
  () =>
    new Model()
      .box(paint.ink, [0.3, 0.14, 0.12], [0, 0.07, 0], { round: 0.06 })
      .ball(paint.ink, 0.075, [-0.14, 0.085, 0], { scale: [0.9, 1.1, 0.8] })
      .ball(paint.ink, 0.075, [0.14, 0.085, 0], { scale: [0.9, 1.1, 0.8] })
      .box(paint.white, [0.07, 0.022, 0.02], [-0.08, 0.14, 0.058], { round: 0.006 })
      .box(paint.white, [0.022, 0.07, 0.02], [-0.08, 0.116, 0.058], { round: 0.006 })
      .ball(paint.butter, 0.02, [0.08, 0.16, 0.06])
      .ball(paint.red, 0.02, [0.11, 0.13, 0.06]),
  () =>
    new Model().box(paint.rose, [0.24, 0.34, 0.05], [0, 0, 0], { round: 0.015 }).sawn(
      paint.white,
      [
        [-0.05, -0.07],
        [0.08, 0],
        [-0.05, 0.07],
      ],
      0.03,
      [0, 0.18, 0.02],
      { bevel: 0.005 },
    ),
];

const FRONT = -2.05;
const DEPTH = 2.6;
const HEIGHT = 2.3;

// One long warehouse. The first summer has its left end with the belt, the second the loading docks.
const warehouse = (m: Model, from: number, to: number) => {
  const [x, w, z] = [(from + to) / 2, to - from, FRONT - DEPTH / 2];
  m.box(paint.blue, [w, HEIGHT, DEPTH], [x, 0, z], { round: 0.01 });
  for (let rib = from + 0.08; rib < to; rib += 0.16) {
    m.box('#33689f', [0.05, HEIGHT, 0.04], [rib, 0, FRONT], { round: 0.015 });
  }
  m.box(paint.stone, [w + 0.04, 0.22, DEPTH + 0.08], [x, -0.12, z], { round: 0.01 });
  m.box(paint.white, [w + 0.14, 0.16, DEPTH + 0.16], [x, HEIGHT - 0.02, z], { round: 0.03 });
};

const LOGO = 1.1;
const ROOF = HEIGHT + 0.14;

const roofLogo = (m: Model, x: number) => {
  const z = FRONT - 0.3;
  for (const dx of [-0.34, 0.34]) {
    m.box(paint.slate, [0.07, 0.2, 0.07], [x + dx, ROOF - 0.02, z - 0.06]);
    m.peg(paint.slate, 0.025, [x + dx, ROOF, z - 0.7], [x + dx, ROOF + 0.7, z - 0.1]);
  }
  m.box(paint.white, [LOGO - 0.06, LOGO - 0.06, 0.09], [x, ROOF + 0.13, z + 0.02], { round: 0.01 });
  icon(m, 'cdon', paint.navy, LOGO, [x, ROOF + 0.1 + LOGO / 2, z + 0.02]);
};

const rollerDoor = (m: Model, x: number, w: number, h: number) => {
  m.box(paint.white, [w + 0.14, h + 0.08, 0.06], [x, 0, FRONT + 0.03], { round: 0.015 });
  const slats = Math.round(h / 0.13);
  for (let i = 0; i < slats; i++) {
    m.box('#dcd6c6', [w, h / slats - 0.02, 0.05], [x, 0.02 + (i * h) / slats, FRONT + 0.055], {
      round: 0.02,
    });
  }
  for (const side of [-1, 1]) {
    m.box(paint.ink, [0.07, 0.26, 0.1], [x + side * (w / 2 + 0.14), 0.1, FRONT + 0.08], {
      round: 0.02,
    });
  }
};

// 2012: a warehouse sending out films, music, games and books. The belt runs when he walks.
export const cdonWarehouse: StationModel = ({ model, glass }) => {
  const m = model();
  const left = 2.25;

  warehouse(m, left, SPACING / 2);
  roofLogo(m, 3.1);
  pane(m, [2.95, 1.42, FRONT + 0.03], [0.74, 0.46]);
  pane(m, [4.25, 1.42, FRONT + 0.03], [0.74, 0.46]);
  rollerDoor(m, 3.7, 1.5, 1.1);

  // The hatch the belt comes out of
  const belt = FRONT - 0.42;
  m.box(paint.ink, [0.05, 0.62, 0.74], [left, 0.42, belt], { round: 0.01 });
  m.box(paint.butter, [0.34, 0.05, 0.86], [left - 0.12, 1.08, belt], {
    round: 0.015,
    rotate: [0, 0, 0.22],
  });
  m.box(paint.ink, [1.5, 0.07, 0.5], [left - 0.7, 0.42, belt], { round: 0.033 });
  for (const bx of [-1.3, -0.4]) {
    for (const side of [-0.2, 0.2]) {
      m.turned(paint.slate, [0.03, 0.03, 0.44], [left + bx, 0, belt + side]);
    }
  }
  for (const side of [-0.27, 0.27]) {
    m.box(paint.butter, [1.5, 0.05, 0.03], [left - 0.7, 0.45, belt + side], { round: 0.01 });
  }
  const crate = left - 1.76;
  for (const side of [-1, 1]) {
    for (const y of [0.02, 0.17, 0.32]) {
      m.box(paint.beech, [0.7, 0.11, 0.035], [crate, y, belt + side * 0.31], {
        bare: 1,
        round: 0.01,
      });
      m.box(paint.beech, [0.035, 0.11, 0.6], [crate + side * 0.33, y, belt], {
        bare: 1,
        round: 0.01,
      });
    }
  }
  parcel(m, 4.75, -0.1, -1.4, 0.42, 0.3);
  parcel(m, 5.25, -0.1, -1.45, 0.52, -0.2);
  parcel(m, 5.05, 0.32, -1.45, 0.34, 0.5);
  parcel(m, -2.2, -0.1, -1.6, 0.46, 0.2);
  parcel(m, -1.7, -0.1, -1.7, 0.36, -0.4);
  parcel(m, -2, 0.27, -1.65, 0.3, 0.7);
  roundTree(m, [-3.4, -3.2], 1.2);
  roundTree(m, [-0.6, -4.2], 1.35);
  bush(m, [1.2, -3.6], 0.9);
  cloud(m, [1.5, 7.4, -27], 1.9);

  const object = m.build(glass);
  const items = Array.from({ length: 10 }, (_, i) => {
    const item = goods[i % goods.length]().build();
    item.rotation.y = ((i * 7) % 5) * 0.13 - 0.25;
    item.position.z = belt;
    object.add(item);
    return item;
  });

  return {
    object,
    move: (t) =>
      items.forEach((item, i) => {
        const along = left + 0.15 + i * 0.52 - (t + 0.62) * 3.4;
        const over = Math.max(0, left - 1.45 - along);
        item.position.x = Math.max(along, crate);
        item.position.y = 0.49 - Math.min(0.45, over * 1.7);
        item.visible = along < left && over < 0.9;
      }),
  };
};

// The lorry that brings a member's parcels for free
const lorry = (m: Model, x: number, z: number) => {
  m.box(paint.ink, [2.3, 0.1, 0.7], [x + 0.2, 0.26, z], { round: 0.02 });
  m.box(paint.white, [1.65, 1.15, 0.86], [x, 0.36, z], { round: 0.03 });
  icon(m, 'cdon', paint.navy, 0.62, [x, 0.95, z + 0.41]);
  m.box(paint.red, [0.58, 0.72, 0.8], [x + 1.18, 0.3, z], { round: 0.07 });
  m.pane(paint.glass, [0.3, 0.28, 0.82], [x + 1.24, 0.62, z]);
  m.ball(paint.butter, 0.05, [x + 1.47, 0.42, z + 0.28]);
  for (const wx of [-0.5, -0.14, 1.14]) {
    m.turned(paint.ink, [0.2, 0.2, 0.14], [x + wx, 0.2, z + 0.32], {
      rotate: [Math.PI / 2, 0, 0],
      edge: 0.03,
    });
    m.disc(paint.stone, 0.09, 0.02, [x + wx, 0.2, z + 0.465]);
  }
};

// 2013: a second summer in the same place, and CDON+ with free shipping and a gift card
export const cdonPlus: StationModel = ({ model, glass }) => {
  const m = model();
  const right = 5.7;

  warehouse(m, -SPACING / 2, right);
  roofLogo(m, 2.35);
  for (const x of [-3.9, -1.9, 0.1]) rollerDoor(m, x, 1.3, 1.25);
  for (const x of [-3.9, -1.9, 0.1, 2.1, 4.1]) pane(m, [x, 1.55, FRONT + 0.03], [0.9, 0.4]);
  parcel(m, -2.9, -0.1, -1.6, 0.46, 0.2);
  parcel(m, -2.35, -0.1, -1.55, 0.36, -0.3);
  parcel(m, 3, -0.1, -1.7, 0.42, 0.2);
  lorry(m, 4.35, -1.45);
  cloud(m, [-3.4, 6.8, -27], 1.6);

  // The present
  const [gx, gz] = [1.75, -1.35];
  m.box(paint.red, [0.78, 0.56, 0.7], [gx, 0, gz], { round: 0.025 });
  m.box(paint.white, [0.15, 0.565, 0.71], [gx, 0, gz], { round: 0.01 });
  const object = m.build(glass);

  const card = new Model()
    .box(paint.butter, [0.62, 0.4, 0.035], [0, 0, 0], { round: 0.016 })
    .box(paint.white, [0.2, 0.055, 0.02], [0.14, 0.19, 0.02], { round: 0.008 })
    .box(paint.white, [0.055, 0.2, 0.02], [0.14, 0.117, 0.02], { round: 0.008 })
    .box(paint.ink, [0.18, 0.03, 0.02], [-0.16, 0.08, 0.015], { round: 0.006 })
    .build();
  const lid = new Group();
  const cover = new Model()
    .box(paint.red, [0.86, 0.13, 0.78], [-0.43, 0, 0], { round: 0.025 })
    .box(paint.white, [0.155, 0.135, 0.79], [-0.43, 0, 0], { round: 0.01 })
    .ring(paint.white, 0.1, 0.03, [-0.53, 0.2, 0], { rotate: [0, 0, 0.4], scale: [1.2, 0.8, 1] })
    .ring(paint.white, 0.1, 0.03, [-0.33, 0.2, 0], { rotate: [0, 0, -0.4], scale: [1.2, 0.8, 1] })
    .build();
  lid.add(cover);
  // What this summer added to the logo
  const plus = new Model()
    .box(paint.butter, [0.92, 0.28, 0.14], [0, -0.14, 0], { round: 0.03 })
    .box(paint.butter, [0.28, 0.92, 0.14], [0, -0.46, 0], { round: 0.03 })
    .build();
  plus.position.set(3.45, ROOF + 0.1 + LOGO / 2, FRONT - 0.3);
  object.add(card, lid, plus);

  return {
    object,
    move: (t) => {
      const open = ramp(t, -0.55, -0.25);
      lid.position.set(gx + 0.43, 0.54, gz);
      lid.rotation.z = -open * 1.9;
      card.position.set(gx - 0.04, 0.12 + clamp(ramp(t, -0.4, -0.05)) * 0.62, gz);
      card.rotation.set(-0.08, -0.2, 0.1);
      const added = ramp(t, -0.4, -0.12);
      plus.scale.setScalar(Math.max(0.0001, added));
      plus.rotation.z = (added - 1) * Math.PI;
    },
  };
};

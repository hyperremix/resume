import { Group, Path, Shape } from 'three';
import { clamp, Model, ramp } from '../kit';
import { paint } from '../palette';
import { SPACING, VAN, VAN_FLOOR } from '../rides';
import { bush, roundTree, townhouse } from '../scenery';
import { StationModel } from '../station';

const LENGTH = [-1.75, 1.95] as const;
const ROOF = 2.44;
// The way in, on the reader's side: two doors meet at `split` and slide apart
const DOORS = { from: -0.72, split: 0.34, to: 0.72, height: 2.26 };

const wheel = () => {
  const m = new Model()
    .turned(paint.ink, [0.33, 0.33, 0.2], [0, 0, -0.1], { rotate: [Math.PI / 2, 0, 0], edge: 0.05 })
    .turned(paint.white, [0.19, 0.19, 0.24], [0, 0, -0.12], {
      rotate: [Math.PI / 2, 0, 0],
      edge: 0.02,
    });
  for (let i = 0; i < 5; i++) {
    const turn = (i / 5) * Math.PI * 2;
    m.ball(paint.slate, 0.026, [Math.cos(turn) * 0.11, Math.sin(turn) * 0.11, 0.12]);
  }
  return m.build();
};

const windowHole = (x: number, y: number, w: number, h: number) => {
  const hole = new Path();
  hole.moveTo(x, y);
  hole.lineTo(x, y + h);
  hole.lineTo(x + w, y + h);
  hole.lineTo(x + w, y);
  hole.closePath();
  return hole;
};

const side = (doorway: boolean) => {
  const shape = new Shape();
  const [back, front] = LENGTH;
  shape.moveTo(back, VAN_FLOOR);
  shape.lineTo(back, ROOF - 0.2);
  shape.quadraticCurveTo(back, ROOF, back + 0.2, ROOF);
  shape.lineTo(front - 1.05, ROOF);
  shape.quadraticCurveTo(front - 0.85, ROOF, front - 0.72, ROOF - 0.2);
  shape.lineTo(front - 0.3, 1.22);
  shape.quadraticCurveTo(front, 1.12, front, 0.86);
  shape.lineTo(front, VAN_FLOOR);
  if (doorway) {
    shape.lineTo(DOORS.to, VAN_FLOOR);
    shape.lineTo(DOORS.to, DOORS.height);
    shape.lineTo(DOORS.from, DOORS.height);
    shape.lineTo(DOORS.from, VAN_FLOOR);
  }
  shape.closePath();
  shape.holes.push(windowHole(-1.52, 1.12, 0.7, 1.02));
  if (!doorway) shape.holes.push(windowHole(-0.72, 1.12, 1.44, 1.02));
  const cab = new Path();
  cab.moveTo(0.82, 1.12);
  cab.lineTo(0.82, ROOF - 0.3);
  cab.lineTo(0.98, ROOF - 0.3);
  cab.lineTo(1.42, 1.12);
  cab.closePath();
  shape.holes.push(cab);
  return shape;
};

const door = (from: number, to: number) => {
  const [w, bottom] = [to - from - 0.01, VAN_FLOOR + 0.02];
  const shape = new Shape();
  shape.moveTo(0, bottom);
  shape.lineTo(0, DOORS.height - 0.01);
  shape.lineTo(w, DOORS.height - 0.01);
  shape.lineTo(w, bottom);
  shape.closePath();
  // Low enough for a small passenger
  shape.holes.push(windowHole(0.06, 0.68, w - 0.12, DOORS.height - 0.75));
  return new Model().sawn(paint.white, shape, 0.07, [0.005, 0, 0], { bevel: 0.015 });
};

// 2024: an electric van that carries on driving while its parts are being swapped
export const rideSharing: StationModel = ({ model, glass }) => {
  const m = model();
  const rows: [number, string, string, number, number, 'point' | 'steps' | 'flat'][] = [
    [-3.4, paint.rose, paint.walnut, 2.4, 3, 'point'],
    [-1.8, paint.white, paint.navy, 2.9, 2, 'steps'],
    [-0.2, '#8fa7c9', paint.red, 2.2, 3, 'point'],
    [1.5, paint.butter, paint.walnut, 2.7, 3, 'steps'],
    [3.2, paint.stone, paint.navy, 2.3, 3, 'point'],
    [4.8, '#c97a5c', paint.navy, 2.8, 2, 'steps'],
    [6.4, '#b9c7b0', paint.red, 2.3, 3, 'point'],
  ];
  rows.forEach(([x, color, roof, height, columns, gable], i) =>
    townhouse(m, [x, -4.6 - (i % 2) * 0.3], {
      color,
      roof,
      width: 1.56,
      height,
      depth: 1.5,
      floors: height > 2.5 ? 4 : 3,
      columns,
      gable,
    }),
  );
  m.box('#7f8798', [11, 0.03, 1.5], [1.5, -0.105, -2], { round: 0.01 });
  // Where it picks him up, and where it charges
  m.turned(paint.white, [0.03, 0.035, 1.9], [-2.6, 0, -1.2]);
  m.disc(paint.blue, 0.26, 0.05, [-2.6, 1.95, -1.17]);
  m.box(paint.white, [0.26, 0.11, 0.03], [-2.6, 1.9, -1.14], { round: 0.03 });
  m.ball(paint.white, 0.03, [-2.67, 1.87, -1.13]);
  m.ball(paint.white, 0.03, [-2.53, 1.87, -1.13]);
  m.box(paint.white, [0.32, 1.1, 0.26], [6.9, 0, -1.3], { round: 0.06 });
  m.box(paint.ink, [0.22, 0.2, 0.02], [6.9, 0.78, -1.17], { round: 0.02 });
  m.sawn(
    paint.butter,
    [
      [0.03, 0.18],
      [-0.09, -0.02],
      [-0.01, -0.02],
      [-0.03, -0.18],
      [0.09, 0.03],
      [0.01, 0.03],
    ],
    0.03,
    [6.9, 0.52, -1.16],
    { bevel: 0.004 },
  );
  m.tube(
    paint.ink,
    [
      [6.76, 0.7, -1.16],
      [6.5, 0.45, -1.05],
      [6.45, 0.2, -1.05],
      [6.62, 0.1, -1.1],
    ],
    0.022,
  );
  roundTree(m, [0.6, -3.1], 0.85);
  roundTree(m, [5.6, -3.1], 0.85);
  bush(m, [-3.6, -2.9], 0.9);
  const object = m.build(glass);

  const van = new Group();
  const [back, front] = LENGTH;
  const body = new Model();
  for (const z of [-0.68, 0.68]) {
    body.sawn(paint.white, side(z > 0), 0.09, [0, 0, z], { bevel: 0.03 });
  }
  body.box(
    paint.white,
    [front - back - 0.95, 0.1, 1.38],
    [(back + front) / 2 - 0.44, ROOF - 0.08, 0],
    {
      round: 0.045,
    },
  );
  body.box(paint.navy, [front - back - 0.1, 0.1, 1.34], [(back + front) / 2, VAN_FLOOR - 0.1, 0], {
    round: 0.03,
  });
  body.box(paint.white, [0.08, ROOF - 0.35, 1.38], [back + 0.04, VAN_FLOOR, 0], { round: 0.03 });
  body.box(paint.white, [0.09, 0.88, 1.38], [front - 0.03, VAN_FLOOR, 0], { round: 0.03 });
  body.box(paint.white, [0.5, 0.07, 1.34], [front - 0.24, 1.06, 0], {
    rotate: [0, 0, -0.35],
    round: 0.02,
  });
  body.box(paint.butter, [0.5, 0.46, 1], [1.02, VAN_FLOOR, 0], { round: 0.05 });
  body.box(paint.butter, [0.14, 0.66, 0.9], [0.8, VAN_FLOOR + 0.38, 0], { round: 0.05 });
  body.box(paint.blue, [0.5, 0.42, 1], [-1.3, VAN_FLOOR, 0], { round: 0.05 });
  body.box(paint.blue, [0.14, 0.72, 0.9], [-1.55, VAN_FLOOR + 0.34, 0], { round: 0.05 });
  for (const z of [-0.45, 0.45]) {
    body.ball(paint.butter, 0.09, [front + 0.015, 0.78, z], { scale: [0.4, 1, 1] });
    body.box(paint.red, [0.03, 0.26, 0.12], [back - 0.02, 0.8, z * 1.25], { round: 0.012 });
  }
  body.box(paint.ink, [0.1, 0.1, 1.4], [front + 0.02, 0.32, 0], { round: 0.04 });
  van.add(body.build(glass));
  const doors = [
    { from: DOORS.from, to: DOORS.split, slides: -1 },
    { from: DOORS.split, to: DOORS.to, slides: 1 },
  ].map(({ from, to, slides }) => {
    const leaf = door(from, to).build();
    van.add(leaf);
    return { leaf, from, slides: slides * (to - from) };
  });
  // Panels that change colour on the move, one after the other. The one in the middle is on a door.
  const panels = [
    { on: van, x: -1.18, y: 0.74, z: 0.745, w: 0.8, h: 0.6, color: paint.blue, when: -0.02 },
    {
      on: doors[0].leaf,
      x: 0.53,
      y: 0.44,
      z: 0.05,
      w: 0.94,
      h: 0.36,
      color: paint.butter,
      when: 0.1,
    },
    { on: van, x: 1.24, y: 0.74, z: 0.745, w: 0.94, h: 0.6, color: paint.red, when: 0.22 },
  ].map(({ on, x, y, z, w, h, color, when }) => {
    const panel = new Model()
      .box(color, [w, h, 0.05], [0, -h / 2, 0], { round: 0.022 })
      .box(paint.white, [0.16, 0.04, 0.03], [w * 0.3, h * 0.24, 0.03], { round: 0.012 })
      .build();
    panel.position.set(x, y, z);
    on.add(panel);
    return { panel, y, z, when };
  });
  const wheels = [-1.08, 1.2].flatMap((x) =>
    [-0.66, 0.66].map((z) => {
      const part = wheel();
      part.position.set(x, 0.27, z);
      van.add(part);
      return part;
    }),
  );
  object.add(van);

  return {
    object,
    move: (t) => {
      const along = clamp(t, VAN[0], VAN[1]);
      van.position.x = along * SPACING;
      const driving = clamp(Math.min(along - VAN[0], VAN[1] - along) * 14);
      van.position.y = Math.sin(along * 90) * 0.01 * driving;
      for (const wheel of wheels) wheel.rotation.z = -(along * SPACING) / 0.33;
      const open =
        ramp(t, VAN[0] - 0.17, VAN[0] - 0.09) -
        ramp(t, VAN[0] - 0.01, VAN[0] + 0.035) +
        ramp(t, VAN[1] - 0.025, VAN[1] + 0.015) -
        ramp(t, VAN[1] + 0.09, VAN[1] + 0.16);
      for (const { leaf, from, slides } of doors) {
        // Out of the wall first, then along it
        leaf.position.set(from + slides * ramp(open, 0.2, 1), 0, 0.69 + 0.16 * ramp(open, 0, 0.3));
      }
      for (const { panel, y, z, when } of panels) {
        const on = ramp(t, when, when + 0.07);
        panel.position.y = y + (1 - on) * 0.9;
        panel.position.z = z + Math.sin(on * Math.PI) * 0.35;
        panel.scale.setScalar(Math.max(0.0001, on));
      }
    },
  };
};

import { Group } from 'three';
import { Model } from './kit';
import { paint } from './palette';

type Point = [number, number];

const WHEEL = 0.32;
const HUBS = [-0.5, 0.59];
const AXLE: Point = [0.14, 0.3];
const CRANK = 0.115;

// Measured from the point on the road below the saddle: his hip when he sits on it, and the handlebar
export const SEAT = 0.93;
export const GRIP: Point = [0.42, 1.08];
// How far one turn of the pedals takes him
export const GEAR = 2.6;

// Where a pedal is after so many turns, starting at the top
export const crankAt = (turns: number): Point => [
  AXLE[0] + Math.sin(turns * 2 * Math.PI) * CRANK,
  AXLE[1] + Math.cos(turns * 2 * Math.PI) * CRANK,
];

const wheel = (m: Model, x: number, y: number, z: number) => {
  m.ring(paint.ink, WHEEL - 0.02, 0.02, [x, y, z]);
  m.ball(paint.beech, 0.032, [x, y, z]);
  for (let i = 0; i < 4; i++) {
    const [dx, dy] = [Math.cos((i * Math.PI) / 4) * WHEEL, Math.sin((i * Math.PI) / 4) * WHEEL];
    m.peg(paint.stone, 0.005, [x - dx, y - dy, z], [x + dx, y + dy, z]);
  }
};

const pedals = (m: Model, x: number, y: number, z: number) => {
  m.disc(paint.slate, 0.055, 0.015, [x, y, z + 0.03]);
  for (const side of [-1, 1]) {
    m.peg(paint.slate, 0.01, [x, y, z + side * 0.045], [x, y + side * CRANK, z + side * 0.045]);
  }
};

const frame = (m: Model, color: string, x: number, y: number, z: number) => {
  const [rear, front] = HUBS;
  const saddle: Point = [-0.02, 0.79];
  const neck: Point = [0.46, 0.75];
  const bars: [Point, Point][] = [
    [AXLE, saddle],
    [AXLE, neck],
    [[0.02, 0.65], neck],
    [AXLE, [rear, WHEEL]],
    [
      [0.02, 0.65],
      [rear, WHEEL],
    ],
    [neck, [front, WHEEL]],
    [neck, GRIP],
  ];
  for (const [[ax, ay], [bx, by]] of bars) {
    m.peg(color, 0.019, [x + ax, y + ay, z], [x + bx, y + by, z]);
  }
  m.box(paint.walnut, [0.24, 0.05, 0.12], [x - 0.01, y + 0.78, z], { round: 0.024 });
  m.peg(
    paint.slate,
    0.014,
    [x + GRIP[0], y + GRIP[1], z - 0.18],
    [x + GRIP[0], y + GRIP[1], z + 0.18],
  );
  for (const side of [-1, 1]) {
    m.peg(
      paint.walnut,
      0.021,
      [x + GRIP[0], y + GRIP[1], z + side * 0.16],
      [x + GRIP[0], y + GRIP[1], z + side * 0.25],
    );
  }
};

// Parked beside the road, on the ground a little below it
export const parkedBicycle = (m: Model, x: number, z: number, color: string) => {
  const ground = -0.1;
  frame(m, color, x, ground, z);
  pedals(m, x + AXLE[0], AXLE[1] + ground, z);
  for (const hub of HUBS) wheel(m, x + hub, WHEEL + ground, z);
};

// The one he rides, with everything on it that turns
export const createBicycle = (color: string) => {
  const object = new Group();
  const still = new Model();
  frame(still, color, 0, 0, 0);
  object.add(still.build());

  const turning = (draw: typeof wheel, x: number, y: number) => {
    const m = new Model();
    draw(m, 0, 0, 0);
    const part = m.build();
    part.position.set(x, y, 0);
    object.add(part);
    return part;
  };
  const wheels = HUBS.map((hub) => turning(wheel, hub, WHEEL));
  const crank = turning(pedals, ...AXLE);

  return {
    object,
    pedal: (turns: number) => {
      crank.rotation.z = -turns * 2 * Math.PI;
      for (const { rotation } of wheels) rotation.z = (-turns * GEAR) / WHEEL;
    },
  };
};

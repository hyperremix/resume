import { Shape } from 'three';
import { Model, Triple } from './kit';
import { paint } from './palette';

type Spot = [number, number];

export const spruce = (model: Model, [x, z]: Spot, size = 1, snow = false) => {
  model.turned(paint.walnut, [0.05 * size, 0.06 * size, 0.3 * size], [x, 0, z]);
  [0.52, 0.43, 0.32].forEach((radius, tier) => {
    const y = (0.24 + tier * 0.42) * size;
    model.turned(paint.pine, [0.03 * size, radius * size, 0.66 * size], [x, y, z], {
      edge: 0.05 * size,
    });
    if (snow) {
      model.turned(
        paint.snow,
        [0.02 * size, radius * 0.56 * size, 0.38 * size],
        [x, y + 0.3 * size, z],
        { edge: 0.03 * size },
      );
    }
  });
};

export const roundTree = (model: Model, [x, z]: Spot, size = 1, color = paint.moss) => {
  model.turned(paint.beech, [0.05 * size, 0.07 * size, 0.7 * size], [x, 0, z], { bare: 1 });
  model.ball(color, 0.46 * size, [x, 1.02 * size, z], { scale: [1, 1.12, 1] });
};

export const birch = (model: Model, [x, z]: Spot, size = 1) => {
  model.turned(paint.white, [0.05 * size, 0.075 * size, 1.5 * size], [x, 0, z]);
  [0.22, 0.45, 0.62, 0.86, 1.02].forEach((y, i) =>
    model.box(
      paint.ink,
      [0.07 * size, 0.022 * size, 0.03 * size],
      [x + (i % 2 ? 0.025 : -0.02) * size, y * size, z + 0.058 * size],
      { round: 0.008 },
    ),
  );
  model.ball(paint.moss, 0.44 * size, [x, 1.72 * size, z], { scale: [0.95, 1.45, 0.95] });
};

export const bush = (model: Model, [x, z]: Spot, size = 1, color = paint.moss) => {
  model.ball(color, 0.24 * size, [x, 0.14 * size, z], { scale: [1.2, 0.9, 1] });
  model.ball(color, 0.17 * size, [x + 0.26 * size, 0.1 * size, z + 0.04]);
};

export const fence = (model: Model, from: number, to: number, z: number, color = paint.white) => {
  for (let x = from; x <= to; x += 0.2) {
    model.sawn(
      color,
      [
        [-0.05, 0],
        [0.05, 0],
        [0.05, 0.42],
        [0, 0.5],
        [-0.05, 0.42],
      ],
      0.035,
      [x, 0, z],
      { bevel: 0.008 },
    );
  }
  for (const y of [0.13, 0.31]) {
    model.box(color, [to - from + 0.1, 0.05, 0.025], [(from + to) / 2, y, z - 0.028], {
      round: 0.008,
    });
  }
};

export const cloud = (model: Model, at: Triple, size = 1) => {
  const shape = new Shape();
  shape.moveTo(-0.9, 0);
  shape.bezierCurveTo(-1.2, 0, -1.2, 0.42, -0.86, 0.42);
  shape.bezierCurveTo(-0.84, 0.72, -0.4, 0.86, -0.22, 0.62);
  shape.bezierCurveTo(0, 0.98, 0.56, 0.86, 0.56, 0.48);
  shape.bezierCurveTo(0.98, 0.56, 1.06, 0, 0.74, 0);
  shape.closePath();
  model.sawn(paint.white, shape, 0.16, at, { bevel: 0.05, scale: size });
};

type Look = {
  shirt: string;
  skin: string;
  hair: string;
  style?: 'short' | 'long' | 'bun' | 'scarf';
  legs?: string;
  wave?: boolean;
  // Radians, 0 looks towards the reader
  turn?: number;
  size?: number;
};

// Everyone he meets is a peg doll: simpler than he is, and they stay where they are
export const doll = (model: Model, [x, z]: Spot, look: Look) => {
  const { shirt, skin, hair, style = 'short', legs = paint.navy, wave, turn = 0, size = 1 } = look;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const at = (dx: number, y: number, dz: number): Triple => [
    x + (dx * cos + dz * sin) * size,
    y * size,
    z + (dz * cos - dx * sin) * size,
  ];

  model.turned(legs, [0.13 * size, 0.15 * size, 0.55 * size], at(0, 0, 0), { edge: 0.05 * size });
  model.lathe(
    shirt,
    (
      [
        [0, 0],
        [0.165, 0],
        [0.185, 0.04],
        [0.18, 0.3],
        [0.13, 0.44],
        [0.06, 0.48],
        [0, 0.48],
      ] as [number, number][]
    ).map(([r, y]) => [r * size, y * size]),
    at(0, 0.52, 0),
  );
  model.ball(skin, 0.185 * size, at(0, 1.17, 0), { scale: [1, 1.05, 1] });
  for (const side of [-1, 1]) {
    model.ball(paint.ink, 0.017 * size, at(side * 0.066, 1.2, 0.17));
    const raised = wave && side === 1;
    model.peg(
      shirt,
      0.05 * size,
      at(side * 0.17, 0.9, 0),
      raised ? at(0.33, 1.02, 0.03) : at(side * 0.225, 0.7, 0.04),
    );
    model.ball(skin, 0.052 * size, raised ? at(0.42, 1.14, 0.04) : at(side * 0.235, 0.62, 0.06));
  }
  model.tube(
    paint.ink,
    [at(-0.045, 1.11, 0.172), at(0, 1.096, 0.182), at(0.045, 1.11, 0.172)],
    0.008 * size,
  );

  model.ball(hair, 0.198 * size, at(0, 1.215, -0.036), { scale: [1.02, 1, 0.94] });
  if (style === 'long') {
    model.ball(hair, 0.19 * size, at(0, 1.04, -0.09), { scale: [1.1, 1.3, 0.62] });
  }
  if (style === 'bun') model.ball(hair, 0.085 * size, at(0, 1.42, -0.08));
  if (style === 'scarf') {
    model.ball(hair, 0.2 * size, at(0, 1.03, -0.03), { scale: [1.05, 0.8, 1] });
  }
};

export type House = {
  color: string;
  roof: string;
  width: number;
  height: number;
  depth: number;
  floors: number;
  columns: number;
  gable?: 'point' | 'steps' | 'flat';
};

// A narrow town house, front towards the road
export const townhouse = (
  model: Model,
  [x, z]: Spot,
  { color, roof, width, height, depth, floors, columns, gable = 'point' }: House,
) => {
  const half = width / 2;
  if (gable === 'flat') {
    model.box(color, [width, height, depth], [x, 0, z]);
    model.box(roof, [width + 0.1, 0.09, depth + 0.1], [x, height, z]);
  } else {
    const peak = width * 0.62;
    const outline: [number, number][] =
      gable === 'steps'
        ? [
            [-half, 0],
            [half, 0],
            [half, height],
            [half * 0.68, height],
            [half * 0.68, height + peak * 0.36],
            [half * 0.36, height + peak * 0.36],
            [half * 0.36, height + peak * 0.72],
            [-half * 0.36, height + peak * 0.72],
            [-half * 0.36, height + peak * 0.36],
            [-half * 0.68, height + peak * 0.36],
            [-half * 0.68, height],
            [-half, height],
          ]
        : [
            [-half, 0],
            [half, 0],
            [half, height],
            [0, height + peak],
            [-half, height],
          ];
    model.sawn(color, outline, depth, [x, 0, z]);
    if (gable === 'point') {
      const slope = Math.hypot(half, peak);
      const angle = Math.atan2(peak, half);
      for (const side of [-1, 1]) {
        model.box(
          roof,
          [slope + 0.12, 0.07, depth + 0.14],
          [x + (side * half) / 2 + side * 0.03 * Math.cos(angle), height + peak / 2 - 0.012, z],
          { rotate: [0, 0, -side * angle] },
        );
      }
    }
  }

  const front = z + depth / 2;
  const floor = (height - 0.1) / floors;
  for (let row = 0; row < floors; row++) {
    for (let column = 0; column < columns; column++) {
      const wx = x - half + (width / columns) * (column + 0.5);
      const wy = 0.14 + row * floor;
      if (row === 0 && column === Math.floor(columns / 2)) {
        model.box(paint.white, [0.3, floor * 0.84, 0.05], [wx, 0, front], { round: 0.012 });
        model.box(paint.walnut, [0.22, floor * 0.76, 0.06], [wx, 0, front + 0.01], {
          round: 0.012,
        });
        continue;
      }
      pane(model, [wx, wy, front], [0.24, floor * 0.56]);
    }
  }
};

export const pane = (
  model: Model,
  [x, y, z]: Triple,
  [w, h]: [number, number],
  frame = paint.white,
) => {
  model.box(frame, [w + 0.07, h + 0.07, 0.045], [x, y - 0.035, z], { round: 0.012 });
  model.pane(paint.glass, [w, h, 0.05], [x, y, z + 0.008]);
  model.box(frame, [0.018, h, 0.02], [x, y, z + 0.03], { round: 0.004 });
  model.box(frame, [w, 0.018, 0.02], [x, y + h / 2, z + 0.03], { round: 0.004 });
};

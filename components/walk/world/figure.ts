import { Group, PlaneGeometry, SphereGeometry } from 'three';
import { crankAt, GRIP, SEAT } from './bicycle';
import { clamp, mix, Model, ramp } from './kit';
import { paint } from './palette';

const THIGH = 0.36;
const SHIN = 0.36;
const ANKLE = 0.075;
const HIP = 0.78;
const SHOULDER = 0.4;
const UPPER_ARM = 0.23;
const FOREARM = 0.22;

export type Stride = {
  // Strides taken so far, one stride is two steps
  phase: number;
  // 0 stands, 1 walks
  gait: number;
  // 0 walks, 1 runs
  run: number;
  // 0 lets the arms swing, 1 puts both hands on something in front of him
  push: number;
  // 0 is on foot, 1 sits on his bicycle, a stride being one turn of the pedals
  ride: number;
};

type Point = [number, number];

// Where the middle joint of a two-part limb ends up, bending forwards for 1 and backwards for -1
const joint = ([ax, ay]: Point, [bx, by]: Point, upper: number, lower: number, bend: 1 | -1) => {
  const distance = Math.min(Math.hypot(bx - ax, by - ay), upper + lower - 0.0001);
  const along = (upper ** 2 - lower ** 2 + distance ** 2) / (2 * distance);
  const out = Math.sqrt(Math.max(0, upper ** 2 - along ** 2)) * bend;
  const [ux, uy] = [(bx - ax) / distance, (by - ay) / distance];
  return [ax + ux * along - uy * out, ay + uy * along + ux * out] as Point;
};

const bone = (part: Group, [ax, ay]: Point, [bx, by]: Point) => {
  part.position.set(ax, ay, part.position.z);
  part.rotation.z = Math.atan2(bx - ax, ay - by);
};

// Something worn on the skull: pushed out by `thickness`, and in under the skin where there is none.
// Directions are those of a unit sphere: x to the nose, y to the crown, z to the ears.
const worn = (thickness: (x: number, y: number, z: number) => number) => {
  const geometry = new SphereGeometry(1, 96, 56);
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    const out = thickness(x, y, z);
    position.setXYZ(i, x * (0.196 + out), y * (0.216 + out), z * (0.188 + out));
  }
  geometry.computeVertexNormals();
  return geometry;
};

// How far a spot is inside the hairline: temples, sideburns, over the ears, down to the nape
const hairline = (x: number, y: number) => {
  const front = mix(0.14, 0.46, ramp(y, -0.05, 0.4)) + Math.max(0, y - 0.56) * 3.6;
  const below = mix(-0.1, -0.52, ramp(-x, 0.15, 0.75));
  return Math.min(front - x, y - below);
};

const createHead = (beanie: boolean) => {
  const head = new Model();
  const skull = [0.02, 0.17, 0] as const;
  head.turned(paint.skinDark, [0.062, 0.07, 0.16], [0, -0.13, 0]);
  head.ball(paint.skin, 0.2, [...skull], { scale: [0.98, 1.08, 0.94] });
  // Stubble: a thin shell around the jaw
  head.add(
    new SphereGeometry(0.2, 32, 20, Math.PI * 0.42, Math.PI * 1.16, Math.PI * 0.6, Math.PI * 0.4),
    '#e0a67c',
    [0.022, 0.168, 0],
    { scale: [0.99, 1.09, 0.95] },
  );
  head.ball(paint.skin, 0.036, [0.222, 0.165, 0], { scale: [1.1, 1, 0.85] });
  for (const side of [-1, 1]) {
    head.ball(paint.skinDark, 0.042, [-0.005, 0.165, side * 0.188], { scale: [0.8, 1.15, 0.5] });
    head.ball(paint.ink, 0.0185, [0.187, 0.205, side * 0.073]);
    head.peg(paint.hairDark, 0.011, [0.184, 0.262, side * 0.046], [0.163, 0.256, side * 0.104]);
  }

  // The mouth is painted on: a strip between two curves that follows the jaw and stands out by a hair
  const lips = (color: string, half: number, over: number, under: number, out: number) => {
    const strip = new PlaneGeometry(2, 1, 20, 4);
    const { position } = strip.attributes;
    for (let i = 0; i < position.count; i++) {
      const u = position.getX(i);
      const full = Math.sqrt(1 - u * u);
      const y = 0.071 + 0.021 * u * u + mix(-under, over, position.getY(i) + 0.5) * full;
      const z = -u * half;
      const around = Math.sqrt(1 - ((y - 0.168) / 0.218) ** 2 - (z / 0.19) ** 2);
      position.setXYZ(i, 0.022 + 0.198 * around + out, y, z);
    }
    strip.computeVertexNormals();
    head.add(strip, color, [0, 0, 0]);
  };
  lips('#b5664f', 0.064, 0.01, 0.02, 0.001);
  lips(paint.white, 0.053, 0.004, 0.011, 0.002);

  // Short back and sides, thinning out towards the hairline
  head.add(
    worn((x, y) => clamp(hairline(x, y) * 0.22, -0.015, 0.011)),
    '#d2a250',
    [...skull],
  );
  if (beanie) {
    // Knitted: ribs all the way up, and the rim turned over
    const knit = (x: number, z: number) => Math.cos(Math.atan2(z, x) * 24);
    const over = (x: number, y: number) => y - 0.2 - 0.24 * x;
    head.add(
      worn(
        (x, y, z) =>
          mix(-0.02, 0.026 + 0.03 * ramp(y, 0.4, 1), ramp(over(x, y), -0.02, 0.02)) +
          0.003 * knit(x, z) * ramp(y, 1, 0.8),
      ),
      paint.blue,
      [...skull],
    );
    head.add(
      worn((x, y, z) => {
        const rim = Math.min(over(x, y), 0.34 - over(x, y));
        return mix(-0.02, 0.04 + 0.005 * knit(x, z), ramp(rim, -0.03, 0.07));
      }),
      '#33689f',
      [...skull],
    );
    return head;
  }
  // Longer on top, parted on one side and combed over to the other. It grows out of the sides, no step.
  head.add(
    worn((x, y, z) => {
      const parting = 1 - 0.75 * ramp(z, 0.3, 0.46);
      const volume = (0.034 + 0.016 * ramp(x, -0.5, 0.6)) * parting;
      const strands = 0.0022 * Math.sin((z + 0.5 * x * x) * 26) * ramp(y, 0.4, 0.8);
      const edge = Math.min(hairline(x, y) * 0.3, (y - 0.42) * 0.13);
      return clamp(edge, -0.015, volume + strands);
    }),
    paint.hair,
    [...skull],
  );
  return head;
};

export const createFigure = () => {
  const root = new Group();
  const body = new Group();
  root.add(body);

  const torso = new Model();
  torso.lathe(
    paint.polo,
    [
      [0, -0.03],
      [0.14, -0.03],
      [0.158, 0],
      [0.166, 0.1],
      [0.172, 0.24],
      [0.166, 0.34],
      [0.135, 0.41],
      [0.075, 0.45],
      [0, 0.455],
    ],
    [0, 0, 0],
    { scale: [0.92, 1, 1.06] },
  );
  torso.ring(paint.poloDark, 0.083, 0.024, [0.012, 0.448, 0], {
    rotate: [Math.PI / 2, 0.16, 0],
    scale: [1, 1, 1.3],
  });
  torso.box(paint.poloDark, [0.012, 0.13, 0.036], [0.148, 0.28, 0], { rotate: [0, 0, 0.12] });
  torso.ball(paint.white, 0.0085, [0.158, 0.375, 0]);
  torso.ball(paint.white, 0.0085, [0.163, 0.325, 0]);
  body.add(torso.build());

  // A beanie flattens the hair, so he has a second head for the winter
  const [head, winterHead] = [false, true].map((beanie) => {
    const part = createHead(beanie).build();
    part.position.set(0.012, 0.515, 0);
    part.scale.setScalar(1.12);
    body.add(part);
    return part;
  });

  const backpack = new Model()
    .box(paint.red, [0.17, 0.4, 0.29], [-0.235, 0.05, 0], { round: 0.07 })
    .box('#93291e', [0.05, 0.17, 0.2], [-0.325, 0.08, 0], { round: 0.022 })
    .ring('#93291e', 0.036, 0.01, [-0.235, 0.47, 0])
    .peg(paint.butter, 0.008, [-0.354, 0.165, -0.06], [-0.354, 0.165, 0.06]);
  for (const side of [-1, 1]) {
    backpack.tube(
      '#93291e',
      [
        [-0.16, 0.4, side * 0.1],
        [-0.02, 0.452, side * 0.108],
        [0.11, 0.39, side * 0.112],
        [0.15, 0.25, side * 0.112],
        [0.09, 0.13, side * 0.14],
        [-0.12, 0.1, side * 0.15],
      ],
      0.018,
    );
  }
  const pack = backpack.build();
  body.add(pack);

  // On his back, where no swinging arm comes past
  const satchel = new Model()
    .box(paint.oak, [0.1, 0.22, 0.3], [-0.215, -0.03, 0], { round: 0.03 })
    .box(paint.walnut, [0.112, 0.12, 0.312], [-0.217, 0.085, 0], { round: 0.03 })
    .ball(paint.butter, 0.014, [-0.274, 0.1, 0])
    .tube(
      paint.walnut,
      [
        [-0.19, 0.16, 0.13],
        [-0.03, 0.12, 0.182],
        [0.11, 0.19, 0.112],
        [0.164, 0.285, 0],
        [0.115, 0.395, -0.088],
        [0, 0.452, -0.108],
        [-0.12, 0.38, -0.1],
        [-0.19, 0.19, -0.11],
      ],
      0.013,
    );
  const bag = satchel.build();
  body.add(bag);

  const scarf = new Model()
    .ring(paint.butter, 0.105, 0.046, [0.012, 0.455, 0], { rotate: [Math.PI / 2, 0.1, 0] })
    .box(paint.butter, [0.05, 0.26, 0.085], [0.135, 0.19, 0.075], {
      round: 0.02,
      rotate: [0.1, 0, 0.1],
    })
    .build();
  body.add(scarf);

  const limb = (color: string, top: number, bottom: number, length: number, z: number) => {
    const part = new Model()
      .lathe(
        color,
        [
          [0, top * 0.95],
          [top * 0.7, top * 0.68],
          [top, 0],
          [mix(top, bottom, 0.6), -length * 0.6],
          [bottom, -length],
          [bottom * 0.7, -length - bottom * 0.7],
          [0, -length - bottom],
        ].reverse() as [number, number][],
        [0, 0, 0],
      )
      .build();
    part.position.z = z;
    root.add(part);
    return part;
  };

  const shoe = (z: number) => {
    const part = new Model()
      .box(paint.white, [0.235, 0.085, 0.115], [0.045, -0.055, 0], { round: 0.04 })
      .box(paint.white, [0.12, 0.09, 0.105], [-0.005, -0.03, 0], { round: 0.04 })
      .box(paint.oak, [0.24, 0.032, 0.118], [0.045, -0.075, 0], { round: 0.014 })
      .build();
    part.position.z = z;
    root.add(part);
    return part;
  };

  const legs = [0.082, -0.082].map((z) => ({
    z,
    thigh: limb(paint.denim, 0.092, 0.075, THIGH, z),
    shin: limb(paint.denim, 0.074, 0.062, SHIN - 0.045, z),
    foot: shoe(z),
  }));
  const pelvis = new Model()
    .ball(paint.denim, 0.15, [0, 0, 0], { scale: [0.94, 0.72, 1.1] })
    .build();
  root.add(pelvis);

  const arms = [0.205, -0.205].map((z) => {
    const upper = limb(paint.skin, 0.045, 0.043, UPPER_ARM, z);
    upper.add(
      new Model()
        .turned(paint.polo, [0.072, 0.074, 0.19], [0, -0.17, 0], { edge: 0.03 })
        .ball(paint.polo, 0.074, [0, 0.012, 0])
        .ring(paint.poloDark, 0.068, 0.0085, [0, -0.16, 0], { rotate: [Math.PI / 2, 0, 0] })
        .build(),
    );
    const lower = limb(paint.skin, 0.043, 0.036, FOREARM - 0.03, z);
    lower.add(
      new Model().ball(paint.skin, 0.052, [0, -FOREARM, 0], { scale: [1, 1.1, 0.8] }).build(),
    );
    return { upper, lower, z };
  });

  // Built around the fist, which closes on the handle, so that it can be kept level from there
  const mug = new Model()
    .turned(paint.white, [0.066, 0.058, 0.135], [0.112, -0.062, 0], { edge: 0.012 })
    .turned(paint.walnut, [0.054, 0.054, 0.01], [0.112, 0.066, 0])
    .ring(paint.white, 0.046, 0.012, [0.036, 0.004, 0], { scale: [1, 1.4, 1] })
    .build();
  mug.position.y = -FOREARM;
  arms[1].lower.add(mug);

  const leg = (
    phase: number,
    { gait, run, ride }: Stride,
    hip: Point,
    stand: number,
    part: (typeof legs)[0],
  ) => {
    // When the bicycle stops, the foot on our side goes down to hold it up
    const down = part === legs[0] ? 1 - gait : 0;
    const at = ((phase % 1) + 1) % 1;
    const reach = mix(0.27, 0.43, run);
    const swinging = at > 0.5;
    const q = swinging ? (at - 0.5) * 2 : at * 2;

    // On the ground the foot goes back exactly as fast as the world does, so it never slides
    const x = swinging
      ? mix(-reach, reach, (1 - Math.cos(Math.PI * q)) / 2)
      : mix(reach, -reach, q);
    const lift = swinging
      ? Math.sin(Math.PI * q) * mix(0.09, 0.26, run) + (1 - q) * 0.06
      : Math.max(0, q - 0.75) * 0.24;
    const tilt = swinging
      ? mix(-0.6, 0.28, q)
      : q < 0.2
        ? mix(0.28, 0, q * 5)
        : -Math.max(0, q - 0.75) * 2.4;

    const [px, py] = crankAt(phase);
    const pedal: Point = [px - 0.02, py + ANKLE + 0.02];
    const ankle: Point = [
      mix(mix(stand, x, gait), mix(pedal[0], 0.04, down), ride),
      mix(ANKLE + lift * gait, mix(pedal[1], ANKLE, down), ride),
    ];
    const knee = joint(hip, ankle, THIGH, SHIN, 1);
    bone(part.thigh, hip, knee);
    bone(part.shin, knee, ankle);
    part.foot.position.set(ankle[0], ankle[1], 0);
    part.foot.rotation.z = tilt * gait * (1 - ride);
    // Out to the side, clear of the pedal
    const aside = down * ride * 0.16;
    part.thigh.rotation.x = part.shin.rotation.x = -aside;
    part.shin.position.z = part.z + (hip[1] - knee[1]) * aside;
    part.foot.position.z = part.z + (hip[1] - ankle[1]) * aside;
  };

  const arm = (
    phase: number,
    { gait, run, push, ride }: Stride,
    shoulder: Point,
    { upper, lower }: (typeof arms)[0],
    raised: number,
  ) => {
    const swing = Math.cos(phase * 2 * Math.PI) * gait;
    const angle = 0.06 + swing * mix(0.44, 0.82, run);
    const bend = mix(0.2, 0.55, gait) + run * gait * 0.9 + swing * 0.22;
    const free = (a: number, [x, y]: Point, length: number): Point => [
      x + Math.sin(a) * length,
      y - Math.cos(a) * length,
    ];
    const freeHand = free(angle + bend, free(angle, shoulder, UPPER_ARM), FOREARM);
    const held: Point = [
      mix(shoulder[0] + mix(0.33, 0.25, raised), GRIP[0], ride),
      mix(shoulder[1] - mix(0.24, 0.12, raised), GRIP[1], ride),
    ];
    const hold = Math.max(push, raised, ride);
    const hand: Point = [mix(freeHand[0], held[0], hold), mix(freeHand[1], held[1], hold)];
    const elbow = joint(shoulder, hand, UPPER_ARM, FOREARM, -1);
    bone(upper, shoulder, elbow);
    bone(lower, elbow, hand);
  };

  const pose = (stride: Stride, cup: number) => {
    const { phase, gait, run, ride } = stride;
    // Highest when one leg passes under him, lowest with both feet on the ground
    const bob = -Math.cos(phase * 4 * Math.PI) * mix(0.016, 0.05, run) * gait;
    const hip: Point = [0, mix(HIP + bob - 0.03 * gait, SEAT, ride)];
    const lean = -mix(0.03 * gait + 0.16 * run * gait, 0.14 + 0.1 * run, ride);

    body.position.set(0, hip[1], 0);
    body.rotation.z = lean;
    body.rotation.y = Math.cos(phase * 2 * Math.PI) * 0.12 * gait * (1 - ride);
    head.rotation.y = winterHead.rotation.y = -body.rotation.y;
    head.rotation.z = winterHead.rotation.z = -lean * 0.7;
    pelvis.position.set(0, hip[1], 0);

    leg(phase, stride, hip, 0.03, legs[0]);
    leg(phase + 0.5, stride, hip, -0.03, legs[1]);
    const shoulder: Point = [-Math.sin(lean) * SHOULDER, hip[1] + Math.cos(lean) * SHOULDER - 0.03];
    arm(phase + 0.5, stride, shoulder, arms[0], 0);
    arm(phase, stride, shoulder, arms[1], cup);
    // Steam-pressed or not, a cup stays level
    mug.rotation.z = -arms[1].lower.rotation.z;
    mug.visible = cup > 0.5;
  };

  const dress = (wears: { backpack: boolean; bag: boolean; winter: boolean }) => {
    pack.visible = wears.backpack;
    bag.visible = wears.bag;
    scarf.visible = winterHead.visible = wears.winter;
    head.visible = !wears.winter;
  };

  // Turned towards the reader a little when he walks, a little more when he stands
  // On wheels he goes straight along the road, and only his head turns
  const face = (direction: number, gait: number, wheels: number) => {
    const open = mix(mix(0.85, 0.42, ramp(gait, 0, 1)), 0, wheels);
    root.rotation.y = mix(-(Math.PI - open), -open, (direction + 1) / 2);
    head.rotation.y -= direction * wheels * 0.42;
  };

  return { object: root, pose, dress, face };
};

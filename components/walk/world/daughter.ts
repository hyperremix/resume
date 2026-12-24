import { Group, Object3D, Vector3 } from 'three';
import {
  about,
  createArm,
  createLeg,
  createSkeleton,
  loadModel,
  Offered,
  Stride,
  vector,
  X,
  Y,
  Z,
} from './figure';
import { clamp, mix, ramp } from './kit';
import { ground, PRAM, PRAM_STATION, pramAt, SPACING, TCHIBO_STATION } from './rides';

export type Daughter = Awaited<ReturnType<typeof createDaughter>>;

type Way = {
  at: number;
  // Which way her father walks, from -1 to 1, and turns her when she is by his side
  heading: number;
  bearing: number;
  gait: number;
  run: number;
};

// Her size, and that of her head on top of it, when her father starts to push the pram, when she
// climbs out of it, and today. The model is a metre tall.
const AGES = [
  { at: PRAM_STATION + PRAM[0], size: 0.56, head: 1.36 },
  { at: PRAM_STATION + 0.26, size: 0.86, head: 1.12 },
  { at: TCHIBO_STATION, size: 1.04, head: 1 },
];
const CLIMBS = [0.2, 0.3];
// Where she sits in the pram, and how high
const SEAT = [0.71, 0.61];
// With her knees up: how far everything is turned forwards from standing
const SEATED = { groin: 1, thigh: 2, knee: 1.1, shin: 0.25, foot: 0.7, toe: 0.7 };
// Next to him: how far away, and how far around from straight ahead, with the pram there and without
const BESIDE = { far: 0.54, around: [1.35, 0.55] };
// Her legs and arms next to his
const [LEGS, ARMS] = [0.52, 0.56];

const grown = (at: number) => {
  const next = clamp(
    AGES.findIndex((age) => age.at > at),
    1,
    AGES.length - 1,
  );
  const [from, to] = at > AGES[2].at ? [AGES[1], AGES[2]] : [AGES[next - 1], AGES[next]];
  const t = clamp((at - from.at) / (to.at - from.at));
  return { size: mix(from.size, to.size, t), head: mix(from.head, to.head, t) };
};

export const createDaughter = async (file: ArrayBuffer) => {
  const model = await loadModel(file);
  const root = new Group();
  root.add(model);

  const skeleton = createSkeleton(model);
  const { turn, turnOf } = skeleton;
  const hips = skeleton.root.position.y;
  const legs = [createLeg(skeleton, 1, LEGS), createLeg(skeleton, -1, LEGS)];
  const arms = [createArm(skeleton, 1, ARMS), createArm(skeleton, -1, ARMS)];
  const skull = model.getObjectByName('head')!;
  const tails = ['tailR', 'tailL'].map((name) => model.getObjectByName(name)!);

  let phase = 0;
  const last = new Vector3();
  let pose = { gait: 0, run: 0, sits: 0, slope: () => 0 } as Pick<
    Stride,
    'gait' | 'run' | 'slope'
  > & {
    sits: number;
  };
  // How firmly she holds his right hand and his left
  let holds = [0, 0];

  // Puts her in the pram or next to her father, without her arms: they wait for his
  const place = (father: Object3D, { at, heading, bearing, gait, run }: Way) => {
    const t = at - PRAM_STATION;
    const out = ramp(t, CLIMBS[0], CLIMBS[1]);
    const { size, head } = grown(at);
    root.scale.setScalar(size);
    skull.scale.setScalar(head);
    // Her hair needs time as well
    for (const tail of tails) tail.scale.setScalar(ramp(size, 0.3, 1));

    const pram = pramAt(at, father.rotation.y);
    const seat = vector(SEAT[0], SEAT[1] - hips * size, 0)
      .applyAxisAngle(Y, pram.turn)
      .add(vector(pram.x + PRAM_STATION * SPACING, pram.y, pram.z));
    const free = ramp(t, PRAM[1], PRAM[1] + 0.06);
    const around = heading * mix(BESIDE.around[0], BESIDE.around[1], free);
    const beside = vector(Math.cos(around) * BESIDE.far, 0, Math.sin(around) * BESIDE.far)
      .applyAxisAngle(Y, father.rotation.y)
      .add(father.position);
    beside.y = ground(beside.x / SPACING, beside.z);
    root.position.lerpVectors(seat, beside, out);
    root.position.y += Math.sin(out * Math.PI) * 0.45;
    // In the pram she looks at him and a little to the reader
    root.rotation.y = mix(pram.turn - Math.PI + 0.5, father.rotation.y, out);

    phase += root.position.distanceTo(last) / (mix(1.2, 2.2, run) * LEGS * size);
    last.copy(root.position);
    const goes = bearing + (heading < 0 ? Math.PI : 0);
    const { x, z } = root.position;
    const slope = (ahead: number) => {
      const way = ahead * size;
      const there = ground((x + Math.cos(goes) * way) / SPACING, z - Math.sin(goes) * way);
      return (there - ground(x / SPACING, z)) / size;
    };
    pose = { gait: gait * ramp(out, 0.9, 1), run, sits: 1 - out, slope };

    const takes = ramp(t, PRAM[1] + 0.015, PRAM[1] + 0.05);
    holds = [heading, -heading].map((side) => takes * ramp(side, 0.3, 0.8));
    stand();
  };

  const stand = () => {
    const { gait, sits } = pose;
    const beat = Math.cos(phase * 2 * Math.PI) * gait;
    const bob = -Math.cos(phase * 4 * Math.PI) * 0.012 * gait;
    skeleton.root.position.set(0, hips - 0.003 + bob - 0.012 * gait, 0);
    const upright = (yaw: number, back: number) => about(Y, yaw).multiply(about(Z, back * sits));
    turn('hips', upright(beat * 0.1, 0.1));
    turn('spine', upright(0, 0.2));
    turn('chest', upright(-beat * 0.08, 0.2));
    turn('neck', upright(0, 0.1).multiply(about(Z, 0.04)));
    const head = upright(0, 0).multiply(about(Z, 0.1));
    turn('head', head);
    // Her pigtails bounce with every step
    for (const [name, side] of [
      ['tailR', 1],
      ['tailL', -1],
    ] as const) {
      const swing = Math.sin(phase * 4 * Math.PI) * 0.14 * gait;
      turn(name, head.clone().multiply(about(X, side * (swing - 0.05 * gait))));
    }
    const stride = { ...pose, phase, push: 0, ride: 0 };
    legs[0](phase, stride);
    legs[1](phase + 0.5, stride);
    for (const side of ['R', 'L']) {
      for (const [part, forwards] of Object.entries(SEATED)) {
        turn(`${part}${side}`, turnOf(`${part}${side}`).clone().slerp(about(Z, forwards), sits));
      }
    }
  };

  // What her father needs to know to take her hand. On his right that is her left one.
  const offers = (father: Object3D) =>
    [1, 0].map((arm, i): Offered => {
      father.updateMatrixWorld();
      root.updateMatrixWorld();
      const shoulder = skeleton.spotOf(arm ? 'upperL' : 'upperR');
      return {
        shoulder: father.worldToLocal(root.localToWorld(shoulder)),
        reach: arms[arm].reach * root.scale.x,
        weight: holds[i],
      };
    }) as [Offered, Offered];

  const hold = (father: Object3D, held: readonly [Vector3, Vector3]) => {
    const stride = { ...pose, phase, push: 0, ride: 0 };
    // On her blanket, as long as she sits
    const lap = (side: number) => vector(0.17, hips + 0.1, side * 0.07);
    [1, 0].forEach((arm, i) => {
      const taken = {
        at: root.worldToLocal(father.localToWorld(held[i].clone())),
        weight: holds[i],
      };
      const resting = { at: lap(arm ? -1 : 1), weight: pose.sits };
      arms[arm].pose(phase + (arm ? 0 : 0.5), stride, 0, pose.sits > 0 ? resting : taken);
    });
    skeleton.apply();
  };

  return { object: root, place, offers, hold };
};

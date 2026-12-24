import { Group, Matrix4, Mesh, Object3D, Quaternion, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { crankAt, GRIP, SEAT } from './bicycle';
import { clamp, mix, Model, ramp, Triple } from './kit';
import { paint } from './palette';
import { HANDLE } from './rides';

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
  // How much higher than under him the road is, some way in front of him
  slope: (ahead: number) => number;
};

export type Figure = Awaited<ReturnType<typeof createFigure>>;

// Somebody who may take his hand on that side, in his own axes: where the shoulder is, how far
// from it the arm goes, and 1 while they hold on to each other
export type Offered = { shoulder: Vector3; reach: number; weight: number };

// Behind the ankle, where a step begins, and the middle of a closed fist: from the wrist to the
// fingers and out of the palm
const HEEL = -0.05;
const FIST = [0.088, 0.03];
// From his shoulder to where his hand hangs when somebody holds it
const HANGS: Triple = [0.1, -0.6, 0.14];
const MUG = { radius: 0.043, height: 0.1, handle: 0.026 };

// How far the joints of the fingers are closed, and those of the thumb: first to the palm, then
// around whatever the hand holds
const HANDS = {
  loose: { fingers: [0.35, 0.45, 0.25], thumb: [0.25, 0, 0] },
  running: { fingers: [0.9, 1.2, 0.7], thumb: [0.7, 0.3, 0.3] },
  bar: { fingers: [1.05, 1.2, 0.75], thumb: [0.8, 0.65, 0.65] },
  mug: { fingers: [1, 1.45, 0.9], thumb: [0.55, 0.3, 0.3] },
  held: { fingers: [0.75, 0.8, 0.45], thumb: [0.7, 0.4, 0.4] },
};
type Hand = (typeof HANDS)[keyof typeof HANDS];

export const X = new Vector3(1, 0, 0);
export const Y = new Vector3(0, 1, 0);
export const Z = new Vector3(0, 0, 1);
export const vector = (...at: Triple) => new Vector3(...at);
export const about = (axis: Vector3, angle: number) =>
  new Quaternion().setFromAxisAngle(axis, angle);

// The turn that points x along `along` and y as close to `beside` as it goes
const frame = (along: Vector3, beside: Vector3) => {
  const x = along.clone().normalize();
  const z = x.clone().cross(beside).normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, z.clone().cross(x), z));
};

// The part of a turn that goes around `axis`
const twist = (turn: Quaternion, axis: Vector3) => {
  const along = axis.dot(vector(turn.x, turn.y, turn.z));
  return new Quaternion(axis.x * along, axis.y * along, axis.z * along, turn.w).normalize();
};

const lerpHand = (a: Hand, b: Hand, t: number): Hand => ({
  fingers: a.fingers.map((angle, i) => mix(angle, b.fingers[i], t)),
  thumb: a.thumb.map((angle, i) => mix(angle, b.thumb[i], t)),
});

// His bones were modelled without a turn of their own, in the axes of this world: he faces x, y is
// up and his right hand is at z. All turns below are away from that pose and seen from outside.
export const createSkeleton = (model: Object3D) => {
  const bones = new Map<string, Object3D>();
  const rest = new Map<string, Vector3>();
  model.updateMatrixWorld(true);
  const collect = (bone: Object3D) => {
    bones.set(bone.name, bone);
    rest.set(bone.name, bone.getWorldPosition(vector(0, 0, 0)));
    bone.children.forEach(collect);
  };
  const root = model.getObjectByName('hips')!;
  collect(root);

  const turns = new Map<string, Quaternion>();
  const above = (name: string) => bones.get(name)!.parent!.name;
  // Whatever is not turned itself goes with the bone above it
  const turnOf = (name: string): Quaternion =>
    turns.get(name) ?? (name === 'hips' ? new Quaternion() : turnOf(above(name)));
  const spotOf = (name: string): Vector3 => {
    if (name === 'hips') return root.position.clone();
    const parent = above(name);
    const offset = bones.get(name)!.position.clone();
    return offset.applyQuaternion(turnOf(parent)).add(spotOf(parent));
  };

  return {
    root,
    turn: (name: string, turn: Quaternion) => turns.set(name, turn),
    turnOf,
    spotOf,
    between: (from: string, to: string) => rest.get(to)!.clone().sub(rest.get(from)!),
    apply: () => {
      for (const [name, bone] of bones) {
        const turn = turns.get(name);
        if (!turn) continue;
        bone.quaternion.copy(turn);
        if (name !== 'hips') bone.quaternion.premultiply(turnOf(above(name)).clone().invert());
      }
    },
    // Fingers bend from wherever the hand is
    bend: (name: string, turn: Quaternion) => bones.get(name)!.quaternion.copy(turn),
  };
};
type Skeleton = ReturnType<typeof createSkeleton>;

// Two bones and the joint between them, which points to `bends`
const createLimb = (
  { between, turn, turnOf, spotOf }: Skeleton,
  [top, middle, end]: [string, string, string],
  [topHalf, middleHalf]: [string, string],
  bends: Vector3,
) => {
  const [upper, lower] = [between(top, middle), between(middle, end)];
  const [long, short] = [upper.length(), lower.length()];
  const hinge = (along: Vector3, towards: Vector3) => towards.clone().cross(along).normalize();
  const still = [upper, lower].map((bone) => frame(bone, hinge(bone, bends)).invert());

  return {
    lengths: [long, short],
    reach: (to: Vector3, towards: Vector3) => {
      const from = spotOf(top);
      const line = to.clone().sub(from);
      const distance = Math.min(line.length(), long + short - 0.0005);
      line.normalize();
      const along = (long ** 2 - short ** 2 + distance ** 2) / (2 * distance);
      const out = Math.sqrt(Math.max(0, long ** 2 - along ** 2));
      const side = towards.clone().addScaledVector(line, -towards.dot(line)).normalize();
      const joint = line.clone().multiplyScalar(along).addScaledVector(side, out);
      const axis = hinge(line, side);
      turn(top, frame(joint, axis).multiply(still[0]));
      turn(middle, frame(line.multiplyScalar(distance).sub(joint), axis).multiply(still[1]));
      // The skin of a joint follows half way between its two bones
      const before = turnOf(topHalf.startsWith('groin') ? 'hips' : `clavicle${top.at(-1)}`);
      turn(topHalf, before.clone().slerp(turnOf(top), 0.5));
      turn(middleHalf, turnOf(top).clone().slerp(turnOf(middle), 0.5));
    },
  };
};

// `size` is for legs that are shorter than his
export const createLeg = (skeleton: Skeleton, side: 1 | -1, size = 1) => {
  const name = (bone: string) => `${bone}${side > 0 ? 'R' : 'L'}`;
  const { turn, spotOf, between } = skeleton;
  const limb = createLimb(
    skeleton,
    [name('thigh'), name('shin'), name('foot')],
    [name('groin'), name('knee')],
    X,
  );
  const ankle = spotOf(name('foot')).y;
  const ball = between(name('foot'), name('toe')).x;

  // Where the ankle goes when the foot rolls over a spot on its sole, `at` in front of the ankle
  const roll = (at: number, tilt: number): [number, number] => [
    at - at * Math.cos(tilt) - ankle * Math.sin(tilt),
    ankle * Math.cos(tilt) - at * Math.sin(tilt),
  ];

  return (phase: number, { gait, run, ride, slope }: Stride) => {
    // When the bicycle stops, the foot on our side goes down to hold it up
    const down = side > 0 ? 1 - gait : 0;
    const at = ((phase % 1) + 1) % 1;
    const reach = mix(0.3, 0.43, run) * size;
    const swinging = at > 0.5;
    const q = swinging ? (at - 0.5) * 2 : at * 2;

    // On the ground the foot goes back exactly as fast as the world does, so it never slides
    const x = swinging
      ? mix(-reach, reach, (1 - Math.cos(Math.PI * q)) / 2)
      : mix(reach, -reach, q);
    const lift = swinging ? Math.sin(Math.PI * q) * mix(0.05, 0.24, run) * size : 0;
    const tilt = swinging
      ? mix(-0.6, 0.28, q)
      : q < 0.2
        ? mix(0.28, 0, q * 5)
        : -Math.max(0, q - 0.75) * 2.4;
    const [rolledX, rolledY] = roll(tilt > 0 ? HEEL * size : ball, tilt);

    // The ball of the foot is on the pedal, and the heel comes up behind it
    const [px, py] = crankAt(phase);
    const pedalling = -0.18 + 0.14 * Math.sin(phase * 2 * Math.PI);
    const [pedalX, pedalY] = roll(ball, pedalling);
    const [tiptoeX, tiptoeY] = roll(ball, -0.35);

    limb.reach(
      vector(
        mix(
          mix(side * 0.03 * size, x + rolledX, gait),
          mix(px - ball + pedalX, 0.05 + tiptoeX, down),
          ride,
        ),
        mix(
          mix(ankle, slope(x) + lift + rolledY, gait),
          mix(py + 0.012 + pedalY, tiptoeY, down),
          ride,
        ),
        side * (mix(0.105, 0.09, gait) * size + down * ride * 0.13),
      ),
      vector(1, 0, side * mix(0.1, 0.16, ride)),
    );

    const outwards = about(Y, -side * mix(0.16, 0.06, Math.max(gait, ride)));
    const pitch = mix(tilt * gait, mix(pedalling, -0.35, down), ride);
    // Only the heel comes up at first: the toes stay on the ground
    const flat = mix(swinging ? 1 - clamp(q * 4) : 1, down, ride);
    turn(name('foot'), outwards.clone().multiply(about(Z, pitch)));
    turn(name('toe'), outwards.multiply(about(Z, mix(pitch, Math.max(0, pitch), flat))));
  };
};

export const createArm = (skeleton: Skeleton, side: 1 | -1, size = 1) => {
  const name = (bone: string) => `${bone}${side > 0 ? 'R' : 'L'}`;
  const { turn, turnOf, spotOf, between, bend } = skeleton;
  const limb = createLimb(
    skeleton,
    [name('upper'), name('fore'), name('hand')],
    [name('shoulder'), name('elbow')],
    vector(-1, 0, 0),
  );
  const [upper, lower] = limb.lengths;
  const forearm = between(name('fore'), name('hand')).normalize();

  // The hand as it was modelled: where the fingers point, where the thumb is, and the palm
  const fingers = between(name('hand'), name('finger3-1')).normalize();
  const thumbwards = between(name('finger5-1'), name('finger2-1'));
  thumbwards.addScaledVector(fingers, -thumbwards.dot(fingers)).normalize();
  const palmOf = (along: Vector3, thumb: Vector3) =>
    along.clone().cross(thumb).multiplyScalar(-side).normalize();
  const palm = palmOf(fingers, thumbwards);
  const still = frame(fingers, thumbwards).invert();

  const closing = thumbwards.clone().multiplyScalar(side);
  // He was modelled with his fingers spread
  const together = [2, 3, 4, 5].map((finger) => {
    const along = between(name(`finger${finger}-1`), name(`finger${finger}-3`));
    along.addScaledVector(palm, -along.dot(palm)).normalize();
    return new Quaternion().slerp(new Quaternion().setFromUnitVectors(along, fingers), 0.75);
  });
  const thumb = between(name('finger1-1'), name('finger1-3')).normalize();
  const opposing = thumb.clone().cross(palm.clone().addScaledVector(thumbwards, -0.55)).normalize();

  // The wrist of a fist that is closed around `at`
  const holding = (at: Vector3, along: Vector3, thumbSide: Vector3) => ({
    wrist: at
      .clone()
      .addScaledVector(along, -FIST[0] * size)
      .addScaledVector(palmOf(along, thumbSide), -FIST[1] * size),
    turn: frame(along, thumbSide).multiply(still),
  });
  const onBar = ([x, y]: readonly [number, number], z: number, slope: number) =>
    holding(
      vector(x, y, side * z),
      vector(Math.cos(slope), Math.sin(slope), 0),
      vector(0, 0, -side),
    );

  // `taken` is the spot where somebody holds this hand
  const pose = (
    phase: number,
    { gait, run, push, ride }: Stride,
    cup = 0,
    taken?: { at: Vector3; weight: number },
  ) => {
    const shoulder = spotOf(name('upper'));
    const swing = Math.cos(phase * 2 * Math.PI) * gait;
    const angle = 0.02 + swing * mix(0.4, 0.6, run) - run * gait * 0.18;
    const elbow = angle + mix(0.22, 0.4, gait) + run * gait * 1.1 + swing * mix(0.2, 0.1, run);
    const hangs = (a: number, aside: number, length: number) =>
      vector(Math.sin(a), -Math.cos(a), side * aside)
        .normalize()
        .multiplyScalar(length);
    const wrist = shoulder
      .clone()
      .add(hangs(angle, 0.19, upper))
      .add(hangs(elbow, mix(0.06, -0.12, gait * (0.4 + run)), lower));
    const elbowOut = vector(-1, 0, side * 0.3);

    const bars = [
      { ...onBar(HANDLE, 0.15, -0.35), held: push },
      { ...onBar(GRIP, 0.205, -0.45), held: ride },
    ];
    for (const bar of bars) {
      wrist.lerp(bar.wrist, bar.held);
      elbowOut.lerp(vector(-0.7, -0.5, side * 0.7), bar.held);
    }
    // In front of his chest, the handle upright in his fist
    const mug = vector(0.27, -0.13, side * 0.05).add(shoulder);
    const towardsMug = vector(0.86, 0.06, -side * 0.5).normalize();
    const drinking = holding(mug, towardsMug, Y);
    wrist.lerp(drinking.wrist, cup);
    elbowOut.lerp(vector(-0.5, -0.8, side * 0.45), cup);

    // The fingers go on where the arm points, up or down
    const pulled = taken?.at.clone().sub(shoulder).normalize() ?? X;
    const held =
      taken && holding(taken.at, pulled, vector(1, 0, 0).addScaledVector(pulled, -pulled.x));
    if (taken && held) {
      wrist.lerp(held.wrist, taken.weight);
      elbowOut.lerp(vector(-0.6, -0.2, side * 0.6), taken.weight);
    }

    limb.reach(wrist, elbowOut);

    const hand = turnOf(name('fore')).clone();
    for (const bar of bars) hand.slerp(bar.turn, bar.held);
    hand.slerp(drinking.turn, cup);
    if (taken && held) hand.slerp(held.turn, taken.weight);
    turn(name('hand'), hand);
    // The forearm turns with the hand, the more the closer to the wrist
    const along = turnOf(name('fore')).clone();
    const wristTurn = twist(along.clone().invert().multiply(hand), forearm);
    turn(name('twist'), along.multiply(new Quaternion().slerp(wristTurn, 0.5)));

    const empty = lerpHand(HANDS.loose, HANDS.running, run * gait);
    const busy = lerpHand(lerpHand(empty, HANDS.bar, Math.max(push, ride)), HANDS.mug, cup);
    const closed = lerpHand(busy, HANDS.held, taken?.weight ?? 0);
    closed.fingers.forEach((angle, joint) => {
      together.forEach((beside, i) => {
        const curl = about(closing, angle);
        bend(name(`finger${i + 2}-${joint + 1}`), joint ? curl : curl.multiply(beside));
      });
    });
    closed.thumb.forEach((angle, joint) => {
      bend(name(`finger1-${joint + 1}`), joint ? about(closing, -angle) : about(opposing, angle));
    });
    return { mug, palm: palmOf(towardsMug, Y) };
  };

  return { pose, reach: upper + lower + FIST[0] * size };
};

export const loadModel = async (file: ArrayBuffer) => {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene: model } = await loader.parseAsync(file, '');
  model.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    part.castShadow = part.receiveShadow = true;
    // Always on the screen when it counts, and the bones take the skin out of the box it was modelled in
    part.frustumCulled = false;
  });
  return model;
};

export const createFigure = async (file: ArrayBuffer) => {
  const model = await loadModel(file);
  const root = new Group();
  root.add(model);
  const worn = (name: string) => model.getObjectByName(name)!;

  const skeleton = createSkeleton(model);
  const hipHeight = skeleton.root.position.y;
  const [rightLeg, leftLeg] = [createLeg(skeleton, 1), createLeg(skeleton, -1)];
  const [rightArm, leftArm] = [createArm(skeleton, 1), createArm(skeleton, -1)];

  // The handle is at 0, so that it can be put in his fist
  const { radius, height, handle } = MUG;
  const middle = radius + handle;
  const mug = new Model()
    .turned(paint.white, [radius, radius * 0.9, height], [middle, -height / 2, 0], { edge: 0.008 })
    .turned(paint.walnut, [radius * 0.84, radius * 0.84, 0.006], [middle, height / 2 - 0.004, 0])
    .ring(paint.white, handle, 0.0065, [handle * 0.7, 0, 0], { scale: [1, 1.25, 1] })
    .build();
  root.add(mug);

  // Which way only his head is turned
  let glance = new Quaternion();

  // Where both of them can reach, as close as possible to where his hand would hang
  const meet = (side: 1 | -1, swing: number, { shoulder, reach }: Offered) => {
    const own = skeleton.spotOf(side > 0 ? 'upperR' : 'upperL');
    const [ahead, down, out] = HANGS;
    const at = vector(ahead + swing * 0.06, down, side * out).add(own);
    const within = (centre: Vector3, far: number) => {
      const way = at.clone().sub(centre);
      if (way.length() > far) at.copy(centre).addScaledVector(way.normalize(), far);
    };
    for (let i = 0; i < 4; i++) {
      within(shoulder, reach * 0.98);
      within(own, rightArm.reach * 0.98);
    }
    return at;
  };

  // `cup` is 1 when he has coffee, `offered` are the hands to hold: on his right and on his left.
  // Returns where he holds them.
  const pose = (stride: Stride, cup: number, offered: [Offered, Offered]) => {
    const { phase, gait, run, ride, slope } = stride;
    const beat = Math.cos(phase * 2 * Math.PI) * gait * (1 - ride);
    // Highest when one leg passes under him, lowest with both feet on the ground
    const bob = -Math.cos(phase * 4 * Math.PI) * mix(0.016, 0.045, run) * gait;
    // He bends his knees for the foot that is lower down
    const dip = Math.max(0, -slope(0.3), -slope(-0.3)) * 0.4;
    const lean = -mix(0.03 * gait + 0.16 * run * gait, 0.16 + 0.1 * run, ride);
    skeleton.root.position.set(
      0,
      mix(hipHeight - 0.004 + bob - (mix(0.024, 0.055, run) + dip) * gait, SEAT, ride),
      // His weight goes to the leg he stands on
      Math.sin(phase * 2 * Math.PI) * 0.012 * gait * (1 - ride),
    );

    // The hips go with the leg in front, the shoulders with the arm
    // For a small hand he bends down a little to that side
    const [right, left] = offered.map(({ weight }) => weight);
    const low = offered.map(({ shoulder, reach, weight }) => {
      return weight * clamp((0.95 - shoulder.y - reach) * 1.2, 0, 0.3);
    });
    const upright = (yaw: number, tilt: number) =>
      about(Y, yaw)
        .multiply(about(X, (low[0] - low[1]) * (1.1 - tilt * 0.4)))
        .multiply(about(Z, lean * tilt));
    skeleton.turn('hips', upright(beat * 0.08, 0.6));
    skeleton.turn('spine', upright(beat * 0.01, 0.9));
    skeleton.turn('chest', upright(-beat * mix(0.07, 0.14, run), 1.1));
    // He looks up a little, to the reader
    skeleton.turn('neck', upright(0, 0.8).multiply(about(Z, 0.04)));
    skeleton.turn('head', upright(0, 0.25).multiply(about(Z, 0.11)));

    rightLeg(phase, stride);
    leftLeg(phase + 0.5, stride);
    const held = [meet(1, -beat, offered[0]), meet(-1, beat, offered[1])] as const;
    // The coffee is in the hand that nobody holds
    const other = ramp(left, 0.2, 0.8);
    const inRight = rightArm.pose(phase + 0.5, stride, cup * other, { at: held[0], weight: right });
    const inLeft = leftArm.pose(phase, stride, cup * (1 - other), { at: held[1], weight: left });
    skeleton.apply();
    for (const part of ['neck', 'head']) worn(part).quaternion.multiply(glance);

    // Steam-pressed or not, a cup stays level
    mug.visible = cup > 0.5;
    mug.position.lerpVectors(inLeft.mug, inRight.mug, other);
    const palm = inLeft.palm.lerp(inRight.palm, other);
    mug.rotation.y = Math.atan2(-palm.z, palm.x);
    return held;
  };

  const dress = (wears: { backpack: boolean; bag: boolean; winter: boolean }) => {
    worn('backpack').visible = wears.backpack;
    worn('bag').visible = wears.bag;
    worn('winter').visible = wears.winter;
    // A beanie flattens the hair
    worn('hair').visible = !wears.winter;
  };

  // Turned towards the reader a little when he walks, a little more when he stands
  // On wheels he goes straight along the road, and only his head turns
  const face = (direction: number, gait: number, wheels: number, bearing: number) => {
    const open = mix(mix(0.85, 0.42, ramp(gait, 0, 1)), 0, wheels);
    root.rotation.y = mix(-(Math.PI - open), -open, (direction + 1) / 2) + bearing * gait;
    glance = about(Y, -direction * wheels * 0.25);
  };

  return { object: root, pose, dress, face };
};

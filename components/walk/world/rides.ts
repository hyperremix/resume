import { clamp, mix, ramp } from './kit';

// Metres from one station to the next. The text on the page moves at the same pace.
export const SPACING = 10;

type Stretch = readonly [number, number];

// Stretches of the walk, in stations from the one they belong to, where he does not just walk
export const BICYCLE: Stretch = [-0.45, 0.42];
export const FERRY: Stretch = [-0.15, 0.4];
export const PRAM: Stretch = [-0.16, 0.36];
export const VAN: Stretch = [-0.14, 0.42];

// The handle of the pram, in front of his feet and above the road
export const HANDLE = [0.31, 0.94] as const;

// How far the ferry reaches behind and in front of him, and the water it needs for that
export const STERN = 1.75;
export const BOW = 2.6;
export const SEA = [FERRY[0] * SPACING - STERN, FERRY[1] * SPACING + BOW] as const;

const GANGWAY = 0.1;
export const DECK = 0.5;
export const VAN_FLOOR = 0.14;

export const BICYCLE_STATION = 1;
export const FERRY_STATION = 5;
export const PRAM_STATION = 13;
export const VAN_STATION = 14;
export const TCHIBO_STATION = 15;

const within = (t: number, [from, to]: Stretch) => t > from && t < to;

// The track is this wide on either side of its middle, and lies this high on the ground
const TRACK = { half: 0.67, height: 0.1 };

// On board he keeps to the side of the ferry that is next to the reader, clear of the saloon
export const FERRY_SIDE = 0.38;
// Beside the van there has to be room for its doors, which open outwards before they slide
const VAN_SIDE = 1.25;
const VAN_INSIDE = -0.1;

// His way around whatever stands on the track: from station to station, metres towards the reader
const WAY: [number, number][] = [
  [FERRY_STATION + SEA[0] / SPACING - 0.22, 0],
  [FERRY_STATION + SEA[0] / SPACING - GANGWAY, FERRY_SIDE],
  [FERRY_STATION + SEA[1] / SPACING + GANGWAY, FERRY_SIDE],
  [FERRY_STATION + SEA[1] / SPACING + 0.22, 0],
  // Along the van from behind, in at its doors, out again and around its nose
  [VAN_STATION + VAN[0] - 0.35, 0],
  [VAN_STATION + VAN[0] - 0.21, VAN_SIDE],
  [VAN_STATION + VAN[0] - 0.06, VAN_SIDE],
  [VAN_STATION + VAN[0], VAN_INSIDE],
  [VAN_STATION + VAN[1], VAN_INSIDE],
  [VAN_STATION + VAN[1] + 0.06, VAN_SIDE],
  [VAN_STATION + VAN[1] + 0.235, VAN_SIDE],
  [VAN_STATION + VAN[1] + 0.36, 0],
];

export const aside = (at: number) => {
  const next = WAY.findIndex(([station]) => station > at);
  if (next < 1) return 0;
  const [[from, start], [to, end]] = [WAY[next - 1], WAY[next]];
  return mix(start, end, ramp(at, from, to));
};

// Which way that takes him, as a turn away from straight along the track
export const bearing = (at: number) => {
  const step = 0.002;
  return Math.atan2(aside(at - step) - aside(at + step), 2 * step * SPACING);
};

// How high the ground is, or whatever lies on it to walk on
export const ground = (at: number, z: number) => {
  const [sea, van] = [at - FERRY_STATION, at - VAN_STATION];
  const [west, east] = [SEA[0] / SPACING, SEA[1] / SPACING];
  const deck = clamp(Math.min(sea - west + GANGWAY, east + GANGWAY - sea) / GANGWAY) * DECK;
  const soil = -TRACK.height * ramp(z, TRACK.half - 0.05, TRACK.half + 0.15);
  const boards = within(van, [VAN[0] - 0.06, VAN[1] + 0.06]);
  return deck + (boards ? mix(VAN_FLOOR, soil, ramp(z, 0.55, 0.95)) : soil);
};

// When he lets go of the pram it rolls on to the side of the road, out of his way
export const pramAt = (at: number, turn: number) => {
  const [t, [from, to]] = [at - PRAM_STATION, PRAM];
  const left = clamp((t - to) / 0.07);
  const z = -0.95 * ramp(left, 0, 0.6);
  // Coming back he turns it round, but only once it is out of the way
  const around = -Math.PI * ramp(-turn, 1, 2.1);
  const waits = clamp((from - t) / 0.03);
  return {
    x: clamp(t, from, to) * SPACING + 1.1 * (1 - (1 - left) ** 2),
    y: -TRACK.height * ramp(-z, TRACK.half - 0.2, TRACK.half + 0.2),
    z,
    turn:
      (around * (1 - ramp(left, 0.5, 1)) + (turn - around) * (1 - ramp(left, 0, 0.2))) *
      (1 - waits),
  };
};

export const isCarried = (at: number) =>
  within(at - FERRY_STATION, FERRY) || within(at - VAN_STATION, VAN);

export const isPushing = (at: number) => within(at - PRAM_STATION, PRAM);

export const isCycling = (at: number) => within(at - BICYCLE_STATION, BICYCLE);

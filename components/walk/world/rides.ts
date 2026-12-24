import { clamp } from './kit';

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
const DOORSTEP = 0.03;
export const VAN_FLOOR = 0.2;

export const BICYCLE_STATION = 1;
export const FERRY_STATION = 5;
export const PRAM_STATION = 13;
export const VAN_STATION = 14;

const rise = (t: number, [from, to]: Stretch, slope: number, height: number) =>
  height * clamp(Math.min((t - from + slope) / slope, (to + slope - t) / slope));

const within = (t: number, [from, to]: Stretch) => t > from && t < to;

// How high off the road his feet are
export const lift = (at: number) =>
  rise(at - FERRY_STATION, [SEA[0] / SPACING, SEA[1] / SPACING], GANGWAY, DECK) +
  rise(at - VAN_STATION, VAN, DOORSTEP, VAN_FLOOR);

export const isCarried = (at: number) =>
  within(at - FERRY_STATION, FERRY) || within(at - VAN_STATION, VAN);

export const isPushing = (at: number) => within(at - PRAM_STATION, PRAM);

export const isCycling = (at: number) => within(at - BICYCLE_STATION, BICYCLE);

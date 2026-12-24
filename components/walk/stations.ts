import { experiences } from '@/experience';

const all = experiences.flatMap((experience) => [experience, ...(experience.subExperiences ?? [])]);

// The way from Lund to Hamburg. Every experience stops under its slug, so links to #tchibo and friends work.
const route = [
  { id: 'start', sky: '#8fcbe0' },
  { id: 'lund-university', sky: '#f2b5ab' },
  { id: 'cdon-2012', sky: '#f5c850' },
  { id: 'cdon-2013', sky: '#7fcfcb' },
  { id: 'master-thesis', sky: '#b9c4d8' },
  { id: 'crossing', sky: '#f9c795' },
  { id: 'brainwaregroup', sky: '#b9d9a0' },
  { id: 'netlight', sky: '#f3a98c' },
  { id: 'glasses-retailer', sky: '#9fc9ec' },
  { id: 'mro', sky: '#cdb8e2' },
  { id: 'gambling', sky: '#f4a6b4' },
  { id: 'ag-tech', sky: '#f7d264' },
  { id: 'iot-suite', sky: '#c3d9ec' },
  { id: 'parental-leave', sky: '#8f9ad6' },
  { id: 'ride-sharing', sky: '#9fdcc4' },
  { id: 'tchibo', sky: '#f8bd78' },
] as const;

export type StationId = (typeof route)[number]['id'];

export const stations = route.map(({ id, sky }) => ({
  id,
  sky,
  experience: all.find(({ slug }) => slug === id),
}));

// Where he waits next to the sheets of the other versions, counted in stations like everything on the road
export const WAITING = -0.7;

export type TStation = (typeof stations)[number];

import { MeshStandardMaterial, Object3D } from 'three';
import { Model } from './kit';

export type Tools = {
  model: () => Model;
  // The panes of this station, lit by the world after dark
  glass: MeshStandardMaterial;
};

export type BuiltStation = {
  object: Object3D;
  // `t` counts stations: -1 is one before this one, 0 he stands here, 1 he is one further.
  // `turn` is which way he faces, for things he holds on to, and `phase` his strides so far.
  move?: (t: number, turn: number, phase: number) => void;
  // For what lives its own life, as long as it is in sight. Seconds.
  live?: (clock: number) => void;
};

export type StationModel = (tools: Tools) => BuiltStation;

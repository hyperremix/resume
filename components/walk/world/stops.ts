import { StationId, stations } from '../stations';
import { createDaughter } from './daughter';
import { createFigure } from './figure';
import { StationModel } from './station';
import { hangar } from './stations/aviation';
import { axis } from './stations/axis';
import { brainware } from './stations/brainware';
import { cdonPlus, cdonWarehouse } from './stations/cdon';
import { crossing } from './stations/crossing';
import { farm } from './stations/farm';
import { heating } from './stations/heating';
import { lottery } from './stations/lottery';
import { lund } from './stations/lund';
import { netlight, optician } from './stations/netlight';
import { park } from './stations/park';
import { start } from './stations/start';
import { tchibo } from './stations/tchibo';
import { rideSharing } from './stations/van';
import { createWorld } from './world';

const scenes: Record<StationId, { ground: string; build: StationModel }> = {
  start: { ground: '#93a352', build: start },
  'lund-university': { ground: '#a3a867', build: lund },
  'cdon-2012': { ground: '#c2b173', build: cdonWarehouse },
  'cdon-2013': { ground: '#c2b173', build: cdonPlus },
  'master-thesis': { ground: '#a7ad8c', build: axis },
  crossing: { ground: '#b9a98a', build: crossing },
  brainwaregroup: { ground: '#9aa65a', build: brainware },
  netlight: { ground: '#c9b795', build: netlight },
  'glasses-retailer': { ground: '#c4bda6', build: optician },
  mro: { ground: '#a9b0ad', build: hangar },
  gambling: { ground: '#b7a9a9', build: lottery },
  'ag-tech': { ground: '#b3a650', build: farm },
  'iot-suite': { ground: '#eef2f7', build: heating },
  'parental-leave': { ground: '#8b9c66', build: park },
  'ride-sharing': { ground: '#b9b7a8', build: rideSharing },
  tchibo: { ground: '#b3a578', build: tchibo },
};

const indexOf = (station: StationId) => stations.findIndex(({ id }) => id === station);

export const openWorld = async (
  canvas: HTMLCanvasElement,
  figure: ArrayBuffer,
  daughter: ArrayBuffer,
) =>
  createWorld(
    canvas,
    await createFigure(figure),
    await createDaughter(daughter),
    stations.map(({ id, sky }) => ({ sky, ...scenes[id] })),
    (station) => ({
      backpack: station < indexOf('netlight'),
      bag: station >= indexOf('netlight'),
      winter: station === indexOf('iot-suite'),
      cup: station === indexOf('tchibo'),
    }),
    [indexOf('netlight'), indexOf('tchibo')],
  );

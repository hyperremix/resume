import { Color, InstancedMesh, Matrix4, MeshBasicMaterial, SphereGeometry } from 'three';
import { Model, Triple } from './kit';
import { paint } from './palette';
import { SPACING } from './rides';

// Where the poles stand at each station: beside the scene, never in front of it
const POLES = [-1.25, 6.35];
const HEIGHT = 3.05;
const Z = -1.02;

// The light in Netlight: a string of lamps over everything he did there, lit as far as he has come
export const createLights = (from: number, to: number) => {
  const model = new Model();
  const spots: Triple[] = [];
  const poles: number[] = [];
  for (let station = from; station < to; station++) {
    poles.push(...POLES.map((x) => station * SPACING + x));
  }
  poles.push(to * SPACING + POLES[0]);

  poles.forEach((x, i) => {
    model.turned(paint.white, [0.03, 0.045, HEIGHT + 0.08], [x, 0, Z]);
    model.ball(paint.butter, 0.055, [x, HEIGHT + 0.1, Z]);
    if (i === poles.length - 1) return;
    const span = poles[i + 1] - x;
    const sag = (u: number) => HEIGHT - 4 * u * (1 - u) * span * 0.065;
    model.tube(
      paint.ink,
      Array.from({ length: 11 }, (_, k) => [x + (span * k) / 10, sag(k / 10), Z]),
      0.011,
    );
    const count = Math.round(span / 0.5);
    for (let k = 0; k < count; k++) {
      const u = (k + 0.5) / count;
      model.turned(paint.ink, [0.02, 0.026, 0.055], [x + span * u, sag(u) - 0.05, Z]);
      spots.push([x + span * u, sag(u) - 0.095, Z]);
    }
  });

  const object = model.build();
  const bulbs = new InstancedMesh(
    new SphereGeometry(0.058, 14, 10),
    new MeshBasicMaterial(),
    spots.length,
  );
  spots.forEach((spot, i) => {
    bulbs.setMatrixAt(i, new Matrix4().makeTranslation(...spot));
    bulbs.setColorAt(i, new Color());
  });
  bulbs.computeBoundingSphere();
  object.add(bulbs);

  const off = new Color('#8d93a6');
  const on = new Color('#ffcf6b').multiplyScalar(1.7);
  return {
    object,
    lightUpTo(x: number, dark: number) {
      const color = new Color();
      spots.forEach(([spot], i) => {
        const lit = Math.min(1, Math.max(0, (x + 1.2 - spot) * 2));
        color
          .copy(off)
          .multiplyScalar(1 - dark * 0.75)
          .lerp(on, lit);
        bulbs.setColorAt(i, color);
      });
      bulbs.instanceColor!.needsUpdate = true;
    },
  };
};

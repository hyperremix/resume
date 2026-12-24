import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
} from 'three';
import { Triple } from './kit';

const paper = new MeshStandardMaterial({
  vertexColors: true,
  flatShading: true,
  side: DoubleSide,
  roughness: 0.85,
  // Paper lets some light through, so it does not go black at night
  emissive: '#5a34a8',
  emissiveIntensity: 0.35,
});

// Flat pieces of paper, each a triangle in its own shade
const fold = (color: string, triangles: [number, Triple, Triple, Triple][]) => {
  const geometry = new BufferGeometry();
  const shades = triangles.flatMap(([shade]) => {
    const { r, g, b } = new Color(color).multiplyScalar(shade);
    return [r, g, b, r, g, b, r, g, b];
  });
  geometry.setAttribute(
    'position',
    new Float32BufferAttribute(
      triangles.flatMap(([, ...corners]) => corners.flat()),
      3,
    ),
  );
  geometry.setAttribute('color', new Float32BufferAttribute(shades, 3));
  geometry.computeVertexNormals();
  const mesh = new Mesh(geometry, paper);
  mesh.castShadow = true;
  return mesh;
};

// The bird in Netlight's logo, folded out of paper: a beak, a tail and two wings on one crease.
// It flies along x and is a metre long.
export const createBird = (color: string) => {
  const object = new Group();
  const [back, front]: Triple[] = [
    [-0.36, 0, 0],
    [0.36, 0.06, 0],
  ];
  const keel: Triple = [0.05, -0.12, 0];
  object.add(
    fold(color, [
      // The body, a narrow keel under the crease
      [0.8, back, front, [keel[0], keel[1], 0.03]],
      [0.8, back, front, [keel[0], keel[1], -0.03]],
      // The beak
      [0.9, [0.37, 0.09, 0], [0.4, -0.03, 0.03], [0.68, 0.17, 0]],
      [0.72, [0.37, 0.09, 0], [0.4, -0.03, -0.03], [0.68, 0.17, 0]],
      // The tail
      [0.92, back, [-0.62, 0.05, 0.02], [-0.6, -0.26, 0.05]],
      [0.76, back, [-0.6, -0.26, 0.05], [-0.18, -0.09, 0]],
    ]),
  );
  const wings = [1, -1].map((side) => {
    const tip: Triple = [0.06, 0, side * 0.74];
    const crease: Triple = [0.02, 0.05, side * 0.26];
    const wing = fold(color, [
      [1.12, [-0.34, 0, 0], crease, tip],
      [0.96, crease, [0.35, 0.05, 0], tip],
      [1.02, [-0.34, 0, 0], [0.35, 0.05, 0], crease],
    ]);
    object.add(wing);
    return { wing, side };
  });

  return {
    object,
    // `beat` counts wing beats: up fast, down slowly, and the body goes the other way
    flap: (beat: number) => {
      const turn = beat * 2 * Math.PI;
      const up = 0.2 + 0.6 * Math.sin(turn + 0.35 * Math.sin(turn));
      for (const { wing, side } of wings) wing.rotation.x = -side * up;
    },
  };
};

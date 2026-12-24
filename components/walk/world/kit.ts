import {
  BufferAttribute,
  BufferGeometry,
  CapsuleGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  Euler,
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// A toy box of turned and sawn parts. One unit is about a metre; Fredrik is 1.7 of them tall.
export type Triple = [number, number, number];

type Placement = {
  rotate?: Triple;
  scale?: Triple | number;
  // How much of the wood shows through: 1 is bare, painted parts keep a trace
  bare?: number;
};

// Every solid part shares this material: colour and grain travel with the vertices, so a whole
// station is a single mesh
export const wood = new MeshStandardMaterial({ vertexColors: true, roughness: 0.52 });
wood.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec4 grain;\nvarying vec4 vGrain;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrain = grain;');
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <common>',
      `#include <common>
      varying vec4 vGrain;
      float hash(vec3 p) { p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float noise(vec3 x) {
        vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
                   mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
      }`,
    )
    .replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      vec3 fibre = vGrain.xyz * vec3(1.6, 11., 11.);
      float rings = sin((length(vGrain.yz + .35) * 34. + noise(fibre * .5) * 5.));
      float streaks = noise(vGrain.xyz * vec3(5., 90., 90.));
      float veins = smoothstep(-.4, 1., rings) * .55 + streaks * .45;
      diffuseColor.rgb *= 1. - veins * mix(.07, .3, vGrain.w);`,
    )
    .replace(
      '#include <roughnessmap_fragment>',
      '#include <roughnessmap_fragment>\nroughnessFactor += (streaks - .5) * .22 + vGrain.w * .12;',
    );
};

// Window panes: glossy by day, lit from inside at night. `light` runs from 0 to 1.
export const createGlass = () =>
  new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.12,
    metalness: 0.1,
    emissive: '#ffb84d',
    emissiveIntensity: 0,
  });

const lengthwise = new Matrix4().makeBasis(
  new Vector3(0, 1, 0),
  new Vector3(-1, 0, 0),
  new Vector3(0, 0, 1),
);

let seed = 0;

// How many corners a round part needs before the eye stops counting them
const facets = (radius: number) => Math.round(clamp(10 + radius * 64, 10, 36));

export class Model {
  private solid: BufferGeometry[] = [];
  private panes: BufferGeometry[] = [];

  add(
    geometry: BufferGeometry,
    color: string,
    [x, y, z]: Triple,
    { rotate = [0, 0, 0], scale = 1, bare = 0 }: Placement = {},
    pane = false,
  ) {
    const position = geometry.attributes.position;
    // Parts can only be merged when all of them share their corners the same way
    if (!geometry.index) geometry.setIndex(Array.from({ length: position.count }, (_, i) => i));

    // Grain runs along the longest side, and starts somewhere else in every part
    geometry.computeBoundingBox();
    const size = geometry.boundingBox!.getSize(new Vector3());
    const turn = size.y > size.x && size.y > size.z ? lengthwise.clone().transpose() : null;
    const along = size.z > size.x && size.z > size.y;
    seed = (seed * 16807 + 11) % 2147483647;
    const offset = (seed % 1000) / 50;
    const grain = new Float32Array(position.count * 4);
    const colors = new Float32Array(position.count * 3);
    const paint = new Color(color);
    const point = new Vector3();
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i);
      if (turn) point.applyMatrix4(turn);
      if (along) point.set(point.z, point.y, point.x);
      grain.set([point.x + offset, point.y + offset * 0.37, point.z, bare], i * 4);
      paint.toArray(colors, i * 3);
    }
    geometry.setAttribute('grain', new BufferAttribute(grain, 4));
    geometry.setAttribute('color', new BufferAttribute(colors, 3));
    geometry.deleteAttribute('uv');

    geometry.applyMatrix4(
      new Matrix4().compose(
        new Vector3(x, y, z),
        new Quaternion().setFromEuler(new Euler(...rotate)),
        typeof scale === 'number' ? new Vector3(scale, scale, scale) : new Vector3(...scale),
      ),
    );
    (pane ? this.panes : this.solid).push(geometry);
    return this;
  }

  // Boxes, cylinders and cones stand on their position; everything else is centred on it
  box(
    color: string,
    [w, h, d]: Triple,
    at: Triple,
    { round = 0.035, ...placement }: Placement & { round?: number } = {},
  ) {
    const radius = Math.min(round, w / 2.01, h / 2.01, d / 2.01);
    return this.add(
      new RoundedBoxGeometry(w, h, d, radius > 0.03 ? 2 : 1, radius).translate(0, h / 2, 0),
      color,
      at,
      placement,
    );
  }

  pane(color: string, [w, h, d]: Triple, at: Triple, placement?: Placement) {
    return this.add(
      new RoundedBoxGeometry(w, h, d, 1, Math.min(0.012, d / 2.01)).translate(0, h / 2, 0),
      color,
      at,
      placement,
      true,
    );
  }

  // A turned piece with softened edges, or a cone when the top radius is close to nothing
  turned(
    color: string,
    [top, bottom, height]: Triple,
    at: Triple,
    { edge = 0.03, ...placement }: Placement & { edge?: number; sides?: number } = {},
  ) {
    const e = Math.min(edge, height / 3, bottom / 2);
    const t = Math.min(e, top / 2);
    return this.lathe(
      color,
      [
        [0, 0],
        [bottom - e, 0],
        [bottom - e * 0.3, e * 0.3],
        [bottom, e],
        [top, height - t],
        [top - t * 0.3, height - t * 0.3],
        [Math.max(0, top - t), height],
        [0, height],
      ],
      at,
      placement,
    );
  }

  lathe(
    color: string,
    profile: [number, number][],
    at: Triple,
    { sides, ...placement }: Placement & { sides?: number } = {},
  ) {
    return this.add(
      new LatheGeometry(
        profile.map(([r, y]) => new Vector2(r, y)),
        sides ?? facets(Math.max(...profile.map(([r]) => r))),
      ),
      color,
      at,
      placement,
    );
  }

  ball(color: string, radius: number, at: Triple, placement?: Placement) {
    return this.add(
      new SphereGeometry(radius, facets(radius), Math.round(facets(radius) * 0.7)),
      color,
      at,
      placement,
    );
  }

  // A dowel with round ends between two points
  peg(color: string, radius: number, from: Triple, to: Triple, placement: Placement = {}) {
    const [a, b] = [new Vector3(...from), new Vector3(...to)];
    const direction = b.clone().sub(a);
    const length = direction.length();
    const euler = new Euler().setFromQuaternion(
      new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), direction.normalize()),
    );
    return this.add(
      new CapsuleGeometry(radius, length, radius > 0.03 ? 5 : 2, radius > 0.03 ? 14 : 7),
      color,
      a.add(b).multiplyScalar(0.5).toArray() as Triple,
      { rotate: [euler.x, euler.y, euler.z], ...placement },
    );
  }

  ring(color: string, radius: number, tube: number, at: Triple, placement?: Placement) {
    return this.add(
      new TorusGeometry(radius, tube, tube > 0.03 ? 12 : 7, facets(radius) + 10),
      color,
      at,
      placement,
    );
  }

  tube(color: string, points: Triple[], radius: number, at: Triple = [0, 0, 0]) {
    const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
    return this.add(
      new TubeGeometry(curve, points.length * 8, radius, radius > 0.03 ? 10 : 6),
      color,
      at,
    );
  }

  // Sawn out of a board, front face towards the reader
  sawn(
    color: string,
    outline: [number, number][] | Shape,
    depth: number,
    at: Triple,
    { bevel = 0.025, ...placement }: Placement & { bevel?: number } = {},
  ) {
    const shape = Array.isArray(outline)
      ? new Shape(outline.map(([x, y]) => new Vector2(x, y)))
      : outline;
    return this.add(
      new ExtrudeGeometry(shape, {
        depth: Math.max(0.001, depth - bevel * 2),
        bevelSize: bevel,
        bevelThickness: bevel,
        bevelOffset: -bevel,
        bevelSegments: 2,
        curveSegments: 14,
      }).translate(0, 0, -depth / 2 + bevel),
      color,
      at,
      placement,
    );
  }

  disc(color: string, radius: number, thickness: number, at: Triple, placement: Placement = {}) {
    return this.add(
      new CylinderGeometry(radius, radius, thickness, facets(radius)).rotateX(Math.PI / 2),
      color,
      at,
      placement,
    );
  }

  // The bare geometry of a single part, for adding it again as something else
  take() {
    return this.solid.pop()!;
  }

  build(glass?: MeshStandardMaterial) {
    const group = new Group();
    const bucket = (geometries: BufferGeometry[], material: MeshStandardMaterial) => {
      if (!geometries.length) return;
      const mesh = new Mesh(mergeGeometries(geometries), material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    };
    bucket(this.solid, wood);
    bucket(this.panes, glass ?? wood);
    return group;
  }
}

export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
export const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
// 0 before `from`, 1 after `to`, eased in between
export const ramp = (value: number, from: number, to: number) => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

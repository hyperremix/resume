import {
  BackSide,
  BufferAttribute,
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { WAITING } from '../stations';
import { GEAR } from './bicycle';
import { Daughter } from './daughter';
import { Figure } from './figure';
import { clamp, createGlass, mix, Model, ramp, wood } from './kit';
import { createLens } from './lens';
import { createLights } from './lights';
import { paint } from './palette';
import {
  aside,
  bearing,
  FERRY_STATION,
  ground,
  isCarried,
  isCycling,
  isPushing,
  PRAM_STATION,
  SEA,
  SPACING,
} from './rides';
import { BuiltStation, StationModel } from './station';

const FOV = 24;
const EYE = 4.2;

export type Stop = { sky: string; ground: string; build: StationModel };

type Layout = {
  width: number;
  height: number;
  // Pixels per metre at the road, and where on the screen his feet are
  scale: number;
  x: number;
  y: number;
};

export type Wears = (station: number) => {
  backpack: boolean;
  bag: boolean;
  winter: boolean;
  cup: boolean;
};

export const createWorld = (
  canvas: HTMLCanvasElement,
  figure: Figure,
  daughter: Daughter,
  stops: Stop[],
  wears: Wears,
  // The stations between which the string of lamps hangs
  lamps: [number, number],
) => {
  const renderer = new WebGLRenderer({ canvas, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = NeutralToneMapping;

  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 4, 90);
  const lens = createLens(renderer, scene, camera);

  const studio = new PMREMGenerator(renderer);
  scene.environment = studio.fromScene(new RoomEnvironment(), 0.04).texture;
  studio.dispose();

  const sun = new DirectionalLight('#ffe9c9', 3.4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.025;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 9, bottom: -9, near: 1, far: 40 });
  const dome = new HemisphereLight('#dcecff', '#c9a37b', 1.1);
  // The lamp that keeps him company at night
  const lamp = new PointLight('#ffd9b0', 0, 7, 1.4);
  scene.add(sun, sun.target, dome, lamp);

  const sky = new Mesh(
    new SphereGeometry(60, 32, 16),
    new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: { high: { value: new Color() }, low: { value: new Color() } },
      vertexShader:
        'varying vec3 vAt; void main() { vAt = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader:
        'varying vec3 vAt; uniform vec3 high, low; void main() { gl_FragColor = vec4(mix(low, high, smoothstep(-2., 18., vAt.y)), 1.); }',
    }),
  );
  scene.add(sky);
  scene.fog = new Fog('#fff', 24, 62);

  const length = (stops.length - 1) * SPACING;
  scene.add(createGround(stops), createTrack(length), createHills(stops));

  const stations: (BuiltStation & { glass: MeshStandardMaterial })[] = [];
  const build = (index: number) => {
    const glass = createGlass();
    const station = stops[index].build({ model: () => new Model(), glass });
    station.object.position.x = index * SPACING;
    scene.add(station.object);
    stations[index] = { ...station, glass };
    lens.prepare(station.object);
  };
  const isNear = (index: number) => Math.abs(at - index) < 2.2;
  // Whether the scene of a station, some seven metres of it, is on the screen
  const isInSight = (index: number) => {
    const from = (index - at) * SPACING;
    const { width, scale, x } = layout;
    return from < (width - x) / scale + 1 && from + 7 > -x / scale;
  };
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Whatever he cannot see yet is built one scene at a time, the closest first, so the page never stalls
  let builder = 0;
  const buildAhead = () => {
    const missing = stops.map((_, index) => index).filter((index) => !stations[index]);
    if (!missing.length) return;
    build(missing.reduce((a, b) => (Math.abs(b - at) < Math.abs(a - at) ? b : a)));
    builder = window.setTimeout(buildAhead, 40);
  };

  const lights = createLights(...lamps);
  scene.add(lights.object);

  scene.add(figure.object, daughter.object);

  let layout: Layout = { width: 1, height: 1, scale: 100, x: 0, y: 0 };
  let depth = 18;
  let offsetX = 0;
  let dark = 0;
  let at = 0;
  let target = 0;
  let phase = 0.12;
  let gait = 0;
  let run = 0;
  let push = 0;
  let ride = 0;
  let clock = 0;
  let direction = 1;
  let heading = 1;
  let frame = 0;
  let last = 0;

  const paintSky = () => {
    const from = clamp(Math.floor(at), 0, stops.length - 1);
    const to = Math.min(from + 1, stops.length - 1);
    const day = new Color(stops[from].sky).lerp(
      new Color(stops[to].sky),
      ramp(at - from, 0.2, 0.8),
    );
    const night = day.clone().lerp(new Color('#0d1638'), 0.93);
    const high = day.lerp(night, dark);
    const low = high.clone().lerp(new Color(dark ? '#3a4a86' : '#ffffff'), 0.42);
    const uniforms = (sky.material as ShaderMaterial).uniforms;
    uniforms.high.value.copy(high);
    uniforms.low.value.copy(low);
    (scene.fog as Fog).color.copy(low);
  };

  const place = () => {
    const x = at * SPACING;
    camera.position.set(x + offsetX, EYE, depth);
    sky.position.set(camera.position.x, 0, camera.position.z - 20);
    // Whole texels only, or the edges of the shadows would crawl
    const step = 26 / 2048;
    const snapped = Math.round((x + offsetX) / step) * step;
    sun.target.position.set(snapped, 0, -2);
    sun.position.set(snapped - 7, 13, 11);
  };

  const draw = () => {
    paintSky();
    place();
    const worn = wears(Math.round(at));
    const z = aside(at);
    const height = ground(at, z);
    figure.object.position.set(at * SPACING, height, z);
    lamp.position.set(at * SPACING + 0.9, 2.3, z + 1.5);
    figure.dress(worn);
    figure.face(heading, gait, Math.max(push, ride), bearing(at));
    daughter.object.visible = isNear(PRAM_STATION) || at > PRAM_STATION;
    daughter.place(figure.object, { at, heading, bearing: bearing(at), gait, run });
    const step = (Math.sign(heading) * Math.cos(bearing(at))) / SPACING;
    const slope = (ahead: number) => ground(at + ahead * step, aside(at + ahead * step)) - height;
    const held = figure.pose(
      { phase, gait, run, push, ride, slope },
      worn.cup ? 1 : 0,
      daughter.offers(figure.object),
    );
    daughter.hold(figure.object, held);
    lights.lightUpTo(at * SPACING, dark);
    stops.forEach((_, index) => {
      if (!stations[index] && isNear(index)) build(index);
    });
    stations.forEach(({ object, move, live, glass }, index) => {
      object.visible = isNear(index);
      if (object.visible) {
        move?.(at - index, figure.object.rotation.y, phase);
        live?.(clock);
      }
      glass.emissiveIntensity = dark * 2.2;
    });
    lens.render(depth, mix(0.12, 0.9, dark));
  };

  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    const moved = (target - at) * SPACING;
    // Around something it is a longer way than straight ahead
    const walked = Math.hypot(moved, aside(target) - aside(at));
    at = target;
    const speed = isCarried(at) ? 0 : walked / dt;
    gait = mix(gait, clamp(speed / 0.9), 1 - Math.exp(-dt * 12));
    run = mix(run, clamp((speed - 6) / 9), 1 - Math.exp(-dt * 8));
    const [pushes, rides] = [isPushing(at), isCycling(at)].map(Number);
    push = mix(push, pushes, 1 - Math.exp(-dt * 14));
    ride = mix(ride, rides, 1 - Math.exp(-dt * 14));
    if (isCycling(at)) phase += walked / GEAR;
    else if (!isCarried(at)) phase += walked / mix(1.2, 2.2, run);
    clock += dt;
    if (Math.abs(moved) > 0.002) direction = Math.sign(moved);
    // Back where he waits he turns round and faces the sheets
    else if (at < WAITING + 0.01) direction = 1;
    heading = mix(heading, direction, 1 - Math.exp(-dt * 11));

    draw();
    const settled =
      gait < 0.004 &&
      Math.abs(heading - direction) < 0.004 &&
      Math.abs(push - pushes) < 0.004 &&
      Math.abs(ride - rides) < 0.004;
    if (settled) gait = 0;
    const lively =
      !calm.matches && stations.some(({ live }, index) => live !== undefined && isInSight(index));
    frame = settled && !lively ? 0 : requestAnimationFrame(tick);
  };

  const wake = () => {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  builder = window.setTimeout(buildAhead, 400);

  return {
    walkTo(position: number, jump = false) {
      target = position;
      if (jump) at = position;
      wake();
    },
    resize(next: Layout) {
      layout = next;
      const { width, height, scale, x, y } = layout;
      // Sharp, but never more than five million pixels: a 4K screen does not need them and its GPU pays for them
      const pixels = Math.min(window.devicePixelRatio, 2, Math.sqrt(5e6 / (width * height)));
      renderer.setPixelRatio(pixels);
      renderer.setSize(width, height, false);
      lens.resize(width * pixels, height * pixels);

      // The camera keeps upright like an architect's: it is the lens that shifts, not the view that tilts
      const tan = Math.tan((FOV * Math.PI) / 360);
      depth = height / scale / (2 * tan);
      offsetX = (width / 2 - x) / scale;
      camera.aspect = width / height;
      camera.far = depth + 90;
      camera.near = Math.max(1, depth - 9);
      camera.updateProjectionMatrix();
      camera.projectionMatrix.elements[9] = -(1 - (2 * y) / height + EYE / (depth * tan));
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      (scene.fog as Fog).near = depth + 5;
      (scene.fog as Fog).far = depth + 44;
      // Resizing empties the canvas, so the picture cannot wait for the next frame
      draw();
    },
    night(value: boolean) {
      dark = value ? 1 : 0;
      sun.color.set(value ? '#8ea6ff' : '#ffe7c4');
      sun.intensity = value ? 1 : 4.2;
      dome.color.set(value ? '#4a5ba6' : '#dcecff');
      dome.groundColor.set(value ? '#2b2440' : '#d0a981');
      dome.intensity = value ? 0.8 : 0.75;
      lamp.intensity = value ? 9 : 0;
      scene.environmentIntensity = value ? 0.12 : 0.36;
      wake();
    },
    dispose() {
      cancelAnimationFrame(frame);
      clearTimeout(builder);
      lens.dispose();
      renderer.dispose();
    },
  };
};

// Painted boards, each stretch in the colour of its station
const createGround = (stops: Stop[]) => {
  const length = (stops.length + 5) * SPACING;
  const geometry = new PlaneGeometry(length, 60, stops.length * 40, 1)
    .rotateX(-Math.PI / 2)
    .translate(length / 2 - 3 * SPACING, -0.1, -18);
  const { position } = geometry.attributes;
  const colors = new Float32Array(position.count * 3);
  const grain = new Float32Array(position.count * 4);
  const point = new Vector3();
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i);
    const along = clamp(point.x / SPACING + 0.35, 0, stops.length - 1);
    const from = Math.floor(along);
    const to = Math.min(from + 1, stops.length - 1);
    new Color(stops[from].ground)
      .lerp(new Color(stops[to].ground), ramp(along - from, 0.86, 1))
      .toArray(colors, i * 3);
    grain.set([point.x * 0.3, point.y, point.z * 0.3, 0], i * 4);
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  geometry.setAttribute('grain', new BufferAttribute(grain, 4));
  const mesh = new Mesh(geometry, wood);
  mesh.receiveShadow = true;
  return mesh;
};

// The road is a toy railway track: beech, two grooves, one piece hooked into the next
const createTrack = (length: number) => {
  const piece = 2.5;
  const model = new Model();
  for (let x = -20; x < length + 22; x += piece) {
    const fromFerry = x + piece / 2 - FERRY_STATION * SPACING;
    if (fromFerry + piece / 2 > SEA[0] && fromFerry - piece / 2 < SEA[1]) continue;
    const middle = x + piece / 2;
    model.box(paint.walnut, [piece - 0.03, 0.07, 1.34], [middle, -0.1, 0], {
      round: 0.02,
      bare: 0.9,
    });
    for (const [z, width] of [
      [0, 0.56],
      [0.565, 0.23],
      [-0.565, 0.23],
    ]) {
      model.box(paint.beech, [piece - 0.03, 0.06, width], [middle, -0.06, z], {
        round: 0.02,
        bare: 0.9,
      });
    }
    model.turned(paint.oak, [0.13, 0.13, 0.012], [x + 0.2, -0.008, 0], { bare: 1, edge: 0.004 });
    model.box(paint.oak, [0.2, 0.012, 0.09], [x + 0.06, -0.008, 0], { bare: 1, round: 0.004 });
  }
  return model.build();
};

// Boards sawn into hills, one behind the other like the wings of a toy theatre
const createHills = (stops: Stop[]) => {
  const model = new Model();
  const end = stops.length * SPACING;
  [
    { z: -9, height: 1.5, width: 13, step: 8.5, tone: 0.1 },
    { z: -15, height: 3, width: 20, step: 13, tone: 0.3 },
    { z: -23, height: 5, width: 30, step: 19, tone: 0.5 },
  ].forEach(({ z, height, width, step, tone }, row) => {
    for (let x = -20 + row * 5, i = row; x < end + 24; x += step, i++) {
      const tall = height * (0.72 + ((i * 37) % 10) / 18);
      const points: [number, number][] = [];
      for (let k = 0; k <= 28; k++) {
        const u = k / 28;
        points.push([(u - 0.5) * width, Math.sin(u * Math.PI) ** 1.25 * tall + 0.02]);
      }
      const near = stops[clamp(Math.round(x / SPACING), 0, stops.length - 1)];
      const color = new Color(near.ground).lerp(new Color(near.sky), tone).getHexString();
      model.sawn(
        `#${color}`,
        [[width / 2, -0.2], ...points.reverse(), [-width / 2, -0.2]],
        0.35,
        [x, 0, z - (i % 2) * 0.9],
        { bevel: 0.07 },
      );
    }
  });
  return model.build();
};

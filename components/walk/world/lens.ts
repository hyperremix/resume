import {
  DepthTexture,
  HalfFloatType,
  LinearFilter,
  Matrix4,
  Object3D,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  UnsignedIntType,
  Vector2,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const vertexShader =
  'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }';

const depthTools = `
  uniform sampler2D tDepth;
  uniform mat4 unproject;
  vec3 eye(vec2 uv) {
    vec4 p = unproject * vec4(vec3(uv, texture2D(tDepth, uv).r) * 2. - 1., 1.);
    return p.xyz / p.w;
  }`;

// Darkens the seams where parts meet, which is most of what makes small things look solid
const occlusion = () =>
  new ShaderMaterial({
    vertexShader,
    uniforms: {
      tDepth: { value: null },
      unproject: { value: new Matrix4() },
      project: { value: new Matrix4() },
      texel: { value: new Vector2() },
    },
    fragmentShader: `
      varying vec2 vUv;
      uniform mat4 project;
      uniform vec2 texel;
      ${depthTools}
      void main() {
        vec3 p = eye(vUv);
        if (p.z < -46.) { gl_FragColor = vec4(1.); return; }
        vec3 r = eye(vUv + vec2(texel.x, 0.)) - p, l = p - eye(vUv - vec2(texel.x, 0.));
        vec3 u = eye(vUv + vec2(0., texel.y)) - p, d = p - eye(vUv - vec2(0., texel.y));
        vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(d.z) ? u : d));
        vec2 cell = mod(gl_FragCoord.xy, 4.);
        float spin = (cell.x + cell.y * 4.) / 16. * 6.2832;
        float shade = 0.;
        for (int i = 0; i < 14; i++) {
          float k = (float(i) + .5) / 14.;
          float angle = spin + float(i) * 2.39996;
          float reach = .62 * k * k + .03;
          vec3 offset = vec3(cos(angle), sin(angle), 0.) * reach;
          offset += n * reach * .55;
          vec4 s = project * vec4(p + offset, 1.);
          vec3 q = eye(s.xy / s.w * .5 + .5) - p;
          float far = length(q);
          shade += max(0., dot(n, q / (far + 1e-4)) - .12) * smoothstep(1.1, .15, far);
        }
        gl_FragColor = vec4(clamp(1. - shade / 14. * 2.5, 0., 1.));
      }`,
  });

const smooth = () =>
  new ShaderMaterial({
    vertexShader,
    uniforms: {
      tShade: { value: null },
      tDepth: { value: null },
      unproject: { value: new Matrix4() },
      texel: { value: new Vector2() },
    },
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D tShade;
      uniform vec2 texel;
      ${depthTools}
      void main() {
        float z = eye(vUv).z, sum = 0., weight = 0.;
        for (int x = -2; x < 2; x++) for (int y = -2; y < 2; y++) {
          vec2 uv = vUv + (vec2(x, y) + .5) * texel;
          float w = 1. / (.06 + abs(eye(uv).z - z));
          sum += texture2D(tShade, uv).r * w;
          weight += w;
        }
        gl_FragColor = vec4(sum / weight);
      }`,
  });

const blur = () =>
  new ShaderMaterial({
    vertexShader,
    uniforms: { tColor: { value: null }, stride: { value: new Vector2() } },
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D tColor;
      uniform vec2 stride;
      void main() {
        vec3 sum = texture2D(tColor, vUv).rgb * .227;
        sum += (texture2D(tColor, vUv + stride * 1.38).rgb + texture2D(tColor, vUv - stride * 1.38).rgb) * .316;
        sum += (texture2D(tColor, vUv + stride * 3.23).rgb + texture2D(tColor, vUv - stride * 3.23).rgb) * .0702;
        gl_FragColor = vec4(sum, 1.);
      }`,
  });

// What comes together on the film: seams, the shallow focus of a macro lens, and a glow around lamps
const develop = () =>
  new ShaderMaterial({
    vertexShader,
    uniforms: {
      tColor: { value: null },
      tShade: { value: null },
      tSoft: { value: null },
      tDepth: { value: null },
      unproject: { value: new Matrix4() },
      focus: { value: 18 },
      glow: { value: 0 },
    },
    fragmentShader: `
      varying vec2 vUv;
      uniform sampler2D tColor, tShade, tSoft;
      uniform float focus, glow;
      ${depthTools}
      void main() {
        vec3 sharp = texture2D(tColor, vUv).rgb;
        vec3 soft = texture2D(tSoft, vUv).rgb;
        float z = -eye(vUv).z;
        float shade = texture2D(tShade, vUv).r;
        sharp *= mix(vec3(.2, .16, .3), vec3(1.), shade);
        float blurred = max(smoothstep(focus + 7., focus + 24., z), smoothstep(focus - 2.2, focus - 6., z));
        vec3 color = mix(sharp, soft, blurred * .92);
        // By brightness, not by channel, or lamplight would bleed red
        color += soft * smoothstep(.45, 1.8, dot(soft, vec3(.3, .5, .2))) * glow;
        gl_FragColor = vec4(color, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });

export const createLens = (renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera) => {
  const options = { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter };
  const picture = new WebGLRenderTarget(1, 1, { ...options, samples: 4 });
  picture.depthTexture = new DepthTexture(1, 1, UnsignedIntType);
  const [shadeA, shadeB, softA, softB] = Array.from(
    { length: 4 },
    () => new WebGLRenderTarget(1, 1, { ...options, depthBuffer: false }),
  );
  const materials = {
    occlusion: occlusion(),
    smooth: smooth(),
    blur: blur(),
    develop: develop(),
  };
  const quad = new FullScreenQuad();

  const pass = (
    material: ShaderMaterial,
    target: WebGLRenderTarget | null,
    uniforms: Record<string, unknown>,
  ) => {
    for (const [name, value] of Object.entries(uniforms)) material.uniforms[name].value = value;
    quad.material = material;
    renderer.setRenderTarget(target);
    quad.render(renderer);
  };

  return {
    // Gets the shaders of something new ready before it comes into view
    prepare(object: Object3D) {
      renderer.setRenderTarget(picture);
      renderer.compile(object, camera, scene);
    },
    resize(width: number, height: number) {
      picture.setSize(width, height);
      for (const target of [shadeA, shadeB]) target.setSize(width / 2, height / 2);
      for (const target of [softA, softB]) target.setSize(width / 4, height / 4);
    },
    render(focus: number, glow: number) {
      renderer.setRenderTarget(picture);
      renderer.render(scene, camera);

      const { width, height } = shadeA;
      const depth = {
        tDepth: picture.depthTexture,
        unproject: camera.projectionMatrixInverse,
      };
      const texel = new Vector2(1 / width, 1 / height);
      pass(materials.occlusion, shadeA, { ...depth, project: camera.projectionMatrix, texel });
      pass(materials.smooth, shadeB, { ...depth, tShade: shadeA.texture, texel });

      const reach = height / 400;
      pass(materials.blur, softA, {
        tColor: picture.texture,
        stride: new Vector2(reach / softA.width, 0),
      });
      pass(materials.blur, softB, {
        tColor: softA.texture,
        stride: new Vector2(0, reach / softA.height),
      });
      pass(materials.blur, softA, {
        tColor: softB.texture,
        stride: new Vector2((reach * 1.8) / softA.width, 0),
      });
      pass(materials.blur, softB, {
        tColor: softA.texture,
        stride: new Vector2(0, (reach * 1.8) / softA.height),
      });
      pass(materials.develop, null, {
        ...depth,
        tColor: picture.texture,
        tShade: shadeB.texture,
        tSoft: softB.texture,
        focus,
        glow,
      });
    },
    dispose() {
      for (const target of [picture, shadeA, shadeB, softA, softB]) target.dispose();
      for (const material of Object.values(materials)) material.dispose();
      quad.dispose();
    },
  };
};

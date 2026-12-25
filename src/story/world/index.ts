import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  LineLoop,
  LineSegments,
  Material,
  Matrix4,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Quaternion,
  Scene,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  Spherical,
  Sprite,
  SpriteMaterial,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import type { IUniform, ShaderMaterialParameters } from "three";
import { LOGO_SHAPES } from "../logo";
import type { Point } from "../logo";
import { clamp, createRandom, ease, mix, range, smooth } from "../math";
import { SCENE, numberProgress } from "../scene";
import type { Model } from "./kit";
import { landmarks } from "./landmarks";
import { CORNERS, GAP_END, GAP_START, ROUTE_LENGTH, nearest, positionAt, route, stations, toGround } from "./route";
import type { RoutePoint } from "./route";
import { TONE_GLSL } from "./shaders";
import { plane, trainCar } from "./vehicles";

export interface Frame {
  /** Seconds. */
  time: number;
  /** Where the page is; see scene.ts. */
  scene: number;
  /** Progress through the numbers, 0 to 1. */
  numbers: number;
  /** Fly-in after the splash, 0 to 1. */
  intro: number;
  /** How far the power has spread through the city. */
  power: number;
  /** Where the panel of each stop starts on the screen, in pixels from the top. */
  panelTops: number[];
  /** The free space above the footer: where it is right now, and its height. */
  contactTop: number;
  contactHeight: number;
}

/** The parts of the page the city has to stay clear of, in pixels. */
export interface Layout {
  /** Height of the screen while the browser's own bars are showing. The canvas can be taller. */
  viewport: number;
  header: number;
  /** Everything pinned to the bottom of the screen. */
  bars: number;
  /** Right edge of the journey panels. */
  panelRight: number;
  /** Top edge of the numbers. */
  numbersTop: number;
}

export interface World {
  frame: (f: Frame) => void;
  resize: (layout: Layout) => void;
  dispose: () => void;
}

/** Phones and narrow windows get their own framing. */
const WIDE = 820;
/** Taller than every landmark; the reveal climbs to this height. */
const REVEAL_HEIGHT = 21;
const PLANE_HEIGHT = 22;
/** How far back the camera stands at a stop. */
const STOP_DISTANCE = 1.24;
/**
 * The last stop looks away from the logo. On the way to the numbers the camera first circles
 * the landmark, and by this point it faces the logo the right way up. Only then does it pull
 * back far enough to show it, so the logo itself never turns.
 */
const FACING_LOGO = 0.6;

const v3 = (x: number, y: number, z: number) => new Vector3(x, y, z);
const nextFrame = () => new Promise<void>((done) => requestAnimationFrame(() => done()));

/** The outermost points of a shape, enough to know how much of the screen it takes. */
const extremes = (geometry: BufferGeometry) => {
  const position = geometry.attributes.position;
  const steps = [-1, 0, 1];
  const point = new Vector3();
  return steps
    .flatMap((x) => steps.flatMap((y) => steps.map((z) => v3(x, y, z))))
    .filter((direction) => direction.lengthSq() > 0)
    .map((direction) => {
      const best = new Vector3();
      let furthest = -Infinity;
      for (let i = 0; i < position.count; i++) {
        const reach = point.fromBufferAttribute(position, i).dot(direction);
        if (reach > furthest) {
          furthest = reach;
          best.copy(point);
        }
      }
      return best;
    });
};

/**
 * Builds the city. It is spread over several frames so the splash keeps moving,
 * and it stops early if the page is torn down meanwhile.
 */
export const createWorld = async (canvas: HTMLCanvasElement, signal: AbortSignal): Promise<World | null> => {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setClearColor(0x050505);
  const scene = new Scene();
  const camera = new PerspectiveCamera(42, 1, 0.5, 900);
  const random = createRandom(11);

  /* ---------- shared materials ---------- */

  const origin = toGround(...CORNERS[0]);
  const shared = {
    uPower: { value: 0 },
    uTime: { value: 0 },
    uFog: { value: 0.0105 },
    uOrigin: { value: new Vector2(...origin) },
    /** How far along the wire the signal has come. */
    uSignal: { value: 0 },
    /** 1 once the logo is in view from above. */
    uLogo: { value: 0 },
    /** How much further away the camera is than on a large screen, so distance does not dull the models. */
    uRange: { value: 1 },
  };
  const COMMON = /* glsl */ `
    uniform float uPower, uTime, uFog, uSignal, uLogo;
    uniform vec2 uOrigin;
    varying float vDepth;
    varying vec2 vGround;
    const vec3 LIME = vec3(.753, 1., .251);
    float powered(vec2 p) { return smoothstep(uPower, uPower - 18., distance(p, uOrigin)); }
    float wave(vec2 p) { float d = (distance(p, uOrigin) - uPower) / 6.; return exp(-d * d); }
  `;
  const glow: ShaderMaterialParameters = { blending: AdditiveBlending, depthWrite: false };
  const material = (
    vertex: string,
    fragment: string,
    options: ShaderMaterialParameters = {},
    uniforms: Record<string, IUniform> = {},
  ) =>
    new ShaderMaterial({
      uniforms: { ...shared, ...uniforms },
      vertexShader: COMMON + vertex,
      fragmentShader: COMMON + fragment,
      transparent: true,
      ...options,
    });
  const FLAT_VERTEX = /* glsl */ `
    void main() {
      vGround = position.xz;
      vec4 w = modelViewMatrix * vec4(position, 1.);
      vDepth = -w.z;
      gl_Position = projectionMatrix * w;
    }`;
  const UV_VERTEX = /* glsl */ `
    varying vec2 vUv2;
    void main() {
      vUv2 = uv;
      vec4 w = modelViewMatrix * vec4(position, 1.);
      vDepth = -w.z;
      gl_Position = projectionMatrix * w;
    }`;

  /** Most shapes are moved in shaders or span the whole board, so three's culling is switched off. */
  const place = <T extends Mesh | Points | LineLoop | LineSegments>(object: T, parent: Scene | Group = scene) => {
    object.frustumCulled = false;
    parent.add(object);
    return object;
  };
  const points = (positions: ArrayLike<number>) => {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(positions, 3));
    return g;
  };

  /* ---------- the board ---------- */

  const vias: number[] = [];
  for (let x = -190; x <= 190; x += 6) for (let z = -180; z <= 180; z += 6) vias.push(x + 3, 0, z + 3);
  place(
    new Points(
      points(vias),
      material(
        `void main() {
          vec4 w = modelViewMatrix * vec4(position, 1.);
          vDepth = -w.z; vGround = position.xz;
          gl_Position = projectionMatrix * w;
          gl_PointSize = clamp(150. / vDepth, 1., 5.);
        }`,
        `void main() {
          if (length(gl_PointCoord - .5) > .5) discard;
          vec3 c = mix(vec3(.10, .13, .07), vec3(.22, .33, .12), powered(vGround)) + LIME * wave(vGround);
          gl_FragColor = vec4(c, 1.) * exp(-vDepth * uFog);
        }`,
        glow,
      ),
    ),
  );

  const matrix = new Matrix4();
  const noTurn = new Quaternion();

  // Thin traces that wander over the board and keep clear of the main wire.
  const traces: Point[][] = [];
  const segments: [number, number, number, number][] = [];
  for (let i = 0; i < 330; i++) {
    let x = Math.round((random() - 0.5) * 60) * 6;
    let z = Math.round((random() - 0.5) * 56) * 6;
    let horizontal = random() > 0.5;
    const trace: Point[] = [[x, z]];
    for (let k = 0; k < 3 + random() * 4; k++) {
      const step = (1 + Math.floor(random() * 4)) * 6 * (random() > 0.5 ? 1 : -1);
      const toX = horizontal ? x + step : x;
      const toZ = horizontal ? z : z + step;
      if (range(5).some((j) => nearest(mix(x, toX, j / 4), mix(z, toZ, j / 4)).distance < 7)) break;
      segments.push([x, z, toX, toZ]);
      x = toX;
      z = toZ;
      trace.push([x, z]);
      horizontal = !horizontal;
    }
    if (trace.length > 2) traces.push(trace);
  }
  const traceMesh = new InstancedMesh(
    new PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    material(
      `void main() {
        vec4 p = instanceMatrix * vec4(position, 1.);
        vGround = p.xz;
        vec4 w = modelViewMatrix * p;
        vDepth = -w.z;
        gl_Position = projectionMatrix * w;
      }`,
      `void main() {
        vec3 c = mix(vec3(.05, .07, .035), vec3(.17, .27, .09), powered(vGround)) + LIME * wave(vGround) * .9;
        gl_FragColor = vec4(c, 1.) * exp(-vDepth * uFog);
      }`,
      glow,
    ),
    segments.length,
  );
  segments.forEach(([a, b, c, d], i) => {
    matrix.compose(v3((a + c) / 2, 0.02, (b + d) / 2), noTurn, v3(Math.abs(c - a) + 0.34, 1, Math.abs(d - b) + 0.34));
    traceMesh.setMatrixAt(i, matrix);
  });
  place(traceMesh);

  /** Boxes whose edges are drawn in the shader, so lines stay crisp at every distance. */
  const blockMaterial = (heat = 0) =>
    material(
      `varying vec2 vFace, vSize; varying vec3 vNormal2;
      void main() {
        mat4 m = mat4(1.);
        #ifdef USE_INSTANCING
        m = instanceMatrix;
        #endif
        mat4 full = modelMatrix * m;
        vec3 s = vec3(length(full[0].xyz), length(full[1].xyz), length(full[2].xyz));
        vNormal2 = normal;
        vSize = abs(normal.y) > .5 ? s.xz : abs(normal.x) > .5 ? s.zy : s.xy;
        vFace = uv * vSize;
        vec4 g = full * vec4(position, 1.);
        vGround = g.xz;
        vec4 w = viewMatrix * g;
        vDepth = -w.z;
        gl_Position = projectionMatrix * w;
      }`,
      `varying vec2 vFace, vSize; varying vec3 vNormal2;
      void main() {
        vec2 e = min(vFace, vSize - vFace);
        float k = min(e.x, e.y), width = max(.07, vDepth * .0016);
        float line = 1. - smoothstep(width * .5, width, k);
        if (vNormal2.y > .5) {
          float inner = abs(k - min(vSize.x, vSize.y) * .16);
          line = max(line, .45 * (1. - smoothstep(width * .4, width * .8, inner)));
        }
        vec3 c = mix(vec3(.02, .026, .014), vec3(.035, .05, .022), vNormal2.y);
        c += line * mix(vec3(.09, .12, .06), vec3(.36, .56, .16) * ${(1 + heat).toFixed(1)}, powered(vGround));
        c += LIME * wave(vGround) * (.12 + line);
        gl_FragColor = vec4(mix(vec3(.02), c, exp(-vDepth * uFog)), 1.);
      }`,
      { transparent: false },
    );

  const insideShape = (x: number, z: number, shape: Point[]) => {
    let inside = false;
    for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
      const [a, b] = toGround(...shape[i]);
      const [u, w] = toGround(...shape[j]);
      if (b > z !== w > z && x < ((u - a) * (z - b)) / (w - b) + a) inside = !inside;
    }
    return inside;
  };
  const logoOutline: Point[] = [[55, 878], [497, 0], [960, 878]];
  const blocks: { x: number; z: number; w: number; h: number; l: number }[] = [];
  for (let i = 0; i < 1500 && blocks.length < 330; i++) {
    const x = (random() - 0.5) * 370;
    const z = (random() - 0.5) * 350;
    const w = 3 + random() * 9;
    const l = 3 + random() * 9;
    const gap = nearest(x, z).distance;
    const blocked =
      gap < 17 ||
      LOGO_SHAPES.some((shape) => insideShape(x, z, shape)) ||
      stations.some(
        (s) =>
          Math.hypot(s.x + s.nx * 12 - x, s.z + s.nz * 12 - z) < 20 || Math.hypot(s.x - s.nx * 24 - x, s.z - s.nz * 24 - z) < 10,
      ) ||
      blocks.some((o) => Math.abs(o.x - x) < (o.w + w) / 2 + 1 && Math.abs(o.z - z) < (o.l + l) / 2 + 1);
    if (blocked) continue;
    const tall = !insideShape(x, z, logoOutline) && gap > 30;
    blocks.push({ x, z, w, l, h: tall ? 1 + random() ** 3 * 20 : 0.6 + random() * 1.8 });
  }
  const blockMesh = new InstancedMesh(new BoxGeometry(1, 1, 1), blockMaterial(), blocks.length);
  blocks.forEach(({ x, z, w, h, l }, i) => {
    matrix.compose(v3(x, h / 2, z), noTurn, v3(w, h, l));
    blockMesh.setMatrixAt(i, matrix);
  });
  place(blockMesh);

  /* ---------- the wire ---------- */

  const ribbon = (line: RoutePoint[], width: number) => {
    const position: number[] = [];
    const distance: number[] = [];
    const side: number[] = [];
    const index: number[] = [];
    line.forEach((p, i) => {
      const next = line[Math.min(i + 1, line.length - 1)];
      const previous = line[Math.max(i - 1, 0)];
      const l = Math.hypot(next.x - previous.x, next.z - previous.z) || 1;
      const nx = ((-(next.z - previous.z) / l) * width) / 2;
      const nz = (((next.x - previous.x) / l) * width) / 2;
      position.push(p.x + nx, 0, p.z + nz, p.x - nx, 0, p.z - nz);
      distance.push(p.d, p.d);
      side.push(1, -1);
      if (i) {
        const k = i * 2;
        index.push(k - 2, k - 1, k, k - 1, k + 1, k);
      }
    });
    const g = points(position);
    g.setAttribute("aAlong", new Float32BufferAttribute(distance, 1));
    g.setAttribute("aSide", new Float32BufferAttribute(side, 1));
    g.setIndex(index);
    return g;
  };
  const WIRE_VERTEX = /* glsl */ `
    attribute float aAlong, aSide;
    varying float vAlong, vSide;
    void main() {
      vAlong = aAlong; vSide = aSide; vGround = position.xz;
      vec4 w = modelViewMatrix * vec4(position, 1.);
      vDepth = -w.z;
      gl_Position = projectionMatrix * w;
    }`;
  // The train needs an unbroken track, so the break in the logo's outline opens only as the logo appears.
  const CUT = `if (abs(vAlong - ${((GAP_START + GAP_END) / 2).toFixed(2)}) < ${((GAP_END - GAP_START) / 2).toFixed(2)} * uLogo) discard;`;
  const lay = (g: BufferGeometry, m: Material, y: number) => {
    const mesh = place(new Mesh(g, m));
    mesh.position.y = y;
    return mesh;
  };
  lay(
    ribbon(route, 1.5),
    material(
      WIRE_VERTEX,
      `varying float vAlong, vSide;
      void main() {
        ${CUT}
        float on = smoothstep(uSignal + .4, uSignal - .4, vAlong);
        float rim = smoothstep(.62, .8, abs(vSide));
        float pulse = pow(.5 + .5 * sin(vAlong * .42 - uTime * 5.), 8.);
        vec3 c = mix(vec3(.10, .15, .05) * (1. + 2. * powered(vGround) * rim), LIME * (.72 + .5 * pulse) + vec3(.3) * pulse, on);
        c += LIME * wave(vGround);
        gl_FragColor = vec4(c * mix(exp(-vDepth * uFog * .6), 1., uLogo), 1.);
      }`,
      { side: DoubleSide },
    ),
    0.06,
  );
  lay(
    ribbon(route, 15),
    material(
      WIRE_VERTEX,
      `varying float vAlong, vSide;
      void main() {
        ${CUT}
        float on = smoothstep(uSignal + 3., uSignal - 3., vAlong);
        float head = exp(-pow((vAlong - uSignal) / 9., 2.));
        float a = pow(1. - abs(vSide), 2.4);
        gl_FragColor = vec4(LIME * a * (on * .2 + head * .42) * exp(-vDepth * uFog * .6) * (1. - .5 * uLogo), 1.);
      }`,
      { side: DoubleSide, ...glow },
    ),
    0.05,
  );

  /* ---------- the logo: three shapes, one for each number ---------- */

  const pour = LOGO_SHAPES.map(() => ({ value: 0 }));
  LOGO_SHAPES.forEach((shape, i) => {
    const outline = new Shape(
      shape.map((p) => {
        const [x, z] = toGround(...p);
        return new Vector2(x, -z);
      }),
    );
    const ys = shape.map((p) => toGround(...p)[1]);
    const top = Math.min(...ys);
    const bottom = Math.max(...ys);
    lay(
      new ShapeGeometry(outline).rotateX(-Math.PI / 2),
      material(
        FLAT_VERTEX,
        `uniform float uPour;
        void main() {
          float level = mix(${(bottom + 3).toFixed(1)}, ${(top - 3).toFixed(1)}, uPour) + sin(vGround.x * .35 + uTime * 2.4) * .7 * (1. - uPour);
          float full = smoothstep(level - .6, level + .6, vGround.y);
          float edge = exp(-abs(vGround.y - level) * .32) * step(.002, uPour) * step(uPour, .998);
          vec3 c = mix(vec3(.02, .03, .012), LIME * .92, full) + vec3(.5, .55, .3) * edge * full + LIME * edge * .3;
          gl_FragColor = vec4(c, 1.);
        }`,
        {},
        { uPour: pour[i] },
      ),
      0.03,
    );
    place(
      new LineLoop(
        new BufferGeometry().setFromPoints(
          shape.map((p) => {
            const [x, z] = toGround(...p);
            return v3(x, 0.08, z);
          }),
        ),
        material(
          FLAT_VERTEX,
          `void main() {
            vec3 c = mix(vec3(.12, .17, .06), vec3(.3, .46, .13), powered(vGround)) + LIME * wave(vGround);
            gl_FragColor = vec4(c, 1.) * mix(exp(-vDepth * uFog), 1.4, uLogo);
          }`,
        ),
      ),
    );
  });

  /* ---------- landmarks and vehicles ---------- */

  const MODEL_VERTEX = /* glsl */ `
    attribute vec2 aTone;
    uniform float uRange;
    varying vec2 vTone; varying vec3 vNormal2; varying float vHeight, vDepth;
    void main() {
      vTone = aTone; vNormal2 = normal; vHeight = position.y;
      vec4 w = modelViewMatrix * vec4(position, 1.);
      vDepth = -w.z / uRange;
      gl_Position = projectionMatrix * w;
    }`;
  /** Light comes from the front left. Landmarks darken towards the ground; vehicles do not. */
  const addModel = (model: Model, reveal: IUniform<number>, vehicle = false) => {
    const group = new Group();
    place(
      new Mesh(
        model.solid,
        new ShaderMaterial({
          side: DoubleSide,
          polygonOffset: true,
          polygonOffsetFactor: 1,
          polygonOffsetUnits: 1,
          uniforms: { ...shared, uReveal: reveal },
          vertexShader: MODEL_VERTEX,
          fragmentShader: `${TONE_GLSL}
            uniform float uReveal, uFog;
            varying vec2 vTone; varying vec3 vNormal2; varying float vHeight, vDepth;
            void main() {
              float r = uReveal * ${REVEAL_HEIGHT.toFixed(1)};
              if (vHeight > r) discard;
              vec3 c = shade(normalize(vNormal2), vTone, ${vehicle ? "9." : "vHeight"});
              c += vec3(.75, 1., .25) * exp(-(r - vHeight) * 2.2) * step(uReveal, .999);
              gl_FragColor = vec4(mix(vec3(.02), c, exp(-max(vDepth - 34., 0.) * uFog * .55)), 1.);
            }`,
        }),
      ),
      group,
    );
    place(
      new LineSegments(
        model.edges,
        new ShaderMaterial({
          transparent: true,
          depthWrite: false,
          uniforms: { uReveal: reveal, uRange: shared.uRange },
          vertexShader: `uniform float uRange; varying float vHeight, vDepth;
            void main() {
              vHeight = position.y;
              vec4 w = modelViewMatrix * vec4(position, 1.);
              vDepth = -w.z / uRange;
              gl_Position = projectionMatrix * w;
            }`,
          fragmentShader: `uniform float uReveal;
            varying float vHeight, vDepth;
            void main() {
              if (vHeight > uReveal * ${REVEAL_HEIGHT.toFixed(1)}) discard;
              gl_FragColor = vec4(.56, .78, .2, .42 * exp(-max(vDepth - 30., 0.) * .03));
            }`,
        }),
      ),
      group,
    );
    return group;
  };

  const pinMaterial = blockMaterial(1);
  const slabMaterial = blockMaterial(0.2);
  const sights: { reveal: { value: number }; model: Group; halo: Mesh; turn: number; outline: Vector3[] }[] = [];
  /** Everything around the logo that has to be in view once the journey is complete. */
  const logoOutline3: Vector3[] = LOGO_SHAPES.flat().map(([x, y]) => {
    const [gx, gz] = toGround(x, y);
    return v3(gx, 0, gz);
  });
  for (const [i, s] of stations.entries()) {
    await nextFrame();
    if (signal.aborted) {
      renderer.dispose();
      return null;
    }
    const base = new Group();
    base.position.set(s.x + s.nx * 14, 0, s.z + s.nz * 14);
    base.rotation.y = Math.atan2(-s.nx, -s.nz);
    const slab = new Mesh(new BoxGeometry(30, 1.3, 13), slabMaterial);
    slab.position.y = 0.65;
    base.add(slab);
    const pins = new InstancedMesh(new BoxGeometry(0.8, 0.35, 1.6), pinMaterial, 24);
    range(24).forEach((k) => {
      matrix.makeTranslation(-13.2 + (k % 12) * 2.4, 0.2, k < 12 ? 7.1 : -7.1);
      pins.setMatrixAt(k, matrix);
    });
    place(pins, base);

    const reveal = { value: 0 };
    const shape = landmarks[i]();
    const model = addModel(shape, reveal);
    model.position.y = 1.3;
    model.scale.setScalar(i === SCENE.lastStop ? 0.94 : 1);
    base.add(model);
    const halo = place(
      new Mesh(
        new PlaneGeometry(58, 34),
        material(
          UV_VERTEX,
          `uniform float uReveal; varying vec2 vUv2;
          void main() {
            float d = length((vUv2 - vec2(.5, .42)) * vec2(1., 1.25));
            gl_FragColor = vec4(LIME * pow(max(0., 1. - d * 2.), 2.) * .15 * uReveal, 1.);
          }`,
          { ...glow, side: DoubleSide },
          { uReveal: reveal },
        ),
      ),
      base,
    );
    halo.position.set(0, 11, -9);
    scene.add(base);
    // The short lead from the wire to the landmark.
    lay(
      ribbon(range(8).map((k) => ({ x: s.x + s.nx * k, z: s.z + s.nz * k, d: s.d })), 0.9),
      material(
        WIRE_VERTEX,
        `varying float vAlong, vSide;
        void main() {
          float on = smoothstep(uSignal + .5, uSignal - .5, vAlong);
          gl_FragColor = vec4(mix(vec3(.12, .18, .06), LIME * .8, on) * exp(-vDepth * uFog), 1.);
        }`,
        { side: DoubleSide },
      ),
      0.055,
    );
    base.updateMatrixWorld(true);
    const outline = extremes(shape.solid).map((p) => p.applyMatrix4(model.matrixWorld));
    const top = Math.max(...outline.map((p) => p.y));
    logoOutline3.push(
      ...[-15, 15].flatMap((x) => [-7, 7].map((z) => base.localToWorld(v3(x, 0, z)))),
      v3(base.position.x, top, base.position.z),
    );
    sights.push({ reveal, model, halo, turn: base.rotation.y, outline });
  }

  await nextFrame();
  const always = { value: 1 };
  const train = range(3).map((i) => {
    const car = addModel(trainCar(i === 0), always, true);
    scene.add(car);
    return car;
  });
  const jet = addModel(plane(), always, true);
  jet.rotation.order = "YZX";
  jet.scale.setScalar(1.05);
  scene.add(jet);
  const contrail = { value: 0 };
  for (const z of [-7.6, 7.6]) {
    const m = place(
      new Mesh(
        new PlaneGeometry(26, 0.3).rotateX(-Math.PI / 2),
        material(
          UV_VERTEX,
          `uniform float uTrail; varying vec2 vUv2;
          void main() { gl_FragColor = vec4(LIME * pow(vUv2.x, 1.6) * .8 * uTrail * (1. - abs(vUv2.y - .5) * 2.), 1.); }`,
          { ...glow, side: DoubleSide },
          { uTrail: contrail },
        ),
      ),
      jet,
    );
    m.position.set(-16.2, -0.35, z);
  }

  // What stands in front of each landmark has to fit on the screen as well.
  const trainShapes = [extremes(trainCar(true).solid), extremes(trainCar(false).solid)];
  const planeShape = extremes(plane().solid);
  sights.forEach(({ outline }, i) => {
    const onTrack = (shape: Vector3[], d: number, y: number, scale = 1) => {
      const { x, z, tx, tz } = positionAt(d);
      const turn = new Quaternion().setFromAxisAngle(v3(0, 1, 0), Math.atan2(-tz, tx));
      const m = new Matrix4().compose(v3(x, y, z), turn, v3(scale, scale, scale));
      outline.push(...shape.map((p) => p.clone().applyMatrix4(m)));
    };
    if (i === SCENE.lastStop) onTrack(planeShape, stations[i].d, 2.05, 1.05);
    else range(3).forEach((k) => onTrack(trainShapes[k ? 1 : 0], stations[i].d + 5.6 - k * 5.7, 0.1));
  });

  /* ---------- lights, dust ---------- */

  const flare = document.createElement("canvas");
  flare.width = flare.height = 128;
  const flareContext = flare.getContext("2d");
  if (flareContext) {
    const g = flareContext.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "#fff");
    g.addColorStop(0.15, "#dcff90");
    g.addColorStop(0.4, "#5d8a1c66");
    g.addColorStop(1, "#0000");
    flareContext.fillStyle = g;
    flareContext.fillRect(0, 0, 128, 128);
  }
  const flareTexture = new CanvasTexture(flare);
  const light = (size: number, parent: Scene | Group, x = 0, y = 0, z = 0) => {
    const sprite = new Sprite(new SpriteMaterial({ map: flareTexture, blending: AdditiveBlending, depthWrite: false, transparent: true }));
    sprite.scale.set(size, size, 1);
    sprite.position.set(x, y, z);
    parent.add(sprite);
    return sprite;
  };
  const headlamp = light(9, scene);
  light(5, jet, 6.9, 0, 0);
  const wingLights = [7.7, -7.7].map((z) => light(2.4, jet, -2.8, 0.2, z));

  const packets = range(90).map((i) => ({ trace: traces[i % traces.length], leg: 0, t: random(), speed: 0.5 + random() }));
  const packetGeometry = points(new Float32Array(packets.length * 3));
  place(
    new Points(
      packetGeometry,
      material(
        `void main() {
          vec4 w = modelViewMatrix * vec4(position, 1.);
          vDepth = -w.z; vGround = position.xz;
          gl_Position = projectionMatrix * w;
          gl_PointSize = clamp(420. / vDepth, 2., 13.);
        }`,
        `void main() {
          float d = length(gl_PointCoord - .5);
          gl_FragColor = vec4(LIME * smoothstep(.5, .0, d) * powered(vGround), 1.) * exp(-vDepth * uFog);
        }`,
        glow,
      ),
    ),
  );
  place(
    new Points(
      points(range(420).flatMap(() => [(random() - 0.5) * 260, 1 + random() * 34, (random() - 0.5) * 240])),
      material(
        `void main() {
          vec3 q = position;
          q.y += sin(uTime * .4 + position.x) * 1.4;
          vec4 w = modelViewMatrix * vec4(q, 1.);
          vDepth = -w.z; vGround = q.xz;
          gl_Position = projectionMatrix * w;
          gl_PointSize = clamp(90. / vDepth, 1., 4.);
        }`,
        `void main() { gl_FragColor = vec4(LIME * .4 * powered(vGround), 1.) * exp(-vDepth * uFog) * (1. - uLogo); }`,
        glow,
      ),
    ),
  );

  /* ---------- camera ---------- */

  let width = 1;
  let height = 1;
  let wide = true;
  let numbers = 0;

  /** Position, target, the share of the screen the view is pushed aside for text, and fog. */
  interface Pose {
    from: Vector3;
    to: Vector3;
    x: number;
    y: number;
    fog: number;
    /** Camera distance compared to the one the scene was designed for. */
    range: number;
  }
  interface Area {
    left: number;
    right: number;
    top: number;
    bottom: number;
  }
  const FAR_INTRO = -2;
  const HALF_VIEW = Math.tan((21 * Math.PI) / 180);
  let layout: Layout = { viewport: 1, header: 70, bars: 86, panelRight: 0, numbersTop: 0 };
  let contact = { top: 0, bottom: 0 };
  let panelTops: number[] = [];

  const forward = new Vector3();
  const right = new Vector3();
  const up = new Vector3();
  const seen = new Vector3();
  /**
   * Moves the camera back (or closer, with `fill`) along its line of sight until every
   * point is inside a part of the screen, and slides the picture there.
   */
  const fit = (pose: Pose, points: Vector3[], area: Area, fill: boolean): Pose => {
    const distance = pose.from.distanceTo(pose.to);
    const focal = height / 2 / HALF_VIEW;
    forward.subVectors(pose.to, pose.from).normalize();
    right.crossVectors(forward, camera.up).normalize();
    up.crossVectors(right, forward);
    /** The space the points take on the screen when the camera is `k` times as far away. */
    const spread = (k: number): Area | null => {
      const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
      for (const p of points) {
        seen.subVectors(p, pose.to);
        const depth = seen.dot(forward) + distance * k;
        if (depth < 1) return null;
        const x = width / 2 + (focal * seen.dot(right)) / depth;
        const y = height / 2 - (focal * seen.dot(up)) / depth;
        box.left = Math.min(box.left, x);
        box.right = Math.max(box.right, x);
        box.top = Math.min(box.top, y);
        box.bottom = Math.max(box.bottom, y);
      }
      return box;
    };
    const fits = (box: Area | null) =>
      box !== null && box.right - box.left <= area.right - area.left && box.bottom - box.top <= area.bottom - area.top;

    let near = fill ? 0.5 : 1;
    if (!fits(spread(near))) {
      let far = 12;
      for (let i = 0; i < 16; i++) {
        const middle = (near + far) / 2;
        if (fits(spread(middle))) far = middle;
        else near = middle;
      }
      near = far;
    }
    const box = spread(near);
    if (!box) return pose;
    // The picture moves left and up by these shares of the screen.
    const centre = (from: number, to: number, start: number, end: number) => (from + to - start - end) / 2;
    const x = fill
      ? centre(box.left, box.right, area.left, area.right) / width
      : clamp(pose.x, (box.right - area.right) / width, (box.left - area.left) / width);
    const y = fill
      ? centre(box.top, box.bottom, area.top, area.bottom) / height
      : clamp(pose.y, (box.bottom - area.bottom) / height, (box.top - area.top) / height);
    return { ...pose, from: pose.to.clone().addScaledVector(forward, -distance * near), x, y, fog: pose.fog / near, range: near };
  };

  const poseFor = (index: number): Pose => {
    const aspect = width / height;
    if (index <= SCENE.opening) {
      const s = positionAt(4);
      return index === FAR_INTRO
        ? { from: v3(s.x + 6, 74, s.z + 30), to: v3(s.x + 16, 0, s.z - 6), x: 0, y: 0, fog: 0.0075, range: 1 }
        : { from: v3(s.x - 30, wide ? 11 : 15, s.z + 34), to: v3(s.x + 24, wide ? 3 : -1, s.z - 34), x: wide ? 0.27 : 0, y: 0, fog: 0.0105, range: 1 };
    }
    if (index === SCENE.contact) {
      const pose = {
        from: v3(Math.sin(shared.uTime.value * 0.05) * 90, 74, 130),
        to: v3(0, 0, 0),
        x: -0.25,
        y: -0.06,
        fog: 0.0022,
        range: 1,
      };
      if (wide) return pose;
      return fit(pose, logoOutline3, { left: 8, right: width - 8, top: contact.top + 8, bottom: contact.bottom - 8 }, true);
    }
    if (index === SCENE.numbers) {
      // Starts straight above the finished logo, then leans over as the numbers come in,
      // so the landmarks around it stand up. Every bit of scroll moves something.
      const distance = Math.max((166 / 2 / HALF_VIEW) * 1.13, 172 / 0.6 / 2 / HALF_VIEW / aspect);
      const lean = mix(0.05, 0.82, ease(numbers));
      const d = distance * mix(1, 1.04, numbers);
      const pose = {
        from: v3(0, Math.cos(lean) * d, Math.sin(lean) * d),
        to: v3(0, 0, mix(0, wide ? -4 : 0, numbers)),
        x: -0.18,
        y: -0.035,
        fog: 0.0008,
        range: 1,
      };
      if (wide) return pose;
      return fit(pose, logoOutline3, { left: 8, right: width - 8, top: layout.header + 8, bottom: layout.numbersTop - 14 }, true);
    }
    const s = stations[index];
    const pose = {
      from: v3(s.x - s.nx * 24 * STOP_DISTANCE, 9.5 * Math.sqrt(STOP_DISTANCE), s.z - s.nz * 24 * STOP_DISTANCE),
      to: v3(s.x + s.nx * 9, 6.9, s.z + s.nz * 9),
      x: -0.238,
      y: 0,
      fog: 0.0105,
      range: 1,
    };
    const { outline } = sights[index];
    if (wide) {
      const area = { left: layout.panelRight + 12, right: width - 12, top: layout.header + 6, bottom: layout.viewport - layout.bars };
      return fit(pose, outline, area, false);
    }
    const tall = layout.viewport;
    // On narrow screens the panel slides up from below. The model stays above it, shrinking
    // to the space that is left, until the panel needs the screen for reading.
    const floor = clamp(panelTops[index] ?? tall, tall * 0.46, Math.min(tall * 0.64, tall - layout.bars));
    return fit(pose, outline, { left: 10, right: width - 10, top: layout.header + 10, bottom: floor - 8 }, true);
  };

  const pointer = new Vector2();
  const drift = new Vector2();
  const onPointer = (e: PointerEvent) => pointer.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5);
  addEventListener("pointermove", onPointer, { passive: true });

  const resize = (next: Layout) => {
    layout = next;
    width = innerWidth;
    height = canvas.clientHeight || innerHeight;
    wide = width > WIDE;
    renderer.setPixelRatio(Math.min(devicePixelRatio, wide ? 1.75 : 2));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
  };
  resize(layout);

  /* ---------- every frame ---------- */

  const from = v3(0, 0, 0);
  const to = v3(0, 0, 0);
  const around = new Spherical();
  const lahore = stations[SCENE.lastStop - 1].d;
  const germany = stations[SCENE.lastStop].d;
  const runway = 25;
  const altitude = (flight: number) => PLANE_HEIGHT * smooth(0.08, 0.42, flight) * (1 - smooth(0.6, 0.97, flight));

  const frame = ({ time, scene: at, numbers: progress, intro, power, panelTops: tops, contactTop, contactHeight }: Frame) => {
    panelTops = tops;
    contact = { top: contactTop, bottom: contactTop + contactHeight };
    shared.uTime.value = time;
    shared.uPower.value = power;
    numbers = progress;

    const leaving = Math.floor(at + 0.05);
    const i = clamp(leaving, FAR_INTRO, SCENE.numbers);
    const inContact = at >= SCENE.contact;
    // Each stop rests for a tenth of the way, so the camera settles before it moves on.
    const t = inContact ? 0 : clamp((at - i - 0.05) / 0.9);
    const travel = ease(t);
    const rest = t > 0 ? 0 : at - i;
    const a = poseFor(inContact ? SCENE.contact : i);
    const b = poseFor(Math.min(SCENE.numbers, i + 1));

    // The train runs to Lahore and waits there; the plane does the last leg.
    const flying = i === SCENE.lastStop - 1;
    const trainAt =
      i < 0 ? mix(0, stations[0].d, i === SCENE.opening ? travel : 0) : i < SCENE.lastStop - 1 ? mix(stations[i].d, stations[i + 1].d, travel) : lahore;
    const flight = flying ? travel : i >= SCENE.lastStop ? 1 : 0;
    const planeAt = mix(lahore + runway, germany, flight);
    const lift = altitude(flight);
    const carrier = flying ? planeAt : trainAt;

    shared.uSignal.value =
      i < SCENE.lastStop - 1
        ? trainAt + 9
        : flying
          ? mix(lahore + 9, planeAt + 5, smooth(0, 0.12, flight))
          : i === SCENE.lastStop
            ? mix(germany + 5, ROUTE_LENGTH, smooth(0.3, 0.85, t))
            : ROUTE_LENGTH;
    const logo = inContact || i === SCENE.numbers ? 1 : i === SCENE.lastStop ? smooth(FACING_LOGO, 1, t) : 0;
    shared.uLogo.value = logo;
    pour.forEach((p, n) => (p.value = inContact ? 1 : i === SCENE.numbers ? ease(numberProgress(n, progress)) : 0));

    const toLogo = i === SCENE.lastStop && t > 0;
    from.lerpVectors(a.from, b.from, travel);
    to.lerpVectors(a.to, b.to, travel);
    let shiftX = mix(a.x, b.x, travel);
    let shiftY = mix(a.y, b.y, travel);
    let fog = mix(a.fog, b.fog, travel);
    if (toLogo) {
      const start = around.setFromVector3(from.subVectors(a.from, a.to));
      const [distance, tilt] = [start.radius, start.phi];
      // Keeps turning the way the plane came in.
      const heading = start.theta > 0 ? start.theta - 2 * Math.PI : start.theta;
      const end = around.setFromVector3(from.subVectors(b.from, b.to));
      const back = smooth(0.06, 0.94, t);
      // Up over the roofs first, then all the way to the view from above.
      const over = mix(mix(tilt, 0.95, smooth(0, 0.42, t)), end.phi, smooth(0.36, 1, t));
      around.set(distance * (end.radius / distance) ** back, over, mix(heading, end.theta, smooth(0, FACING_LOGO, t)));
      to.lerpVectors(a.to, b.to, smooth(0.4, 1, t));
      from.setFromSpherical(around).add(to);
      fog = a.fog * (b.fog / a.fog) ** back;
    }
    if (i >= 0 && i < SCENE.lastStop) {
      // Between stops the camera drops behind the train or plane.
      const chase = smooth(0, 0.3, t) * (1 - smooth(0.7, 1, t));
      const here = positionAt(carrier);
      const behind = positionAt(carrier - (flying ? 27 : 20));
      const ahead = positionAt(carrier + 13);
      const aside = flying ? 8 : 3;
      const chasing: Pose = {
        from: v3(behind.x - here.tz * aside, 8.4 + lift * 0.95, behind.z + here.tx * aside),
        to: v3(ahead.x, 1.6 + lift * 0.9, ahead.z),
        x: 0,
        y: 0,
        fog: 0.0105,
        range: 1,
      };
      let view = chasing;
      if (camera.aspect < 1) {
        // Narrow screens look straight at the train or plane and keep all of it in view.
        chasing.to.set(here.x, 1.6 + lift, here.z);
        const floor = 0.1 + lift;
        const ends = [-9.5, 0, 9.5].map((d) => positionAt(carrier + d));
        const whole = ends.flatMap((p) => [v3(p.x, floor, p.z), v3(p.x, floor + 5, p.z)]);
        if (flying) whole.push(...[-8.5, 8.5].map((w) => v3(here.x - here.tz * w, floor + 2, here.z + here.tx * w)));
        const area = { left: 14, right: width - 14, top: layout.header + 10, bottom: layout.viewport - layout.bars - 10 };
        view = fit(chasing, whole, area, false);
      }
      from.lerp(view.from, chase);
      to.lerp(view.to, chase);
      shiftX = mix(shiftX, view.x, chase);
      shiftY = mix(shiftY, view.y, chase);
    }
    if (i === SCENE.opening && t === 0) {
      from.x += Math.sin(time * 0.13) * 2.4;
      from.y += Math.sin(time * 0.17) * 0.8;
    }
    // While a stop is being read, the camera slides slowly past the landmark. The leg before
    // and after it takes up the slide, so there is no step where they meet.
    const slide = (stop: number, amount: number) => {
      const s = stations[stop];
      if (!s) return;
      from.x -= s.nz * amount * 46;
      from.z += s.nx * amount * 46;
    };
    if (t === 0) slide(i, rest);
    else {
      slide(i, 0.05 * (1 - travel));
      slide(i + 1, -0.05 * travel);
    }
    if (intro < 1) {
      const far = poseFor(FAR_INTRO);
      const k = 1 - Math.pow(1 - intro, 3);
      from.lerpVectors(far.from, from.clone(), k);
      to.lerpVectors(far.to, to.clone(), k);
    }
    drift.lerp(pointer, 0.05);
    const sway = !wide ? 0.3 : inContact ? 0.4 : i === SCENE.numbers ? 0 : i === SCENE.lastStop ? 1 - smooth(0.05, 0.5, t) : 1;
    camera.position.set(from.x + drift.x * 4 * sway, from.y - drift.y * 2 * sway, from.z);
    camera.lookAt(to);
    shared.uFog.value = fog;
    shared.uRange.value = mix(a.range, b.range, travel);
    camera.setViewOffset(width, height, shiftX * width, shiftY * height, width, height);

    sights.forEach((sight, k) => {
      // Around the logo, the six landmarks rise one after another.
      const aroundLogo = i === SCENE.numbers && !inContact;
      sight.reveal.value = inContact ? 1 : aroundLogo ? smooth(0.12 + k * 0.1, 0.36 + k * 0.1, progress) : toLogo && k === i ? 1 - smooth(0.55, 0.9, t) : 1 - smooth(0.16, 0.6, Math.abs(at - k));
      sight.model.visible = sight.reveal.value > 0;
      sight.halo.visible = sight.model.visible && !inContact && !aroundLogo;
      sight.model.rotation.y = inContact || aroundLogo ? -sight.turn : 0;
    });

    const vehicles = logo < 0.5;
    // The parked plane makes room for the logo.
    jet.scale.setScalar(1 - smooth(0, 0.5, logo) * 0.999);
    train.forEach((car, k) => {
      const d = trainAt + 5.6 - k * 5.7;
      // Both ends of a car follow the track, so it turns smoothly through the corners.
      const back = positionAt(d - 1.8);
      const front = positionAt(d + 1.8);
      car.position.set((back.x + front.x) / 2, 0.1, (back.z + front.z) / 2);
      car.rotation.y = Math.atan2(back.z - front.z, front.x - back.x);
      car.visible = d > 0 && vehicles && power > 20 && (wide || at > -0.8);
    });
    const lampAt = positionAt(trainAt + 9);
    headlamp.position.set(lampAt.x, 1.6 + train[0].position.y, lampAt.z);
    headlamp.visible = train[0].visible;
    headlamp.scale.setScalar(8.5 + Math.sin(time * 9) * 0.5);

    const tail = positionAt(planeAt - 6);
    const nose = positionAt(planeAt + 6);
    const middle = positionAt(planeAt);
    const step = 0.012;
    jet.visible = at > 2.9 && vehicles;
    jet.position.set(mix(middle.x, (tail.x + nose.x) / 2, 0.5), 2.05 + lift, mix(middle.z, (tail.z + nose.z) / 2, 0.5));
    jet.rotation.y = Math.atan2(-(nose.z - tail.z), nose.x - tail.x);
    jet.rotation.z = Math.atan((altitude(clamp(flight + step)) - altitude(clamp(flight - step))) / (2 * step * (germany - lahore - runway)));
    jet.rotation.x = clamp((tail.tx * nose.tz - tail.tz * nose.tx) * 0.75, -0.6, 0.6);
    contrail.value = clamp(lift / 9);
    wingLights.forEach((l) => (l.material.opacity = Math.sin(time * 6) > 0.2 ? 1 : 0.15));

    const p = packetGeometry.attributes.position;
    packets.forEach((packet, k) => {
      packet.t += 0.016 * packet.speed;
      if (packet.t >= 1) {
        packet.t = 0;
        packet.leg = (packet.leg + 1) % (packet.trace.length - 1);
      }
      const start = packet.trace[packet.leg];
      const end = packet.trace[packet.leg + 1];
      p.setXYZ(k, mix(start[0], end[0], packet.t), 0.1, mix(start[1], end[1], packet.t));
    });
    p.needsUpdate = true;

    renderer.render(scene, camera);
  };

  const dispose = () => {
    removeEventListener("pointermove", onPointer);
    scene.traverse((object) => {
      if (!(object instanceof Mesh || object instanceof Points || object instanceof LineSegments || object instanceof LineLoop || object instanceof Sprite)) return;
      object.geometry.dispose();
      for (const m of [object.material].flat() as Material[]) m.dispose();
    });
    flareTexture.dispose();
    renderer.dispose();
  };

  // Compile everything now, so the first visit to a stop does not stutter.
  await renderer.compileAsync(scene, camera);
  if (signal.aborted) {
    dispose();
    return null;
  }
  return { frame, resize, dispose };
};

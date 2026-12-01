/**
 * Three.js Engine Adapter + Offline 3D WebGL/Canvas3D Fallback Engine
 * - Uses native global THREE if available in the browser (e.g., via CDN or local npm bundle).
 * - Automatically falls back to the built-in 3D Perspective Mesh/Light/Fog Engine when offline
 *   or in restricted sandbox environments so the 3D game always renders and plays at 60 FPS.
 */

const win = (typeof window !== 'undefined' ? window : globalThis) as any;

export class Vector2 {
  public x: number;
  public y: number;
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
  }
  set(x: number, y: number): this {
    this.x = x;
    this.y = y;
    return this;
  }
  clone(): Vector2 {
    return new Vector2(this.x, this.y);
  }
}

export class Vector3 {
  public x: number;
  public y: number;
  public z: number;
  constructor(x = 0, y = 0, z = 0) {
    this.x = x;
    this.y = y;
    this.z = z;
  }
  set(x: number, y: number, z: number): this {
    this.x = x;
    this.y = y;
    this.z = z;
    return this;
  }
  copy(v: Vector3): this {
    this.x = v.x;
    this.y = v.y;
    this.z = v.z;
    return this;
  }
  clone(): Vector3 {
    return new Vector3(this.x, this.y, this.z);
  }
  add(v: Vector3): this {
    this.x += v.x;
    this.y += v.y;
    this.z += v.z;
    return this;
  }
  addScaledVector(v: Vector3, s: number): this {
    this.x += v.x * s;
    this.y += v.y * s;
    this.z += v.z * s;
    return this;
  }
  sub(v: Vector3): this {
    this.x -= v.x;
    this.y -= v.y;
    this.z -= v.z;
    return this;
  }
  subVectors(a: Vector3, b: Vector3): this {
    this.x = a.x - b.x;
    this.y = a.y - b.y;
    this.z = a.z - b.z;
    return this;
  }
  multiplyScalar(s: number): this {
    this.x *= s;
    this.y *= s;
    this.z *= s;
    return this;
  }
  length(): number {
    return Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
  }
  lengthSq(): number {
    return this.x * this.x + this.y * this.y + this.z * this.z;
  }
  normalize(): this {
    const len = this.length();
    if (len > 1e-6) {
      this.x /= len;
      this.y /= len;
      this.z /= len;
    }
    return this;
  }
  distanceTo(v: Vector3): number {
    const dx = this.x - v.x;
    const dy = this.y - v.y;
    const dz = this.z - v.z;
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }
  lerp(v: Vector3, alpha: number): this {
    this.x += (v.x - this.x) * alpha;
    this.y += (v.y - this.y) * alpha;
    this.z += (v.z - this.z) * alpha;
    return this;
  }
  dot(v: Vector3): number {
    return this.x * v.x + this.y * v.y + this.z * v.z;
  }
  crossVectors(a: Vector3, b: Vector3): this {
    const ax = a.x, ay = a.y, az = a.z;
    const bx = b.x, by = b.y, bz = b.z;
    this.x = ay * bz - az * by;
    this.y = az * bx - ax * bz;
    this.z = ax * by - ay * bx;
    return this;
  }
}

export class Euler {
  public x: number;
  public y: number;
  public z: number;
  public order: string;
  constructor(x = 0, y = 0, z = 0, order = 'XYZ') {
    this.x = x;
    this.y = y;
    this.z = z;
    this.order = order;
  }
  set(x: number, y: number, z: number): this {
    this.x = x;
    this.y = y;
    this.z = z;
    return this;
  }
  copy(e: Euler): this {
    this.x = e.x;
    this.y = e.y;
    this.z = e.z;
    return this;
  }
}

export class Color {
  public r = 1;
  public g = 1;
  public b = 1;
  constructor(color?: number | string | Color) {
    if (color !== undefined) this.set(color);
  }
  set(color: number | string | Color): this {
    if (typeof color === 'number') {
      this.setHex(color);
    } else if (typeof color === 'string') {
      const m = /^#?([0-9a-f]{6})$/i.exec(color);
      if (m) this.setHex(parseInt(m[1], 16));
    } else if (color instanceof Color) {
      this.r = color.r;
      this.g = color.g;
      this.b = color.b;
    }
    return this;
  }
  setHex(hex: number): this {
    const h = Math.floor(hex);
    this.r = ((h >> 16) & 255) / 255;
    this.g = ((h >> 8) & 255) / 255;
    this.b = (h & 255) / 255;
    return this;
  }
  getHex(): number {
    return ((Math.round(this.r * 255) << 16) | (Math.round(this.g * 255) << 8) | Math.round(this.b * 255));
  }
  getStyle(): string {
    return `rgb(${Math.round(this.r * 255)},${Math.round(this.g * 255)},${Math.round(this.b * 255)})`;
  }
  clone(): Color {
    const c = new Color();
    c.r = this.r;
    c.g = this.g;
    c.b = this.b;
    return c;
  }
}

export class FogExp2 {
  public color: Color;
  public density: number;
  constructor(color: number | string, density = 0.015) {
    this.color = new Color(color);
    this.density = density;
  }
}

export class Fog {
  public color: Color;
  public near: number;
  public far: number;
  constructor(color: number | string, near = 10, far = 100) {
    this.color = new Color(color);
    this.near = near;
    this.far = far;
  }
}

export interface Face3D {
  a: number;
  b: number;
  c: number;
}

export class BufferGeometry {
  public vertices: Vector3[] = [];
  public faces: Face3D[] = [];
  public boundingSphereRadius = 1.5;
  public attributes: Record<string, any> = {};
  public parameters: any = {};

  setAttribute(name: string, attr: any): this {
    this.attributes[name] = attr;
    if (name === 'position' && attr.array) {
      this.vertices = [];
      for (let i = 0; i < attr.array.length; i += 3) {
        this.vertices.push(new Vector3(attr.array[i], attr.array[i + 1], attr.array[i + 2]));
      }
    }
    return this;
  }
  computeVertexNormals(): void {}
  dispose(): void {}
}

export class Float32BufferAttribute {
  public array: Float32Array;
  public itemSize: number;
  public needsUpdate = false;
  constructor(array: number[] | Float32Array, itemSize: number) {
    this.array = array instanceof Float32Array ? array : new Float32Array(array);
    this.itemSize = itemSize;
  }
}

export class BoxGeometry extends BufferGeometry {
  constructor(width = 1, height = 1, depth = 1) {
    super();
    this.parameters = { width, height, depth };
    const hw = width * 0.5;
    const hh = height * 0.5;
    const hd = depth * 0.5;
    this.boundingSphereRadius = Math.sqrt(hw * hw + hh * hh + hd * hd);
    this.vertices = [
      new Vector3(-hw, -hh,  hd),
      new Vector3( hw, -hh,  hd),
      new Vector3( hw,  hh,  hd),
      new Vector3(-hw,  hh,  hd),
      new Vector3(-hw, -hh, -hd),
      new Vector3( hw, -hh, -hd),
      new Vector3( hw,  hh, -hd),
      new Vector3(-hw,  hh, -hd)
    ];
    this.faces = [
      { a: 0, b: 1, c: 2 }, { a: 0, b: 2, c: 3 }, // front
      { a: 1, b: 5, c: 6 }, { a: 1, b: 6, c: 2 }, // right
      { a: 5, b: 4, c: 7 }, { a: 5, b: 7, c: 6 }, // back
      { a: 4, b: 0, c: 3 }, { a: 4, b: 3, c: 7 }, // left
      { a: 3, b: 2, c: 6 }, { a: 3, b: 6, c: 7 }, // top
      { a: 4, b: 5, c: 1 }, { a: 4, b: 1, c: 0 }  // bottom
    ];
  }
}

export class PlaneGeometry extends BufferGeometry {
  constructor(width = 1, height = 1, widthSegments = 1, heightSegments = 1) {
    super();
    this.parameters = { width, height };
    const segX = Math.min(Math.max(1, widthSegments), 14);
    const segY = Math.min(Math.max(1, heightSegments), 14);
    const hw = width * 0.5;
    const hh = height * 0.5;
    this.boundingSphereRadius = Math.sqrt(hw * hw + hh * hh);

    for (let iy = 0; iy <= segY; iy++) {
      const y = (iy / segY - 0.5) * height;
      for (let ix = 0; ix <= segX; ix++) {
        const x = (ix / segX - 0.5) * width;
        this.vertices.push(new Vector3(x, -y, 0));
      }
    }
    for (let iy = 0; iy < segY; iy++) {
      for (let ix = 0; ix < segX; ix++) {
        const a = ix + (segX + 1) * iy;
        const b = ix + (segX + 1) * (iy + 1);
        const c = (ix + 1) + (segX + 1) * (iy + 1);
        const d = (ix + 1) + (segX + 1) * iy;
        this.faces.push({ a, b, d: c } as any);
        this.faces[this.faces.length - 1] = { a, b, c: d };
        this.faces.push({ a: b, b: c, c: d });
      }
    }
  }
}

export class CylinderGeometry extends BufferGeometry {
  constructor(radiusTop = 1, radiusBottom = 1, height = 1, radialSegments = 8) {
    super();
    this.parameters = { radiusTop, radiusBottom, height };
    const segs = Math.min(Math.max(5, radialSegments), 12);
    const hh = height * 0.5;
    this.boundingSphereRadius = Math.max(radiusTop, radiusBottom, hh) * 1.4;

    for (let i = 0; i < segs; i++) {
      const theta = (i / segs) * Math.PI * 2;
      const c = Math.cos(theta);
      const s = Math.sin(theta);
      this.vertices.push(new Vector3(c * radiusTop, hh, s * radiusTop));
      this.vertices.push(new Vector3(c * radiusBottom, -hh, s * radiusBottom));
    }
    const topCenter = this.vertices.length;
    this.vertices.push(new Vector3(0, hh, 0));
    const botCenter = this.vertices.length;
    this.vertices.push(new Vector3(0, -hh, 0));

    for (let i = 0; i < segs; i++) {
      const next = (i + 1) % segs;
      const t0 = i * 2;
      const b0 = i * 2 + 1;
      const t1 = next * 2;
      const b1 = next * 2 + 1;
      this.faces.push({ a: t0, b: b0, c: t1 });
      this.faces.push({ a: b0, b: b1, c: t1 });
      if (radiusTop > 0.01) this.faces.push({ a: topCenter, b: t0, c: t1 });
      if (radiusBottom > 0.01) this.faces.push({ a: botCenter, b: b1, c: b0 });
    }
  }
}

export class ConeGeometry extends CylinderGeometry {
  constructor(radius = 1, height = 1, radialSegments = 8) {
    super(0.0, radius, height, radialSegments);
  }
}

export class SphereGeometry extends BufferGeometry {
  constructor(radius = 1, widthSegments = 8, heightSegments = 6) {
    super();
    this.parameters = { radius };
    this.boundingSphereRadius = radius;
    const wSeg = Math.min(Math.max(5, widthSegments), 10);
    const hSeg = Math.min(Math.max(4, heightSegments), 8);

    for (let y = 0; y <= hSeg; y++) {
      const v = y / hSeg;
      const phi = v * Math.PI;
      for (let x = 0; x <= wSeg; x++) {
        const u = x / wSeg;
        const theta = u * Math.PI * 2;
        const vx = -radius * Math.cos(theta) * Math.sin(phi);
        const vy = radius * Math.cos(phi);
        const vz = radius * Math.sin(theta) * Math.sin(phi);
        this.vertices.push(new Vector3(vx, vy, vz));
      }
    }
    for (let y = 0; y < hSeg; y++) {
      for (let x = 0; x < wSeg; x++) {
        const a = y * (wSeg + 1) + x;
        const b = a + wSeg + 1;
        const c = a + 1;
        const d = b + 1;
        if (y !== 0) this.faces.push({ a, b, c });
        if (y !== hSeg - 1) this.faces.push({ a: c, b, c: d });
      }
    }
  }
}

export class OctahedronGeometry extends SphereGeometry {
  constructor(radius = 1) {
    super(radius, 4, 2);
  }
}

export class DodecahedronGeometry extends SphereGeometry {
  constructor(radius = 1) {
    super(radius, 6, 4);
  }
}

export class RingGeometry extends BufferGeometry {
  constructor(innerRadius = 0.5, outerRadius = 1, thetaSegments = 12) {
    super();
    this.parameters = { innerRadius, outerRadius };
    this.boundingSphereRadius = outerRadius;
    const segs = Math.min(Math.max(6, thetaSegments), 16);
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      this.vertices.push(new Vector3(c * innerRadius, s * innerRadius, 0));
      this.vertices.push(new Vector3(c * outerRadius, s * outerRadius, 0));
    }
    for (let i = 0; i < segs; i++) {
      const next = (i + 1) % segs;
      const i0 = i * 2;
      const o0 = i * 2 + 1;
      const i1 = next * 2;
      const o1 = next * 2 + 1;
      this.faces.push({ a: i0, b: o0, c: o1 });
      this.faces.push({ a: i0, b: o1, c: i1 });
    }
  }
}

export class TorusGeometry extends RingGeometry {
  constructor(radius = 1, tube = 0.25, radialSegments = 8, tubularSegments = 12) {
    super(Math.max(0.05, radius - tube), radius + tube, tubularSegments);
  }
}

export class Material {
  public color: Color = new Color(0xffffff);
  public emissive: Color = new Color(0x000000);
  public emissiveIntensity = 0;
  public roughness = 0.7;
  public metalness = 0.2;
  public opacity = 1;
  public transparent = false;
  public wireframe = false;
  public side = 0;
  public size = 0.15;
  public blending = 1;
  public depthWrite = true;
  constructor(params: Record<string, any> = {}) {
    if (params.color !== undefined) this.color.set(params.color);
    if (params.emissive !== undefined) this.emissive.set(params.emissive);
    if (params.emissiveIntensity !== undefined) this.emissiveIntensity = params.emissiveIntensity;
    if (params.roughness !== undefined) this.roughness = params.roughness;
    if (params.metalness !== undefined) this.metalness = params.metalness;
    if (params.opacity !== undefined) this.opacity = params.opacity;
    if (params.transparent !== undefined) this.transparent = params.transparent;
    if (params.wireframe !== undefined) this.wireframe = params.wireframe;
    if (params.side !== undefined) this.side = params.side;
    if (params.size !== undefined) this.size = params.size;
    if (params.blending !== undefined) this.blending = params.blending;
  }
  dispose(): void {}
}

export class MeshStandardMaterial extends Material {}
export class MeshBasicMaterial extends Material {}
export class MeshLambertMaterial extends Material {}
export class MeshPhongMaterial extends Material {}
export class PointsMaterial extends Material {}

export class Object3D {
  public position = new Vector3(0, 0, 0);
  public rotation = new Euler(0, 0, 0);
  public scale = new Vector3(1, 1, 1);
  public children: Object3D[] = [];
  public parent: Object3D | null = null;
  public visible = true;
  public castShadow = false;
  public receiveShadow = false;
  public userData: Record<string, any> = {};
  public name = '';

  add(...objs: Object3D[]): this {
    for (const o of objs) {
      if (!o) continue;
      if (o.parent) o.parent.remove(o);
      o.parent = this;
      this.children.push(o);
    }
    return this;
  }

  remove(...objs: Object3D[]): this {
    for (const o of objs) {
      const idx = this.children.indexOf(o);
      if (idx !== -1) {
        this.children.splice(idx, 1);
        o.parent = null;
      }
    }
    return this;
  }

  lookAt(x: number | Vector3, y?: number, z?: number): void {
    const tx = typeof x === 'number' ? x : x.x;
    const ty = typeof x === 'number' ? (y ?? 0) : x.y;
    const tz = typeof x === 'number' ? (z ?? 0) : x.z;
    const dx = tx - this.position.x;
    const dy = ty - this.position.y;
    const dz = tz - this.position.z;
    this.rotation.y = Math.atan2(dx, dz);
    const horiz = Math.sqrt(dx * dx + dz * dz);
    this.rotation.x = -Math.atan2(dy, Math.max(0.0001, horiz));
    (this as any)._lookTarget = new Vector3(tx, ty, tz);
  }

  traverse(cb: (obj: Object3D) => void): void {
    cb(this);
    for (const c of this.children) c.traverse(cb);
  }
}

export class Group extends Object3D {}

export class Mesh extends Object3D {
  public geometry: BufferGeometry;
  public material: Material;
  constructor(geometry?: BufferGeometry, material?: Material) {
    super();
    this.geometry = geometry ?? new BoxGeometry(1, 1, 1);
    this.material = material ?? new MeshStandardMaterial();
  }
}

export class Points extends Object3D {
  public geometry: BufferGeometry;
  public material: PointsMaterial;
  constructor(geometry?: BufferGeometry, material?: PointsMaterial) {
    super();
    this.geometry = geometry ?? new BufferGeometry();
    this.material = material ?? new PointsMaterial();
  }
}

export class Scene extends Object3D {
  public background: Color | null = new Color(0x090c14);
  public fog: Fog | FogExp2 | null = null;
}

export class PerspectiveCamera extends Object3D {
  public fov: number;
  public aspect: number;
  public near: number;
  public far: number;
  constructor(fov = 60, aspect = 1.77, near = 0.1, far = 250) {
    super();
    this.fov = fov;
    this.aspect = aspect;
    this.near = near;
    this.far = far;
  }
  updateProjectionMatrix(): void {}
}

export class Light extends Object3D {
  public color: Color;
  public intensity: number;
  public distance = 0;
  public shadow: any = {
    mapSize: { width: 1024, height: 1024 },
    camera: { near: 0.5, far: 120, left: -50, right: 50, top: 50, bottom: -50 }
  };
  constructor(color: number | string = 0xffffff, intensity = 1, distance = 0) {
    super();
    this.color = new Color(color);
    this.intensity = intensity;
    this.distance = distance;
  }
}

export class AmbientLight extends Light {}
export class DirectionalLight extends Light {
  public target = new Object3D();
}
export class PointLight extends Light {}
export class HemisphereLight extends Light {
  public groundColor: Color;
  constructor(skyColor: number | string = 0xffffff, groundColor: number | string = 0x222222, intensity = 1) {
    super(skyColor, intensity);
    this.groundColor = new Color(groundColor);
  }
}

export class Clock {
  private lastTime = (typeof performance !== 'undefined' ? performance.now() : Date.now());
  private elapsedTime = 0;
  getDelta(): number {
    const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const dt = Math.min(0.1, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsedTime += dt;
    return dt;
  }
  getElapsedTime(): number {
    return this.elapsedTime;
  }
}

interface RenderTri {
  x0: number; y0: number;
  x1: number; y1: number;
  x2: number; y2: number;
  depth: number;
  fill: string;
  alpha: number;
}

export class WebGLRenderer {
  public domElement: HTMLCanvasElement;
  public shadowMap = { enabled: true, type: 2 };
  public toneMapping = 0;
  public toneMappingExposure = 1.0;
  private ctx: CanvasRenderingContext2D | null = null;
  private width = 1280;
  private height = 720;

  constructor(params: { canvas?: HTMLCanvasElement; antialias?: boolean } = {}) {
    if (params.canvas) {
      this.domElement = params.canvas;
    } else if (typeof document !== 'undefined') {
      this.domElement = document.createElement('canvas');
    } else {
      this.domElement = { width: 1280, height: 720, style: {} } as any;
    }
    if (this.domElement && typeof this.domElement.getContext === 'function') {
      this.ctx = this.domElement.getContext('2d');
    }
  }

  setSize(width: number, height: number): void {
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    if (this.domElement) {
      this.domElement.width = this.width;
      this.domElement.height = this.height;
    }
  }

  setPixelRatio(_ratio: number): void {}

  render(scene: Scene, camera: PerspectiveCamera): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const W = this.width;
    const H = this.height;

    // Sky & Atmospheric Fog backdrop
    const bg = scene.background || new Color(0x090d16);
    const fogColor = scene.fog ? scene.fog.color : bg;
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, bg.getStyle());
    grad.addColorStop(0.55, fogColor.getStyle());
    grad.addColorStop(1, '#11161f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Camera basis vectors
    const camPos = camera.position;
    const lookTarget: Vector3 = (camera as any)._lookTarget || new Vector3(
      camPos.x - Math.sin(camera.rotation.y) * Math.cos(camera.rotation.x),
      camPos.y + Math.sin(camera.rotation.x),
      camPos.z - Math.cos(camera.rotation.y) * Math.cos(camera.rotation.x)
    );
    const forward = new Vector3().subVectors(lookTarget, camPos).normalize();
    const worldUp = new Vector3(0, 1, 0);
    const right = new Vector3().crossVectors(forward, worldUp).normalize();
    if (right.lengthSq() < 0.001) right.set(1, 0, 0);
    const up = new Vector3().crossVectors(right, forward).normalize();

    const fovRad = (camera.fov * Math.PI) / 180;
    const focal = (H * 0.5) / Math.tan(fovRad * 0.5);

    // Collect lights
    const pointLights: PointLight[] = [];
    let dirLight: DirectionalLight | null = null;
    scene.traverse((obj) => {
      if (!obj.visible) return;
      if (obj instanceof PointLight) pointLights.push(obj);
      else if (obj instanceof DirectionalLight) dirLight = obj;
    });

    const lightDir = dirLight
      ? new Vector3(dirLight.position.x, dirLight.position.y, dirLight.position.z).normalize()
      : new Vector3(0.4, 0.85, 0.35).normalize();

    const tris: RenderTri[] = [];
    const particles: { x: number; y: number; r: number; color: string; alpha: number; depth: number }[] = [];

    const transformHierarchy = (
      obj: Object3D,
      px: number, py: number, pz: number,
      ry: number, rx: number, rz: number,
      sx: number, sy: number, sz: number
    ) => {
      if (!obj.visible) return;

      const cosP = Math.cos(ry);
      const sinP = Math.sin(ry);
      const wx = px + (obj.position.x * cosP + obj.position.z * sinP) * sx;
      const wy = py + obj.position.y * sy;
      const wz = pz + (-obj.position.x * sinP + obj.position.z * cosP) * sz;
      const wry = ry + obj.rotation.y;
      const wrx = rx + obj.rotation.x;
      const wrz = rz + obj.rotation.z;
      const wsx = sx * obj.scale.x;
      const wsy = sy * obj.scale.y;
      const wsz = sz * obj.scale.z;

      if (obj instanceof Mesh && obj.geometry && obj.geometry.vertices.length > 0) {
        const geom = obj.geometry;
        const mat = obj.material || new MeshStandardMaterial();

        // Frustum sphere check
        const dxC = wx - camPos.x;
        const dyC = wy - camPos.y;
        const dzC = wz - camPos.z;
        const camZCenter = dxC * forward.x + dyC * forward.y + dzC * forward.z;
        const maxScale = Math.max(wsx, wsy, wsz);
        const radius = geom.boundingSphereRadius * maxScale;

        if (camZCenter + radius > 0.2 && camZCenter - radius < 115) {
          const cy = Math.cos(wry), syRot = Math.sin(wry);
          const cx = Math.cos(wrx), sxRot = Math.sin(wrx);
          const cz = Math.cos(wrz), szRot = Math.sin(wrz);

          const vLen = geom.vertices.length;
          const worldV: Vector3[] = new Array(vLen);
          const camV: Vector3[] = new Array(vLen);
          const screenX: number[] = new Array(vLen);
          const screenY: number[] = new Array(vLen);

          for (let i = 0; i < vLen; i++) {
            const lv = geom.vertices[i];
            let x = lv.x * wsx;
            let y = lv.y * wsy;
            let z = lv.z * wsz;

            // Rotate Z -> X -> Y
            if (wrz !== 0) {
              const nx = x * cz - y * szRot;
              const ny = x * szRot + y * cz;
              x = nx; y = ny;
            }
            if (wrx !== 0) {
              const ny = y * cx - z * sxRot;
              const nz = y * sxRot + z * cx;
              y = ny; z = nz;
            }
            if (wry !== 0) {
              const nx = x * cy + z * syRot;
              const nz = -x * syRot + z * cy;
              x = nx; z = nz;
            }

            const vwx = wx + x;
            const vwy = wy + y;
            const vwz = wz + z;
            worldV[i] = new Vector3(vwx, vwy, vwz);

            const rdx = vwx - camPos.x;
            const rdy = vwy - camPos.y;
            const rdz = vwz - camPos.z;
            const vxCam = rdx * right.x + rdy * right.y + rdz * right.z;
            const vyCam = rdx * up.x + rdy * up.y + rdz * up.z;
            const vzCam = rdx * forward.x + rdy * forward.y + rdz * forward.z;
            camV[i] = new Vector3(vxCam, vyCam, vzCam);

            const safeZ = Math.max(0.25, vzCam);
            screenX[i] = W * 0.5 + (vxCam / safeZ) * focal;
            screenY[i] = H * 0.5 - (vyCam / safeZ) * focal;
          }

          // Point light influence on object center
          let plR = 0, plG = 0, plB = 0;
          for (let p = 0; p < pointLights.length; p++) {
            const pl = pointLights[p];
            if (pl.intensity <= 0) continue;
            const pdx = wx - pl.position.x;
            const pdy = wy - pl.position.y;
            const pdz = wz - pl.position.z;
            const distSq = pdx * pdx + pdy * pdy + pdz * pdz;
            const maxD = pl.distance > 0 ? pl.distance : 18;
            if (distSq < maxD * maxD) {
              const falloff = 1 - Math.sqrt(distSq) / maxD;
              const atten = falloff * falloff * Math.min(0.38, pl.intensity * 0.14);
              plR += pl.color.r * atten;
              plG += pl.color.g * atten;
              plB += pl.color.b * atten;
            }
          }

          const fogFactor = Math.min(0.82, Math.max(0, (camZCenter - 18) / 85));

          for (let f = 0; f < geom.faces.length; f++) {
            const face = geom.faces[f];
            const c0 = camV[face.a];
            const c1 = camV[face.b];
            const c2 = camV[face.c];
            if (!c0 || !c1 || !c2) continue;
            if (c0.z < 0.25 && c1.z < 0.25 && c2.z < 0.25) continue;

            const sx0 = screenX[face.a], sy0 = screenY[face.a];
            const sx1 = screenX[face.b], sy1 = screenY[face.b];
            const sx2 = screenX[face.c], sy2 = screenY[face.c];

            // Backface culling (unless DoubleSide)
            const cross2D = (sx1 - sx0) * (sy2 - sy0) - (sy1 - sy0) * (sx2 - sx0);
            if (mat.side !== 2 && cross2D < -200000) continue;

            const w0 = worldV[face.a], w1 = worldV[face.b], w2 = worldV[face.c];
            const ux = w1.x - w0.x, uy = w1.y - w0.y, uz = w1.z - w0.z;
            const vx = w2.x - w0.x, vy = w2.y - w0.y, vz = w2.z - w0.z;
            let nx = uy * vz - uz * vy;
            let ny = uz * vx - ux * vz;
            let nz = ux * vy - uy * vx;
            const nLen = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
            nx /= nLen; ny /= nLen; nz /= nLen;

            const ndotl = Math.max(0, nx * lightDir.x + ny * lightDir.y + nz * lightDir.z);
            const shade = 0.38 + ndotl * 0.62;

            let r = mat.color.r * shade + mat.emissive.r * (mat.emissiveIntensity || 0.7) + plR;
            let g = mat.color.g * shade + mat.emissive.g * (mat.emissiveIntensity || 0.7) + plG;
            let b = mat.color.b * shade + mat.emissive.b * (mat.emissiveIntensity || 0.7) + plB;

            // Blend with atmospheric fog
            r = r * (1 - fogFactor) + fogColor.r * fogFactor;
            g = g * (1 - fogFactor) + fogColor.g * fogFactor;
            b = b * (1 - fogFactor) + fogColor.b * fogFactor;

            const ri = Math.min(255, Math.max(0, Math.round(r * 255)));
            const gi = Math.min(255, Math.max(0, Math.round(g * 255)));
            const bi = Math.min(255, Math.max(0, Math.round(b * 255)));

            tris.push({
              x0: sx0, y0: sy0,
              x1: sx1, y1: sy1,
              x2: sx2, y2: sy2,
              depth: (c0.z + c1.z + c2.z) * 0.3333,
              fill: `rgb(${ri},${gi},${bi})`,
              alpha: mat.transparent ? mat.opacity : 1
            });
          }
        }
      } else if (obj instanceof Points && obj.geometry) {
        const verts = obj.geometry.vertices;
        const mat = obj.material || new PointsMaterial();
        const col = mat.color.getStyle();
        for (let i = 0; i < verts.length; i++) {
          const v = verts[i];
          const rdx = (wx + v.x) - camPos.x;
          const rdy = (wy + v.y) - camPos.y;
          const rdz = (wz + v.z) - camPos.z;
          const vzCam = rdx * forward.x + rdy * forward.y + rdz * forward.z;
          if (vzCam <= 0.4 || vzCam > 90) continue;
          const vxCam = rdx * right.x + rdy * right.y + rdz * right.z;
          const vyCam = rdx * up.x + rdy * up.y + rdz * up.z;
          const sxP = W * 0.5 + (vxCam / vzCam) * focal;
          const syP = H * 0.5 - (vyCam / vzCam) * focal;
          const rad = Math.max(1.5, ((mat.size || 0.18) * focal) / vzCam);
          particles.push({
            x: sxP,
            y: syP,
            r: Math.min(18, rad),
            color: col,
            alpha: mat.transparent ? mat.opacity : 0.85,
            depth: vzCam
          });
        }
      }

      for (let i = 0; i < obj.children.length; i++) {
        transformHierarchy(obj.children[i], wx, wy, wz, wry, wrx, wrz, wsx, wsy, wsz);
      }
    };

    transformHierarchy(scene, 0, 0, 0, 0, 0, 0, 1, 1, 1);

    // Sort back-to-front (Painter's Algorithm)
    tris.sort((a, b) => b.depth - a.depth);

    for (let i = 0; i < tris.length; i++) {
      const t = tris[i];
      if (t.alpha < 0.99) ctx.globalAlpha = t.alpha;
      ctx.fillStyle = t.fill;
      ctx.strokeStyle = "rgba(8, 12, 20, 0.28)";
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      ctx.moveTo(t.x0, t.y0);
      ctx.lineTo(t.x1, t.y1);
      ctx.lineTo(t.x2, t.y2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (t.alpha < 0.99) ctx.globalAlpha = 1.0;
    }

    // Draw particles
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1.0;
  }
}

export const MathUtils = {
  clamp: (v: number, min: number, max: number) => Math.max(min, Math.min(max, v)),
  lerp: (a: number, b: number, t: number) => a + (b - a) * t,
  degToRad: (d: number) => (d * Math.PI) / 180,
  radToDeg: (r: number) => (r * 180) / Math.PI
};

export const PCFSoftShadowMap = 2;
export const DoubleSide = 2;
export const AdditiveBlending = 2;
export const ACESFilmicToneMapping = 4;

// Export native window.THREE classes if loaded in an online browser, otherwise our built-in 3D engine
const T = win.THREE || {
  Vector2,
  Vector3,
  Euler,
  Color,
  Fog,
  FogExp2,
  BufferGeometry,
  Float32BufferAttribute,
  BoxGeometry,
  PlaneGeometry,
  CylinderGeometry,
  ConeGeometry,
  SphereGeometry,
  OctahedronGeometry,
  DodecahedronGeometry,
  RingGeometry,
  TorusGeometry,
  Material,
  MeshStandardMaterial,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshPhongMaterial,
  PointsMaterial,
  Object3D,
  Group,
  Mesh,
  Points,
  Scene,
  PerspectiveCamera,
  AmbientLight,
  DirectionalLight,
  PointLight,
  HemisphereLight,
  Clock,
  WebGLRenderer,
  MathUtils,
  PCFSoftShadowMap,
  DoubleSide,
  AdditiveBlending,
  ACESFilmicToneMapping
};

export default T;

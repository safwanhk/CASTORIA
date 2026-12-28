import * as THREE from "three";
import { MOON, shared } from "@/components/villa/villa3d/towerSurface";

const RADIUS = 33;

/** The tower never moves, so its moon shadow is drawn once and kept. */
export function drawMoonShadow(
  gl: THREE.WebGLRenderer,
  meshes: THREE.Mesh[],
  size: number,
) {
  const target = new THREE.WebGLRenderTarget(size, size, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
  });
  target.depthTexture = new THREE.DepthTexture(size, size, THREE.UnsignedIntType);
  const cam = new THREE.OrthographicCamera(-RADIUS, RADIUS, RADIUS, -RADIUS, 1, 130);
  cam.position.copy(MOON).multiplyScalar(65);
  cam.lookAt(0, 0, 0);
  cam.updateMatrixWorld();
  const plain = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const group = new THREE.Group();
  for (const m of meshes) {
    const copy = new THREE.Mesh(m.geometry, plain);
    copy.position.copy(m.position);
    copy.scale.copy(m.scale);
    copy.frustumCulled = false;
    group.add(copy);
  }
  const before = gl.getRenderTarget();
  gl.setRenderTarget(target);
  gl.clear();
  gl.render(group, cam);
  gl.setRenderTarget(before);
  plain.dispose();
  shared.uShadowMatrix.value
    .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
    .multiply(cam.projectionMatrix)
    .multiply(cam.matrixWorldInverse);
  shared.uShadowMap.value = target.depthTexture;
  return target;
}

/** Draws the scene upside down below a level plane, for water and polished floors. */
export class PlanarMirror {
  readonly target: THREE.WebGLRenderTarget;
  private readonly cam = new THREE.PerspectiveCamera();
  private readonly plane = new THREE.Plane();
  private readonly clip = new THREE.Vector4();
  private readonly q = new THREE.Vector4();
  private readonly eye = new THREE.Vector3();
  private readonly look = new THREE.Vector3();
  private readonly turn = new THREE.Matrix4();
  private readonly clear = new THREE.Color();

  constructor(size: number) {
    this.target = new THREE.WebGLRenderTarget(size, size, {
      type: THREE.HalfFloatType,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter,
    });
  }

  render(gl: THREE.WebGLRenderer, what: THREE.Object3D, camera: THREE.PerspectiveCamera, y: number) {
    camera.updateMatrixWorld();
    this.eye.setFromMatrixPosition(camera.matrixWorld);
    if (this.eye.y <= y + 0.02) return false;
    this.turn.extractRotation(camera.matrixWorld);
    this.look.set(0, 0, -1).applyMatrix4(this.turn).add(this.eye);
    const cam = this.cam;
    cam.up.set(0, 1, 0).applyMatrix4(this.turn);
    cam.up.y *= -1;
    cam.position.set(this.eye.x, 2 * y - this.eye.y, this.eye.z);
    cam.lookAt(this.look.x, 2 * y - this.look.y, this.look.z);
    cam.near = camera.near;
    cam.far = camera.far;
    cam.updateMatrixWorld();
    cam.projectionMatrix.copy(camera.projectionMatrix);

    shared.uMirrorMatrix.value
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(cam.projectionMatrix)
      .multiply(cam.matrixWorldInverse);

    // Tilt the near plane onto the mirror so nothing below it is drawn
    this.plane.set(new THREE.Vector3(0, 1, 0), -(y + 0.015)).applyMatrix4(cam.matrixWorldInverse);
    const { normal, constant } = this.plane;
    this.clip.set(normal.x, normal.y, normal.z, constant);
    const e = cam.projectionMatrix.elements;
    this.q.set(
      (Math.sign(this.clip.x) + e[8]) / e[0],
      (Math.sign(this.clip.y) + e[9]) / e[5],
      -1,
      (1 + e[10]) / e[14],
    );
    this.clip.multiplyScalar(2 / this.clip.dot(this.q));
    e[2] = this.clip.x;
    e[6] = this.clip.y;
    e[10] = this.clip.z + 1;
    e[14] = this.clip.w;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();

    const before = gl.getRenderTarget();
    const auto = gl.autoClear;
    const alpha = gl.getClearAlpha();
    gl.getClearColor(this.clear);
    const live = shared.uMirrorPlane.value.y;
    const old = shared.uMirror.value;
    // A texture cannot be read while it is being drawn
    shared.uMirrorPlane.value.y = 0;
    shared.uMirror.value = null;
    gl.autoClear = true;
    gl.setClearColor(0x000000, 0);
    gl.setRenderTarget(this.target);
    gl.clear();
    gl.render(what, cam);
    gl.setRenderTarget(before);
    gl.setClearColor(this.clear, alpha);
    gl.autoClear = auto;
    shared.uMirrorPlane.value.y = live;
    shared.uMirror.value = old;
    return true;
  }

  dispose() {
    this.target.dispose();
  }
}

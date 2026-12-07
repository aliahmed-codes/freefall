import * as THREE from "three";
import Motion from "./Motion";
import vertexShader from "./shaders/card.vert.glsl?raw";
import fragmentShader from "./shaders/card.frag.glsl?raw";
import { HELIX, WORKS } from "./config";

const COUNT = WORKS.length;

export default class Helix {
  constructor(scene) {
    this.progress = -3;
    this.target = 0;
    this.spring = { v: 0 };
    this.filter = "All";
    this.focused = -1;
    this.hovered = -1;
    this.ray = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    this.goal = new THREE.Vector3();

    const loader = new THREE.TextureLoader();
    const geometry = new THREE.PlaneGeometry(HELIX.width, HELIX.height, 32, 8);

    this.items = WORKS.map((work, i) => {
      const material = this.createMaterial();
      const mesh = new THREE.Mesh(geometry, material);
      mesh.userData.index = i;
      mesh.frustumCulled = false;
      scene.add(mesh);

      loader.load(`/photos/${work.photo}.jpg`, (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 8;
        material.uniforms.uMap.value = texture;
        material.uniforms.uLoaded.value = 1;
      });

      return { work, mesh, material, hover: 0, focus: 0, match: 1 };
    });
  }

  createMaterial() {
    return new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      side: THREE.DoubleSide,
      uniforms: {
        uMap: { value: null },
        uLoaded: { value: 0 },
        uOpacity: { value: 0 },
        uVelocity: { value: 0 },
        uHover: { value: 0 },
        uTime: { value: 0 },
        uCurve: { value: 1 / HELIX.radius },
        uSize: { value: new THREE.Vector2(HELIX.width, HELIX.height) },
      },
      alphaToCoverage: true,
    });
  }

  static signed(value) {
    return value - COUNT * Math.round(value / COUNT);
  }

  static wrap(value) {
    return ((value % COUNT) + COUNT) % COUNT;
  }

  get speed() {
    return this.spring.v;
  }

  get current() {
    return Helix.wrap(Math.round(this.progress));
  }

  scroll(amount) {
    if (this.focused >= 0) return;
    this.target += amount;
  }

  settle() {
    this.target = Math.round(this.target);
  }

  setFilter(filter) {
    this.filter = filter;
    if (filter === "All") return;

    const current = Math.round(this.target);

    for (let step = 0; step < COUNT; step++) {
      if (WORKS[Helix.wrap(current + step)].kind === filter) {
        this.target = current + step;
        return;
      }
    }
  }

  focus(index) {
    this.focused = index;

    if (index >= 0) {
      const here = Math.round(this.target);
      this.target = here + Helix.signed(index - here);
    }
  }

  hit(pointer, camera) {
    this.mouse.set(pointer.nx, -pointer.ny);
    this.ray.setFromCamera(this.mouse, camera);
    const meshes = this.items
      .filter((item) => item.mesh.visible && item.material.uniforms.uOpacity.value > 0.5)
      .map((item) => item.mesh);
    const hits = this.ray.intersectObjects(meshes);
    return hits.length ? hits[0].object.userData.index : -1;
  }

  update(dt, time, camera, narrow) {
    this.progress = Motion.spring(this.progress, this.target, this.spring, 0.5, dt);
    const velocity = Motion.clamp(this.spring.v * 0.45, -2, 2);
    const radius = narrow ? HELIX.radius * 0.55 : HELIX.radius;

    this.items.forEach((item, i) => {
      const rel = Helix.signed(i - this.progress);
      const angle = rel * HELIX.turn + HELIX.front;
      const focused = i === this.focused;
      const matches = this.filter === "All" || item.work.kind === this.filter;

      item.focus = Motion.damp(item.focus, focused ? 1 : 0, dt, 5);
      item.hover = Motion.damp(item.hover, i === this.hovered && !focused ? 1 : 0, dt, 9);
      item.match = Motion.damp(item.match, matches ? 1 : 0.1, dt, 6);

      item.mesh.position.set(Math.sin(angle) * radius, -rel * HELIX.rise, Math.cos(angle) * radius);
      this.goal.set(0, narrow ? 0 : 0.14, camera.position.z - 5.45);
      item.mesh.position.lerp(this.goal, item.focus);
      item.mesh.rotation.y = Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - item.focus);
      item.mesh.scale.setScalar((narrow ? 0.72 : 1) * (1 + item.hover * 0.07 + item.focus * 0.1));

      const edge = 1 - Motion.smooth(4.4, 6.4, Math.abs(rel));
      const others = this.focused >= 0 && !focused ? 0.1 : 1;
      const facing = Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)));
      const blocking = Math.abs(rel) < 2.5 ? Motion.smooth(0.06, 0.38, facing) : 1;
      const clear = 0.14 + blocking * 0.86;
      const opacity = focused ? 1 : edge * item.match * others * clear;
      const uniforms = item.material.uniforms;

      uniforms.uOpacity.value = Motion.damp(uniforms.uOpacity.value, opacity, dt, 10);
      uniforms.uVelocity.value = velocity * (1 - item.focus);
      uniforms.uHover.value = item.hover;
      uniforms.uTime.value = time + i;
      uniforms.uCurve.value = (1 / radius) * (1 - item.focus) + 0.001;
      item.mesh.renderOrder = focused ? 10 : 0;
      item.material.depthTest = item.focus < 0.5;
      item.material.transparent = uniforms.uOpacity.value < 0.98 || item.focus > 0.01;
      item.mesh.visible = uniforms.uOpacity.value > 0.01;
    });
  }
}

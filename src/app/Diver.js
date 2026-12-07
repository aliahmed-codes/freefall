import * as THREE from "three";
import Motion from "./Motion";
import Puppet from "./Puppet";
import vertexShader from "./shaders/diver.vert.glsl?raw";
import fragmentShader from "./shaders/diver.frag.glsl?raw";
import { DIVER } from "./config";

export default class Diver {
  constructor(scene) {
    this.group = new THREE.Group();
    this.puppet = null;
    this.tilt = { x: 0, y: 0, roll: 0 };
    this.drift = { x: 0, y: 0 };
    this.uniforms = {
      uMap: { value: null },
      uTime: { value: 0 },
      uEffort: { value: 0 },
      uOpacity: { value: 1 },
      uTexel: { value: new THREE.Vector2() },
    };
    this.material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: this.uniforms,
      side: THREE.DoubleSide,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    scene.add(this.group);
  }

  async load() {
    const texture = await new THREE.TextureLoader().loadAsync(DIVER.src);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    this.uniforms.uMap.value = texture;
    this.uniforms.uTexel.value.set(1 / texture.image.width, 1 / texture.image.height);

    const height = (DIVER.width * texture.image.height) / texture.image.width;
    const geometry = new THREE.PlaneGeometry(DIVER.width, height, 120, 64);
    const mesh = new THREE.Mesh(geometry, this.material);
    mesh.frustumCulled = false;
    mesh.renderOrder = 20;
    this.puppet = new Puppet(geometry, DIVER.width, height);
    this.group.add(mesh);
  }

  update(dt, time, speed, pointer, narrow, hidden) {
    if (!this.puppet) return;

    const effort = Motion.clamp(Math.abs(speed) * 0.5, 0, 1.4);

    this.uniforms.uTime.value = time;
    this.uniforms.uEffort.value = effort;
    this.uniforms.uOpacity.value = Motion.damp(this.uniforms.uOpacity.value, hidden ? 0.1 : 1, dt, 6);
    this.puppet.update(time, effort, pointer.nx);

    this.drift.x = Motion.damp(this.drift.x, pointer.nx * 0.45, dt, 1.6);
    this.drift.y = Motion.damp(this.drift.y, -pointer.ny * 0.3 + speed * 0.35, dt, 2.2);
    this.tilt.x = Motion.damp(this.tilt.x, pointer.ny * 0.2 + speed * 0.14, dt, 3);
    this.tilt.y = Motion.damp(this.tilt.y, pointer.nx * 0.34, dt, 2.4);
    this.tilt.roll = Motion.damp(this.tilt.roll, -speed * 0.16 - pointer.nx * 0.12, dt, 2.4);

    this.group.rotation.set(
      this.tilt.x + Math.sin(time * 0.55) * 0.08,
      this.tilt.y + Math.sin(time * 0.37) * 0.2,
      this.tilt.roll + Math.sin(time * 0.62) * 0.09 + Math.sin(time * 1.4) * 0.015
    );
    this.group.position.set(
      this.drift.x + Math.sin(time * 0.41) * 0.3,
      this.drift.y + Math.sin(time * 0.83) * 0.17 + Math.sin(time * 2.4) * 0.025,
      Math.sin(time * 0.29) * 0.45
    );
    this.group.scale.setScalar(narrow ? 0.68 : 1);
  }
}

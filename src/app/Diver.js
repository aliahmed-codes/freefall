import * as THREE from "three";
import Motion from "./Motion";
import vertexShader from "./shaders/diver.vert.glsl?raw";
import fragmentShader from "./shaders/diver.frag.glsl?raw";
import { DIVER } from "./config";

export default class Diver {
  constructor(scene) {
    this.group = new THREE.Group();
    this.tilt = { x: 0, y: 0, roll: 0 };
    this.uniforms = {
      uMap: { value: null },
      uTime: { value: 0 },
      uEffort: { value: 0 },
      uOpacity: { value: 1 },
    };
    this.material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: this.uniforms,
      side: THREE.DoubleSide,
      transparent: true,
    });
    scene.add(this.group);
  }

  async load() {
    const texture = await new THREE.TextureLoader().loadAsync(DIVER.src);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    this.uniforms.uMap.value = texture;

    const aspect = texture.image.height / texture.image.width;
    const geometry = new THREE.PlaneGeometry(DIVER.width, DIVER.width * aspect, 80, 48);
    this.group.add(new THREE.Mesh(geometry, this.material));
  }

  update(dt, time, speed, pointer, narrow, hidden) {
    const effort = Motion.clamp(Math.abs(speed) * 0.5, 0, 1.4);

    this.uniforms.uTime.value = time;
    this.uniforms.uEffort.value = effort;
    this.uniforms.uOpacity.value = Motion.damp(this.uniforms.uOpacity.value, hidden ? 0.1 : 1, dt, 6);

    this.tilt.x = Motion.damp(this.tilt.x, pointer.ny * 0.12 + speed * 0.08, dt, 3);
    this.tilt.y = Motion.damp(this.tilt.y, pointer.nx * 0.22, dt, 3);
    this.tilt.roll = Motion.damp(this.tilt.roll, -speed * 0.09 - pointer.nx * 0.05, dt, 3);

    this.group.rotation.set(this.tilt.x, this.tilt.y, this.tilt.roll + Math.sin(time * 0.7) * 0.045);
    this.group.position.set(
      Math.sin(time * 0.43) * 0.12 + pointer.nx * 0.12,
      Math.sin(time * 0.9) * 0.13 + speed * 0.12,
      0
    );
    this.group.scale.setScalar((narrow ? 0.68 : 1) * (1 + Math.sin(time * 0.31) * 0.015));
  }
}

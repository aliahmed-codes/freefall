import * as THREE from "three";
import vertexShader from "./shaders/sky.vert.glsl?raw";
import fragmentShader from "./shaders/sky.frag.glsl?raw";

export default class Sky {
  constructor(scene) {
    this.uniforms = {
      uTime: { value: 0 },
      uFall: { value: 0 },
      uSpeed: { value: 0 },
      uAspect: { value: 1 },
    };

    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: this.uniforms,
      depthWrite: false,
    });

    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -10;
    scene.add(this.mesh);
  }

  resize(aspect) {
    this.uniforms.uAspect.value = aspect;
  }

  update(time, fall, speed) {
    this.uniforms.uTime.value = time;
    this.uniforms.uFall.value = fall;
    this.uniforms.uSpeed.value = speed;
  }
}

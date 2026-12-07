import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import Motion from "./Motion";
import Pose from "./Pose";
import { MODEL } from "./config";

export default class Diver {
  constructor(scene) {
    this.group = new THREE.Group();
    this.body = new THREE.Group();
    this.group.add(this.body);
    scene.add(this.group);

    this.pose = null;
    this.tilt = { x: 0, y: 0, roll: 0 };
    this.drift = { x: 0, y: 0 };
    this.spin = 0;
    this.spinTarget = 0;
    this.spinState = { v: 0 };
    this.uniforms = {
      uTime: { value: 0 },
      uWind: { value: 0 },
    };
  }

  async load() {
    const gltf = await new GLTFLoader().loadAsync(MODEL.src);
    const model = gltf.scene;
    model.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(model, true);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const scale = MODEL.height / size.y;

    model.scale.multiplyScalar(scale);
    model.position.sub(center.multiplyScalar(scale));

    model.traverse((node) => {
      if (!node.isMesh) return;

      node.frustumCulled = false;
      node.geometry.computeBoundingBox();
      const extent = node.geometry.boundingBox.getSize(new THREE.Vector3());
      const height = Math.max(extent.x, extent.y, extent.z);

      [node.material].flat().forEach((material) => this.grade(material, height));
    });

    this.body.add(model);
    this.pose = new Pose(model, this.body);
  }

  grade(material, height) {
    const cloth = /body/i.test(material.name) ? 1 : 0;

    if (material.map) material.map.anisotropy = 8;

    material.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.uniforms);
      shader.uniforms.uHeight = { value: height };
      shader.uniforms.uCloth = { value: cloth };

      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          "#include <common>\nuniform float uTime;\nuniform float uWind;\nuniform float uHeight;\nuniform float uCloth;"
        )
        .replace(
          "#include <begin_vertex>",
          [
            "#include <begin_vertex>",
            "vec3 unit = position / uHeight;",
            "float ripple = sin(uTime * 19.0 + unit.y * 62.0 + unit.x * 23.0) * sin(uTime * 13.0 + unit.z * 71.0);",
            "transformed += normal * ripple * uWind * uCloth * uHeight;",
          ].join("\n")
        );

      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <map_fragment>",
        [
          "#include <map_fragment>",
          "float tone = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));",
          "diffuseColor.rgb = vec3(pow(tone, 0.8) * 1.22);",
        ].join("\n")
      );
    };
  }

  turn(amount) {
    this.spinTarget += amount;
  }

  update(dt, time, speed, pointer, narrow) {
    if (!this.pose) return;

    const effort = Motion.clamp(Math.abs(speed) * 0.5, 0, 1.4);

    this.uniforms.uTime.value = time;
    this.uniforms.uWind.value = 0.0022 + effort * 0.0035;

    this.spin = Motion.spring(this.spin, this.spinTarget, this.spinState, 0.28, dt);
    this.drift.x = Motion.damp(this.drift.x, pointer.nx * 0.3, dt, 1.6);
    this.drift.y = Motion.damp(this.drift.y, -pointer.ny * 0.2 + speed * 0.3, dt, 2.2);
    this.tilt.x = Motion.damp(this.tilt.x, pointer.ny * 0.2 + speed * 0.28, dt, 2.6);
    this.tilt.y = Motion.damp(this.tilt.y, pointer.nx * 0.45, dt, 2.2);
    this.tilt.roll = Motion.damp(this.tilt.roll, -speed * 0.14 - pointer.nx * 0.14, dt, 2.4);

    this.group.position.set(
      this.drift.x + Math.sin(time * 0.41) * 0.18,
      this.drift.y + Math.sin(time * 0.83) * 0.12 + Math.sin(time * 2.4) * 0.018,
      Math.sin(time * 0.29) * 0.25
    );
    this.group.rotation.set(
      this.tilt.x + MODEL.lean + Math.sin(time * 0.55) * 0.07,
      0,
      this.tilt.roll + Math.sin(time * 0.62) * 0.08
    );
    this.body.rotation.y = this.spin + this.tilt.y + Math.sin(time * 0.23) * 0.5;
    this.group.scale.setScalar(narrow ? 0.72 : 1);
    this.group.updateMatrixWorld(true);

    this.pose.update(time, effort, pointer);
  }
}

import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import Motion from "./Motion";

const HEIGHT = 3.1;

const POSE = [
  { bone: "Spine", child: "Spine1", dir: [0, 1, 0.1], sway: [0.02, 0, 0.04], rate: 1.2, phase: 0 },
  { bone: "Spine2", child: "Neck", dir: [0.02, 1, -0.06], sway: [0.03, 0, 0.03], rate: 1.4, phase: 1 },
  { bone: "Neck", child: "Head", dir: [0.04, 1, 0.22], sway: [0.08, 0, 0.06], rate: 0.9, phase: 2 },
  { bone: "L_UpperArm", child: "L_Forearm", dir: [0.94, 0.2, 0.12], sway: [0, 0.14, 0.12], rate: 1.9, phase: 0.4 },
  { bone: "L_Forearm", child: "L_Hand", dir: [0.38, 0.86, 0.34], sway: [0.1, 0.06, 0.14], rate: 2.4, phase: 1.3 },
  { bone: "R_UpperArm", child: "R_Forearm", dir: [-0.9, 0.38, 0.06], sway: [0, 0.14, 0.12], rate: 1.7, phase: 2.6 },
  { bone: "R_Forearm", child: "R_Hand", dir: [-0.28, 0.92, 0.28], sway: [0.1, 0.06, 0.14], rate: 2.2, phase: 3.5 },
  { bone: "L_Thigh", child: "L_Calf", dir: [0.38, -0.72, 0.58], sway: [0.06, 0.1, 0.12], rate: 1.6, phase: 1.1 },
  { bone: "L_Calf", child: "L_Foot", dir: [0.04, -0.82, -0.58], sway: [0.06, 0.08, 0.18], rate: 2.0, phase: 2.0 },
  { bone: "R_Thigh", child: "R_Calf", dir: [-0.34, -0.92, 0.18], sway: [0.06, 0.08, 0.14], rate: 1.5, phase: 3.9 },
  { bone: "R_Calf", child: "R_Foot", dir: [-0.12, -0.68, -0.72], sway: [0.06, 0.08, 0.18], rate: 1.8, phase: 4.7 },
];

export default class Diver {
  constructor(scene) {
    this.group = new THREE.Group();
    this.inner = new THREE.Group();
    this.group.add(this.inner);
    scene.add(this.group);

    this.joints = [];
    this.tilt = { x: 0, y: 0 };
    this.from = new THREE.Vector3();
    this.to = new THREE.Vector3();
    this.want = new THREE.Vector3();
    this.turn = new THREE.Quaternion();
    this.world = new THREE.Quaternion();
    this.parent = new THREE.Quaternion();
    this.root = new THREE.Quaternion();
  }

  async load(url) {
    const gltf = await new GLTFLoader().loadAsync(url);
    const model = gltf.scene;
    model.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(model, true);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const scale = HEIGHT / size.y;

    model.scale.multiplyScalar(scale);
    model.position.sub(center.multiplyScalar(scale));

    model.traverse((node) => {
      if (!node.isMesh) return;
      node.frustumCulled = false;
      if (node.material.map) node.material.map.anisotropy = 8;
    });

    this.inner.add(model);
    this.joints = POSE.map((entry) => {
      const bone = model.getObjectByName(`Bip01_${entry.bone}`);
      const child = model.getObjectByName(`Bip01_${entry.child}`);
      return { ...entry, bone, child, rest: bone.quaternion.clone() };
    });
  }

  pose(time, effort) {
    this.inner.getWorldQuaternion(this.root);

    this.joints.forEach((joint) => {
      const { bone, child, dir, sway, rate, phase, rest } = joint;
      const wave = Math.sin(time * rate + phase) * (1 + effort);

      bone.quaternion.copy(rest);
      bone.updateWorldMatrix(true, true);

      bone.getWorldPosition(this.from);
      child.getWorldPosition(this.to);
      this.to.sub(this.from).normalize();

      this.want
        .set(dir[0] + sway[0] * wave, dir[1] + sway[1] * wave, dir[2] + sway[2] * wave)
        .normalize()
        .applyQuaternion(this.root);

      this.turn.setFromUnitVectors(this.to, this.want);
      bone.getWorldQuaternion(this.world);
      bone.parent.getWorldQuaternion(this.parent);
      bone.quaternion.copy(this.parent.invert().multiply(this.turn.multiply(this.world)));
      bone.updateWorldMatrix(false, true);
    });
  }

  update(dt, time, speed, pointer, spin) {
    if (!this.joints.length) return;

    const effort = Motion.clamp(Math.abs(speed) * 0.5, 0, 1.4);

    this.tilt.x = Motion.damp(this.tilt.x, pointer.ny * 0.2 + speed * 0.14, dt, 3);
    this.tilt.y = Motion.damp(this.tilt.y, pointer.nx * 0.5, dt, 3);

    this.group.rotation.set(
      this.tilt.x + 0.12 + Math.sin(time * 0.5) * 0.06,
      this.tilt.y - 0.25 + Math.sin(spin * 0.3) * 0.55,
      Math.sin(time * 0.4) * 0.1 - 0.14
    );
    this.group.position.y = Math.sin(time * 0.8) * 0.08;
    this.group.updateMatrixWorld(true);

    this.pose(time, effort);
  }
}

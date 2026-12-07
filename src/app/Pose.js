import * as THREE from "three";

const LIMBS = [
  { bone: "Spine", child: "Spine1", dir: [0, 1, -0.04], sway: [0.02, 0, 0.05], rate: 1.2, phase: 0 },
  { bone: "Spine2", child: "Neck", dir: [0, 1, -0.2], sway: [0.03, 0, 0.04], rate: 1.4, phase: 1 },
  { bone: "Neck", child: "Head", dir: [0, 1, -0.28], sway: [0.07, 0, 0.06], rate: 0.9, phase: 2, look: 0.34 },
  { bone: "L_UpperArm", child: "L_Forearm", dir: [0.93, 0.08, 0.28], sway: [0.02, 0.15, 0.12], rate: 1.9, phase: 0.4 },
  { bone: "L_Forearm", child: "L_Hand", dir: [0.42, 0.76, 0.48], sway: [0.12, 0.09, 0.14], rate: 2.5, phase: 1.3 },
  { bone: "R_UpperArm", child: "R_Forearm", dir: [-0.9, 0.3, 0.24], sway: [0.02, 0.15, 0.12], rate: 1.7, phase: 2.6 },
  { bone: "R_Forearm", child: "R_Hand", dir: [-0.3, 0.82, 0.46], sway: [0.12, 0.09, 0.14], rate: 2.2, phase: 3.5 },
  { bone: "L_Thigh", child: "L_Calf", dir: [0.36, -0.9, -0.2], sway: [0.07, 0.07, 0.17], rate: 1.6, phase: 1.1 },
  { bone: "L_Calf", child: "L_Foot", dir: [0.1, -0.46, -0.88], sway: [0.07, 0.22, 0.14], rate: 2.0, phase: 2.0 },
  { bone: "R_Thigh", child: "R_Calf", dir: [-0.3, -0.95, 0.04], sway: [0.07, 0.07, 0.17], rate: 1.5, phase: 3.9 },
  { bone: "R_Calf", child: "R_Foot", dir: [-0.08, -0.62, -0.78], sway: [0.07, 0.22, 0.14], rate: 1.8, phase: 4.7 },
];

const CURL = new THREE.Vector3(0, 0, 1);

export default class Pose {
  constructor(model, frame) {
    this.frame = frame;
    this.from = new THREE.Vector3();
    this.to = new THREE.Vector3();
    this.want = new THREE.Vector3();
    this.turn = new THREE.Quaternion();
    this.world = new THREE.Quaternion();
    this.parent = new THREE.Quaternion();
    this.root = new THREE.Quaternion();

    this.limbs = LIMBS.map((entry) => {
      const bone = model.getObjectByName(`Bip01_${entry.bone}`);
      const child = model.getObjectByName(`Bip01_${entry.child}`);
      return { ...entry, bone, child, rest: bone.quaternion.clone() };
    });

    this.fingers = [];

    model.traverse((node) => {
      const match = node.name.match(/^Bip01_([LR])_Finger([1-4])(\d?)$/);
      if (!match) return;

      this.fingers.push({
        bone: node,
        rest: node.quaternion.clone(),
        phase: Number(match[2]) * 0.7 + (match[1] === "L" ? 0 : 2),
      });
    });
  }

  aim(limb, time, effort, pointer) {
    const { bone, child, dir, sway, rate, phase, rest, look = 0 } = limb;
    const wave =
      (Math.sin(time * rate + phase) * 0.8 + Math.sin(time * rate * 2.7 + phase * 3) * 0.2) * (1 + effort);

    bone.quaternion.copy(rest);
    bone.updateWorldMatrix(true, true);

    bone.getWorldPosition(this.from);
    child.getWorldPosition(this.to);
    this.to.sub(this.from).normalize();

    this.want
      .set(
        dir[0] + sway[0] * wave + pointer.nx * look,
        dir[1] + sway[1] * wave,
        dir[2] + sway[2] * wave + pointer.ny * look
      )
      .normalize()
      .applyQuaternion(this.root);

    this.turn.setFromUnitVectors(this.to, this.want);
    bone.getWorldQuaternion(this.world);
    bone.parent.getWorldQuaternion(this.parent);
    bone.quaternion.copy(this.parent.invert().multiply(this.turn.multiply(this.world)));
    bone.updateWorldMatrix(false, true);
  }

  update(time, effort, pointer) {
    this.frame.getWorldQuaternion(this.root);
    this.limbs.forEach((limb) => this.aim(limb, time, effort, pointer));

    this.fingers.forEach(({ bone, rest, phase }) => {
      const angle = -0.2 - Math.sin(time * 2.2 + phase) * 0.11;
      bone.quaternion.copy(rest).multiply(this.turn.setFromAxisAngle(CURL, angle));
    });
  }
}

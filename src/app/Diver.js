import * as THREE from "three";
import { MarchingCubes } from "three/examples/jsm/objects/MarchingCubes.js";
import Motion from "./Motion";

const ISOLATION = 80;
const SUBTRACT = 12;
const SCALE = 2.3;

export default class Diver {
  constructor(scene) {
    this.group = new THREE.Group();
    this.material = new THREE.MeshPhysicalMaterial({
      color: "#ffffff",
      roughness: 0.03,
      transmission: 1,
      thickness: 0.75,
      ior: 1.42,
      dispersion: 6,
      iridescence: 1,
      iridescenceIOR: 1.3,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      attenuationColor: new THREE.Color("#d9e4ff"),
      attenuationDistance: 7,
      envMapIntensity: 1.9,
    });

    this.surface = new MarchingCubes(60, this.material, false, false, 80000);
    this.surface.isolation = ISOLATION;
    this.surface.scale.setScalar(SCALE);
    this.surface.frustumCulled = false;
    this.group.add(this.surface);
    this.group.scale.setScalar(1.18);
    this.tilt = { x: 0, y: 0 };
    scene.add(this.group);
  }

  blob(point, radius) {
    const r = radius / (SCALE * 2);

    this.surface.addBall(
      point[0] / (SCALE * 2) + 0.5,
      point[1] / (SCALE * 2) + 0.5,
      point[2] / (SCALE * 2) + 0.5,
      r * r * (ISOLATION + SUBTRACT),
      SUBTRACT
    );
  }

  limb(from, to, start, end) {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const steps = Math.max(1, Math.round(length / ((start + end) * 0.75)));

    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      this.blob(
        [
          from[0] + (to[0] - from[0]) * t,
          from[1] + (to[1] - from[1]) * t,
          from[2] + (to[2] - from[2]) * t,
        ],
        start + (end - start) * t
      );
    }
  }

  pose(time, effort) {
    const wave = (rate, phase, amount) => Math.sin(time * rate + phase) * amount * (1 + effort * 0.9);

    const hips = [0, -0.28, 0];
    const chest = [0.04, 0.4 + wave(1.4, 0, 0.025), 0.05];
    const head = [0.1, 0.99 + wave(1.4, 0.5, 0.03), 0.14];

    const arm = (side, phase) => ({
      shoulder: [chest[0] + side * 0.27, chest[1] + 0.1, chest[2]],
      elbow: [side * 0.72 + wave(2.1, phase, 0.05), 0.5 + wave(1.7, phase, 0.09), 0.08 + wave(1.3, phase, 0.08)],
      hand: [side * 0.96 + wave(2.6, phase + 1, 0.09), 1.0 + side * 0.08 + wave(2.2, phase, 0.12), 0.22 + wave(1.9, phase, 0.1)],
    });

    const leg = (side, phase) => ({
      hip: [side * 0.17, hips[1] - 0.04, 0],
      knee: [side * 0.54 + wave(1.6, phase, 0.06), -0.7 + side * 0.13 + wave(1.9, phase, 0.08), 0.34 + wave(1.4, phase, 0.1)],
      foot: [side * 0.5 + wave(2.3, phase, 0.08), -1.28 + side * 0.18 + wave(2.0, phase, 0.09), -0.14 + wave(1.8, phase, 0.12)],
    });

    return { hips, chest, head, arms: [arm(-1, 0), arm(1, 2.2)], legs: [leg(-1, 1.1), leg(1, 3.4)] };
  }

  build(time, effort) {
    const body = this.pose(time, effort);
    this.surface.reset();

    this.blob(body.hips, 0.18);
    this.limb(body.hips, body.chest, 0.15, 0.18);
    this.limb(body.chest, body.head, 0.085, 0.06);
    this.blob(body.head, 0.2);

    body.arms.forEach(({ shoulder, elbow, hand }) => {
      this.limb(body.chest, shoulder, 0.11, 0.09);
      this.limb(shoulder, elbow, 0.082, 0.062);
      this.limb(elbow, hand, 0.062, 0.05);
      this.blob(hand, 0.095);
    });

    body.legs.forEach(({ hip, knee, foot }) => {
      this.limb(body.hips, hip, 0.12, 0.11);
      this.limb(hip, knee, 0.1, 0.076);
      this.limb(knee, foot, 0.076, 0.056);
      this.blob(foot, 0.115);
    });

    this.surface.update();
  }

  update(dt, time, speed, pointer, spin) {
    const effort = Motion.clamp(Math.abs(speed) * 0.5, 0, 1.4);

    this.tilt.x = Motion.damp(this.tilt.x, pointer.ny * 0.22 + speed * 0.12, dt, 3);
    this.tilt.y = Motion.damp(this.tilt.y, pointer.nx * 0.5, dt, 3);

    this.build(time, effort);

    this.group.rotation.set(
      this.tilt.x + Math.sin(time * 0.6) * 0.07,
      this.tilt.y + Math.sin(spin * 0.35) * 0.5,
      Math.sin(time * 0.45) * 0.12 - 0.08
    );
    this.group.position.y = Math.sin(time * 0.9) * 0.09;
  }
}

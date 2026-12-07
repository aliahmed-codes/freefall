import Motion from "./Motion";

const IMAGE = { width: 662, height: 350 };

const CHAINS = [
  {
    joints: [
      { from: [215, 172], to: [120, 100], radius: 40, swing: 0.085, rate: 1.7, phase: 0 },
      { from: [120, 100], to: [232, 100], radius: 36, swing: 0.09, rate: 2.3, phase: 1.1 },
      { from: [232, 100], to: [318, 76], radius: 36, swing: 0.1, rate: 3.1, phase: 2.4 },
    ],
  },
  {
    joints: [
      { from: [408, 190], to: [500, 138], radius: 36, swing: 0.09, rate: 1.5, phase: 2 },
      { from: [500, 138], to: [592, 72], radius: 30, swing: 0.11, rate: 2.1, phase: 3.3 },
      { from: [592, 72], to: [648, 18], radius: 34, swing: 0.2, rate: 2.9, phase: 0.7 },
    ],
  },
  {
    joints: [
      { from: [180, 262], to: [78, 265], radius: 42, swing: 0.07, rate: 1.3, phase: 4 },
      { from: [78, 265], to: [66, 175], radius: 38, swing: 0.2, rate: 1.9, phase: 1.6 },
      { from: [66, 175], to: [8, 148], radius: 32, swing: 0.17, rate: 2.6, phase: 5.1 },
    ],
  },
];

const HEAD = { center: [356, 155], radius: 62, pivot: [348, 232] };

export default class Puppet {
  constructor(geometry, width, height) {
    this.geometry = geometry;
    this.width = width;
    this.height = height;
    this.position = geometry.attributes.position;
    this.count = this.position.count;
    this.rest = new Float32Array(this.count * 2);
    this.look = 0;

    const uv = geometry.attributes.uv;

    for (let i = 0; i < this.count; i++) {
      this.rest[i * 2] = uv.getX(i) * IMAGE.width;
      this.rest[i * 2 + 1] = (1 - uv.getY(i)) * IMAGE.height;
    }

    this.chains = CHAINS.map((chain) => this.bind(chain.joints));
    this.head = this.bindHead();
  }

  static capsule(x, y, joint, ramp) {
    const ax = joint.to[0] - joint.from[0];
    const ay = joint.to[1] - joint.from[1];
    const along = ((x - joint.from[0]) * ax + (y - joint.from[1]) * ay) / (ax * ax + ay * ay);
    const t = Motion.clamp(along, 0, 1);
    const distance = Math.hypot(x - joint.from[0] - ax * t, y - joint.from[1] - ay * t);
    const near = 1 - Motion.smooth(joint.radius, joint.radius * 1.55, distance);

    return ramp ? near * Motion.smooth(ramp[0], ramp[1], along) : near;
  }

  bind(joints) {
    return joints.map((joint, level) => {
      const weights = new Float32Array(this.count);

      for (let i = 0; i < this.count; i++) {
        const x = this.rest[i * 2];
        const y = this.rest[i * 2 + 1];
        let weight = Puppet.capsule(x, y, joint, level === 0 ? [0.05, 0.62] : [-0.2, 0.3]);

        for (let next = level + 1; next < joints.length; next++) {
          weight = Math.max(weight, Puppet.capsule(x, y, joints[next]));
        }

        weights[i] = weight * (1 - this.skull(x, y));
      }

      return { ...joint, weights };
    });
  }

  skull(x, y) {
    const distance = Math.hypot(x - HEAD.center[0], y - HEAD.center[1]);
    return 1 - Motion.smooth(HEAD.radius, HEAD.radius + 16, distance);
  }

  bindHead() {
    const weights = new Float32Array(this.count);

    for (let i = 0; i < this.count; i++) {
      const x = this.rest[i * 2];
      const y = this.rest[i * 2 + 1];
      const distance = Math.hypot(x - HEAD.center[0], y - HEAD.center[1]);
      const limbs = Math.max(...this.chains.map((chain) => chain[0].weights[i]));

      weights[i] = (1 - Motion.smooth(HEAD.radius, HEAD.radius + 28, distance)) * (1 - limbs);
    }

    return weights;
  }

  static rotate(point, pivot, angle) {
    const sin = Math.sin(angle);
    const cos = Math.cos(angle);
    const dx = point[0] - pivot[0];
    const dy = point[1] - pivot[1];

    point[0] = pivot[0] + dx * cos - dy * sin;
    point[1] = pivot[1] + dx * sin + dy * cos;
  }

  update(time, effort, look) {
    const strength = 1 + effort * 1.1;
    const point = [0, 0];

    this.look += (look - this.look) * 0.06;

    const angles = this.chains.map((chain) =>
      chain.map(
        (joint) =>
          (Math.sin(time * joint.rate + joint.phase) * 0.8 + Math.sin(time * joint.rate * 2.3 + joint.phase * 3) * 0.2) *
          joint.swing *
          strength
      )
    );
    const nod = Math.sin(time * 0.9) * 0.06 + Math.sin(time * 2.1) * 0.015 + this.look * 0.16;

    for (let i = 0; i < this.count; i++) {
      point[0] = this.rest[i * 2];
      point[1] = this.rest[i * 2 + 1];

      for (let c = 0; c < this.chains.length; c++) {
        const chain = this.chains[c];

        for (let level = chain.length - 1; level >= 0; level--) {
          const weight = chain[level].weights[i];
          if (weight > 0) Puppet.rotate(point, chain[level].from, angles[c][level] * weight);
        }
      }

      if (this.head[i] > 0) Puppet.rotate(point, HEAD.pivot, nod * this.head[i]);

      this.position.setXY(
        i,
        (point[0] / IMAGE.width - 0.5) * this.width,
        (0.5 - point[1] / IMAGE.height) * this.height
      );
    }

    this.position.needsUpdate = true;
  }
}

export default class Motion {
  static damp(current, target, dt, rate) {
    return current + (target - current) * (1 - Math.exp(-rate * dt));
  }

  static spring(current, target, state, smoothTime, dt) {
    const omega = 2 / smoothTime;
    const x = omega * dt;
    const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
    const change = current - target;
    const temp = (state.v + omega * change) * dt;

    state.v = (state.v - omega * temp) * decay;
    return target + (change + temp) * decay;
  }

  static clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  static smooth(edge0, edge1, value) {
    const t = Motion.clamp((value - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  static random(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
}

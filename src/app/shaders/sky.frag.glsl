uniform float uTime;
uniform float uFall;
uniform float uSpeed;
uniform float uAspect;

varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm(vec2 p) {
  float value = 0.0;
  float amp = 0.5;

  for (int i = 0; i < 4; i++) {
    value += amp * noise(p);
    p *= 2.03;
    amp *= 0.5;
  }

  return value;
}

float streaks(vec2 p, float columns, float rate, float seed) {
  float column = floor(p.x * columns);
  float offset = hash(vec2(column, seed));
  float y = fract(p.y * (0.7 + offset) - uFall * rate - offset * 7.0);
  float x = abs(fract(p.x * columns) - 0.5);
  float line = smoothstep(0.045, 0.0, x) * smoothstep(0.0, 0.5, y) * (1.0 - smoothstep(0.5, 0.62, y));
  return line * step(0.72, hash(vec2(column, seed + 3.0)));
}

void main() {
  vec2 p = vec2(vUv.x * uAspect, vUv.y);

  vec3 top = vec3(0.16, 0.2, 0.52);
  vec3 middle = vec3(0.9, 0.46, 0.54);
  vec3 bottom = vec3(1.0, 0.8, 0.6);
  vec3 color = mix(bottom, middle, smoothstep(0.0, 0.55, vUv.y));
  color = mix(color, top, smoothstep(0.42, 1.05, vUv.y));

  float clouds = fbm(vec2(p.x * 2.2, p.y * 3.6 - uFall * 0.55 - uTime * 0.02));
  clouds += 0.5 * fbm(vec2(p.x * 5.0 + 4.0, p.y * 7.0 - uFall * 1.1));
  float cover = smoothstep(0.62, 1.0, clouds);
  color = mix(color, vec3(1.0, 0.92, 0.9), cover * 0.5);

  float wind = streaks(p, 26.0, 2.4, 1.0) + streaks(p, 41.0, 3.7, 9.0) * 0.6;
  color += wind * (0.12 + min(abs(uSpeed), 2.0) * 0.2);

  color += (hash(vUv * 900.0 + fract(uTime)) - 0.5) * 0.025;

  gl_FragColor = vec4(pow(max(color, 0.0), vec3(2.2)), 1.0);

  #include <colorspace_fragment>
}

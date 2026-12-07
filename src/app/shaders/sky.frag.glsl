uniform float uTime;
uniform float uFall;
uniform float uSpeed;
uniform float uAspect;

varying vec2 vUv;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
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
  mat2 turn = mat2(1.6, 1.2, -1.2, 1.6);

  for (int i = 0; i < 6; i++) {
    value += amp * noise(p);
    p = turn * p;
    amp *= 0.5;
  }

  return value;
}

float density(vec2 p) {
  vec2 bend = vec2(fbm(p * 0.7), fbm(p * 0.7 + 5.2));
  return smoothstep(0.36, 0.74, fbm(p + bend * 1.1));
}

void main() {
  float horizon = 0.4;
  vec2 p = vec2((vUv.x - 0.5) * uAspect, vUv.y);
  vec2 sun = vec2(-0.42 * uAspect, horizon + 0.07);

  vec3 zenith = vec3(0.016, 0.043, 0.11);
  vec3 high = vec3(0.085, 0.2, 0.39);
  vec3 haze = vec3(0.68, 0.67, 0.68);

  vec3 color = mix(haze, high, smoothstep(horizon - 0.02, horizon + 0.28, vUv.y));
  color = mix(color, zenith, smoothstep(horizon + 0.2, 1.05, vUv.y));

  float glow = exp(-distance(p, sun) * 3.2);
  color += vec3(1.0, 0.62, 0.34) * glow * 0.5;

  if (vUv.y < horizon) {
    float depth = 0.2 / (horizon - vUv.y + 0.035);
    vec2 ground = vec2(p.x * depth * 3.6, depth * 1.35 + uTime * 0.05 + uFall * 0.22);

    float body = density(ground);
    float lit = clamp(body - density(ground + vec2(-0.22, 0.06)), 0.0, 1.0);

    vec3 shadow = vec3(0.2, 0.29, 0.43);
    vec3 white = vec3(0.83, 0.83, 0.85);
    vec3 cloud = mix(shadow, white, body * 0.75);
    cloud += vec3(1.0, 0.72, 0.5) * lit * 0.55;
    cloud += vec3(1.0, 0.6, 0.3) * glow * 0.3;

    vec3 below = mix(vec3(0.075, 0.14, 0.25), cloud, smoothstep(0.0, 0.55, body + 0.12));
    float fade = smoothstep(0.0, 0.2, horizon - vUv.y);
    color = mix(color, below, fade);
  }

  float rush = fbm(vec2(p.x * 1.4, vUv.y * 1.1 - uFall * 1.5));
  float wisp = smoothstep(0.56, 0.86, rush) * (0.12 + min(abs(uSpeed), 2.0) * 0.16);
  color = mix(color, vec3(0.86, 0.87, 0.9), wisp);

  vec2 centred = vec2(p.x / uAspect, vUv.y - 0.5);
  color *= 1.0 - dot(centred, centred) * 0.55;
  color += (hash(vUv * 700.0 + fract(uTime)) - 0.5) * 0.022;

  gl_FragColor = vec4(pow(max(color, 0.0), vec3(2.2)), 1.0);

  #include <colorspace_fragment>
}

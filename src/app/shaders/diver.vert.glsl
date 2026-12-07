uniform float uTime;
uniform float uEffort;

varying vec2 vUv;

void main() {
  vUv = uv;
  vec3 p = position;

  float reach = smoothstep(0.14, 0.55, distance(uv, vec2(0.52, 0.45)));
  float flutter = 0.006 + uEffort * 0.018;

  p.x += sin(uTime * 13.0 + uv.y * 26.0) * flutter * reach * 0.5;
  p.y += sin(uTime * 11.0 + uv.x * 22.0) * flutter * reach;

  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}

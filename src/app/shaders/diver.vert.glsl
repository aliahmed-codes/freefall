uniform float uTime;
uniform float uEffort;

varying vec2 vUv;

void main() {
  vUv = uv;
  vec3 p = position;

  float reach = smoothstep(0.12, 0.55, distance(uv, vec2(0.52, 0.55)));
  float flutter = 0.014 + uEffort * 0.03;

  p.x += sin(uTime * 7.0 + uv.y * 14.0) * flutter * reach * 0.5;
  p.y += sin(uTime * 5.5 + uv.x * 11.0) * flutter * reach;
  p.z += sin(uTime * 2.0 + uv.x * 5.0) * 0.12 * reach;

  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}

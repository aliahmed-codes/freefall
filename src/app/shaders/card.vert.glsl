uniform float uCurve;
uniform float uVelocity;

varying vec2 vUv;

void main() {
  vUv = uv;
  vec3 p = position;

  float arc = p.x * uCurve;
  p.x = sin(arc) / uCurve;
  p.z -= (1.0 - cos(arc)) / uCurve;
  p.y += sin(uv.x * 3.14159) * uVelocity * 0.12;

  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}

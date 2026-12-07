uniform sampler2D uMap;
uniform float uOpacity;
uniform float uVelocity;
uniform float uHover;
uniform float uTime;
uniform float uLoaded;

varying vec2 vUv;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main() {
  vec2 uv = gl_FrontFacing ? vUv : vec2(1.0 - vUv.x, vUv.y);
  float zoom = 0.94 - uHover * 0.05;
  vec2 drift = vec2(sin(uTime * 0.23), cos(uTime * 0.19)) * 0.014;
  uv = (uv - 0.5) * zoom + 0.5 + drift;

  float smear = clamp(uVelocity, -2.0, 2.0) * 0.012;
  vec3 color = texture2D(uMap, uv).rgb * 0.5;
  color += texture2D(uMap, uv + vec2(0.0, smear)).rgb * 0.25;
  color += texture2D(uMap, uv - vec2(0.0, smear)).rgb * 0.25;

  color = mix(vec3(0.72), color, uLoaded);

  if (!gl_FrontFacing) color = mix(color, vec3(0.78), 0.7);

  color += (hash(vUv * 900.0 + fract(uTime)) - 0.5) * 0.012;

  if (uOpacity < 0.005) discard;

  gl_FragColor = vec4(color, uOpacity);

  #include <colorspace_fragment>
}

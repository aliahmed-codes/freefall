uniform sampler2D uMap;
uniform float uOpacity;
uniform float uVelocity;
uniform float uHover;
uniform float uTime;
uniform vec2 uSize;

varying vec2 vUv;

float box(vec2 p, vec2 extent, float radius) {
  vec2 q = abs(p) - extent + radius;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
}

void main() {
  vec2 uv = gl_FrontFacing ? vUv : vec2(1.0 - vUv.x, vUv.y);
  uv = (uv - 0.5) * (1.0 - uHover * 0.05) + 0.5;
  uv.x += sin(uv.y * 9.0 + uTime * 3.0) * 0.004 * abs(uVelocity);

  vec2 split = vec2(0.0, clamp(uVelocity, -2.0, 2.0) * 0.011);
  vec3 color = vec3(
    texture2D(uMap, uv + split).r,
    texture2D(uMap, uv).g,
    texture2D(uMap, uv - split).b
  );

  if (!gl_FrontFacing) color = mix(color, vec3(0.92, 0.66, 0.66), 0.55);

  float d = box((vUv - 0.5) * uSize, uSize * 0.5, 0.09);
  float alpha = (1.0 - smoothstep(-0.008, 0.004, d)) * uOpacity;

  if (alpha < 0.005) discard;

  gl_FragColor = vec4(color * (0.96 + uHover * 0.12), alpha);

  #include <colorspace_fragment>
}

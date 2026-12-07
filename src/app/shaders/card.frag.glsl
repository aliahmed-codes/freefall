uniform sampler2D uMap;
uniform float uOpacity;
uniform float uVelocity;
uniform float uHover;
uniform float uTime;
uniform float uLoaded;
uniform vec2 uSize;

varying vec2 vUv;

float box(vec2 p, vec2 extent, float radius) {
  vec2 q = abs(p) - extent + radius;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
}

void main() {
  vec2 uv = gl_FrontFacing ? vUv : vec2(1.0 - vUv.x, vUv.y);
  float zoom = 0.93 - uHover * 0.04;
  vec2 drift = vec2(sin(uTime * 0.23), cos(uTime * 0.19)) * 0.018;
  uv = (uv - 0.5) * zoom + 0.5 + drift;
  uv.y += uVelocity * 0.012;

  vec2 split = vec2(0.0, clamp(uVelocity, -2.0, 2.0) * 0.008);
  vec3 color = vec3(
    texture2D(uMap, uv + split).r,
    texture2D(uMap, uv).g,
    texture2D(uMap, uv - split).b
  );

  color = mix(vec3(0.006, 0.008, 0.014), color, uLoaded);

  if (!gl_FrontFacing) color = mix(color, vec3(0.012, 0.018, 0.032), 0.72);

  float d = box((vUv - 0.5) * uSize, uSize * 0.5, 0.035);
  float alpha = (1.0 - smoothstep(-0.006, 0.003, d)) * uOpacity;
  float rim = smoothstep(-0.016, -0.004, d) * 0.12;

  if (alpha < 0.005) discard;

  gl_FragColor = vec4(color * (0.94 + uHover * 0.12) + rim, alpha);

  #include <colorspace_fragment>
}

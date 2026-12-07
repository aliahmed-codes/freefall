uniform sampler2D uMap;
uniform float uOpacity;
uniform vec2 uTexel;

varying vec2 vUv;

void main() {
  vec4 tex = texture2D(uMap, vUv);
  float halo = 0.0;

  for (int i = 0; i < 12; i++) {
    float angle = float(i) * 0.5236;
    vec2 dir = vec2(cos(angle), sin(angle)) * uTexel;
    halo += texture2D(uMap, vUv + dir * 4.0).a + texture2D(uMap, vUv + dir * 9.0).a;
  }

  halo = smoothstep(0.0, 0.55, halo / 24.0) * 0.82;

  float alpha = tex.a + halo * (1.0 - tex.a);

  if (alpha < 0.02) discard;

  vec3 paper = vec3(0.83, 0.825, 0.8);
  vec3 color = (tex.rgb * tex.a + paper * halo * (1.0 - tex.a)) / alpha;

  gl_FragColor = vec4(color, alpha * uOpacity);

  #include <colorspace_fragment>
}

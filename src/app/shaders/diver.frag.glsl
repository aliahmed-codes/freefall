uniform sampler2D uMap;
uniform float uOpacity;

varying vec2 vUv;

void main() {
  vec4 tex = texture2D(uMap, vUv);

  if (tex.a < 0.08) discard;

  gl_FragColor = vec4(tex.rgb, tex.a * uOpacity);

  #include <colorspace_fragment>
}

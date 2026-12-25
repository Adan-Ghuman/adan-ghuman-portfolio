/** One light set-up for every model: dark olive in shade, lime in light, near white on marble. */
export const TONE_GLSL = /* glsl */ `
vec3 shade(vec3 n, vec2 tone, float y) {
  vec3 key = normalize(vec3(-.45, .62, .72));
  float front = max(dot(n, key), 0.);
  float back = max(dot(n, normalize(vec3(.9, .25, .25))), 0.);
  float v = tone.x * (.13 + .86 * front + .2 * back + .1 * n.y) * mix(.62, 1., smoothstep(0., 3.5, y));
  vec3 c = mix(vec3(.012, .022, .007), vec3(.17, .28, .06), smoothstep(0., .3, v));
  c = mix(c, vec3(.56, .80, .18), smoothstep(.26, .66, v));
  c = mix(c, vec3(.93, 1., .76), smoothstep(.62, 1.05, v));
  vec3 lit = mix(vec3(.13, .23, .04), vec3(1., 1., .7), tone.y * tone.y);
  return mix(c, lit, step(.01, tone.y));
}`;

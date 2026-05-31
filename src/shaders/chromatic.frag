// ════════════════════════════════════════════════════════════════════════════
// Chromatic Aberration — Fragment Shader  (screen-space post-process)
//
// Real camera lenses have different refractive indices for red, green, and
// blue light.  Short wavelengths (blue) bend more than long ones (red),
// causing colors to separate at edges — visible as rainbow fringing.
//
// We simulate this by sampling the scene texture three times, once per
// color channel, with a small radial offset per channel.  The offset
// direction is always toward the screen edges (radial from center), and
// its magnitude grows with distance² from center — matching the real
// barrel-distortion pattern produced by simple lenses.
// ════════════════════════════════════════════════════════════════════════════

uniform sampler2D tScene;    // scene rendered to WebGLRenderTarget
uniform float     uStrength; // aberration radius (0 = none, 0.015 = strong)
uniform float     uTime;     // for scanline / subtle vignette animation

varying vec2 vUv;

void main() {
    // Radial vector from the screen center
    vec2  center = vUv - 0.5;
    float dist   = length(center);

    // Aberration offset: grows as dist², pointing away from center
    // The normalize() gives direction; the dist*dist gives radial falloff
    vec2 offset = normalize(center) * dist * dist * uStrength;

    // Sample each channel separately at its offset UV
    float r = texture2D(tScene, vUv - offset).r;         // red shifted outward
    float g = texture2D(tScene, vUv          ).g;         // green unchanged
    float b = texture2D(tScene, vUv + offset * 1.3).b;   // blue shifted inward (stronger)

    // Vignette: darken toward corners (center=1, far edge=0)
    float vignette = 1.0 - smoothstep(0.40, 0.88, dist);

    gl_FragColor = vec4(r, g, b, 1.0) * vignette;
}

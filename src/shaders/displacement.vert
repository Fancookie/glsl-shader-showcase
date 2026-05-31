// ════════════════════════════════════════════════════════════════════════════
// Vertex Displacement — Vertex Shader
//
// Every vertex is displaced outward along its surface normal by a value
// noise function sampled at the (animated) world position.
//
// Key insight: the vertex shader runs PER VERTEX entirely on the GPU.
// At 128×32 = 4096 vertices on this torus-knot, we get thousands of
// noise samples per frame at negligible CPU cost.
// ════════════════════════════════════════════════════════════════════════════

uniform float uTime;       // seconds since start — drives animation
uniform float uAmplitude;  // max displacement distance in local units
uniform float uFrequency;  // noise input scale (higher = tighter bumps)

// Varyings passed to the fragment shader
varying float vDisplacement; // noise value [0, 1] — used for color mapping
varying vec3  vNormal;       // view-space normal — used for diffuse lighting

// ── Value Noise ──────────────────────────────────────────────────────────────
//
// hash(): maps a 3-D integer lattice point to a pseudo-random float in [0,1].
// The "small prime × fract" trick distributes outputs uniformly without
// requiring a texture lookup.
float hash(vec3 p) {
    p  = fract(p * vec3(127.1, 311.7, 74.7));
    p += dot(p, p.yxz + 19.19);
    return fract((p.x + p.y) * p.z);
}

// noise(): trilinear interpolation of hash values at the 8 integer corners
// surrounding point p.  The smoothstep polynomial u = 3t²−2t³ eliminates
// the C¹ discontinuities that plain linear interpolation would leave at
// integer boundaries (visible as grid-aligned ridges).
float noise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    vec3 u = f * f * (3.0 - 2.0 * f); // smoothstep

    return mix(
        mix(mix(hash(i),               hash(i + vec3(1,0,0)), u.x),
            mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), u.x), u.y),
        mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), u.x),
            mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), u.x), u.y),
        u.z
    );
}

void main() {
    // Sample noise at the scaled, time-offset position
    float disp = noise(position * uFrequency + uTime * 0.18);

    // Push the vertex outward (or inward for disp < 0.5) along its normal
    vec3 displaced = position + normal * (disp - 0.5) * uAmplitude;

    // Forward to fragment shader
    vDisplacement = disp;
    vNormal       = normalMatrix * normal; // eye-space for lighting

    gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
}

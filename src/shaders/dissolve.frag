// ════════════════════════════════════════════════════════════════════════════
// Dissolve — Fragment Shader
//
// A Fractal Brownian Motion (FBM) noise field acts as a dissolve mask.
// If the noise value at a UV coordinate falls below uThreshold, the
// fragment is killed with `discard` — it simply does not exist.
//
// A thin smoothstep band just above the threshold receives a hot orange
// "burn" color, simulating the edge of fire eating through material.
//
// uThreshold is animated externally (sin wave 0→1→0), so the mesh
// repeatedly dissolves and reforms.
// ════════════════════════════════════════════════════════════════════════════

uniform float uTime;
uniform float uThreshold; // animated clip level: 0 = whole mesh, 1 = nothing

varying vec2 vUv;
varying vec3 vNormal;

// ── 2-D Value Noise ──────────────────────────────────────────────────────────
float hash2(vec2 p) {
    // Classic "sin-based" hash — fast, no texture dependency
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f); // smoothstep
    return mix(
        mix(hash2(i),             hash2(i + vec2(1.0, 0.0)), u.x),
        mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x),
        u.y
    );
}

// fbm(): Fractal Brownian Motion — sums 5 octaves of noise.
// Each octave doubles the spatial frequency and halves the amplitude.
// The result has detail at multiple scales, like real smoke or clouds.
float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) {
        v += a * noise2(p);
        p  = p * 2.0 + vec2(3.7, 1.9); // small offset prevents obvious repetition
        a *= 0.5;
    }
    return v;
}

void main() {
    // Slowly drift the UV sample point for organic animation
    float mask = fbm(vUv * 3.0 + uTime * 0.07);

    // ── Core dissolve: kill fragments below threshold ──────────────────────
    if (mask < uThreshold) discard;

    // ── Burn edge ─────────────────────────────────────────────────────────
    // smoothstep creates a 0→1 ramp across a thin band above the threshold.
    // edge = 0 right at the boundary (pure burn), = 1 farther into the mesh.
    float edgeWidth = 0.055;
    float edge      = smoothstep(uThreshold, uThreshold + edgeWidth, mask);

    vec3 burnColor = vec3(1.00, 0.32, 0.00); // orange fire
    vec3 baseColor = vec3(0.12, 0.42, 0.90); // blue body

    vec3 color = mix(burnColor, baseColor, edge);

    // Simple Lambertian shading
    vec3  lightDir = normalize(vec3(1.0, 2.0, 0.5));
    float diff     = max(dot(normalize(vNormal), lightDir), 0.0);
    color *= 0.15 + 0.85 * diff;

    gl_FragColor = vec4(color, 1.0);
}

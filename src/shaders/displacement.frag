// ════════════════════════════════════════════════════════════════════════════
// Vertex Displacement — Fragment Shader
//
// Maps the incoming displacement value to a color gradient, then applies
// a single directional diffuse light.  No Three.js light objects needed —
// lighting is fully hand-written.
// ════════════════════════════════════════════════════════════════════════════

varying float vDisplacement; // noise sample from vertex shader, [0, 1]
varying vec3  vNormal;       // eye-space surface normal

void main() {
    // Color ramp: cool blue (low displacement) → hot orange (high)
    vec3 coldColor = vec3(0.04, 0.16, 0.82);
    vec3 hotColor  = vec3(0.95, 0.38, 0.04);
    vec3 baseColor = mix(coldColor, hotColor, vDisplacement);

    // Diffuse (Lambertian) lighting from a fixed directional source
    vec3  lightDir = normalize(vec3(1.0, 2.0, 1.0)); // eye-space direction
    float diff     = max(dot(normalize(vNormal), lightDir), 0.0);
    float light    = 0.12 + 0.88 * diff; // ambient 0.12 keeps dark faces visible

    gl_FragColor = vec4(baseColor * light, 1.0);
}

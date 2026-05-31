// ════════════════════════════════════════════════════════════════════════════
// Fresnel / Rim Light — Vertex Shader
//
// Forwards the world-space normal and the view direction to the fragment
// shader.  Both must be in the same coordinate space; we choose world space
// because Three.js provides cameraPosition as a world-space built-in.
// ════════════════════════════════════════════════════════════════════════════

varying vec3 vNormal;  // world-space surface normal (unit length)
varying vec3 vViewDir; // unit vector from surface point toward the camera

void main() {
    // mat3(modelMatrix) extracts the upper-left 3×3 rotation/scale block.
    // Multiplying normal by it converts from object space to world space.
    // (For non-uniform scale, the mathematically correct form would use the
    //  inverse-transpose, but uniform scale is assumed here for simplicity.)
    vNormal = normalize(mat3(modelMatrix) * normal);

    // World-space fragment position
    vec4 worldPos = modelMatrix * vec4(position, 1.0);

    // View direction: from surface toward camera (cameraPosition is a
    // Three.js built-in uniform, always in world space)
    vViewDir = normalize(cameraPosition - worldPos.xyz);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}

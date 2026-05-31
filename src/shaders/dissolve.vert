// ════════════════════════════════════════════════════════════════════════════
// Dissolve — Vertex Shader
//
// Standard pass-through.  The dissolve effect lives entirely in the fragment
// shader: vertex positions are unchanged; only pixels are discarded.
// ════════════════════════════════════════════════════════════════════════════

varying vec2 vUv;     // UV coordinates — noise mask is sampled here
varying vec3 vNormal; // eye-space normal — for diffuse shading

void main() {
    vUv     = uv;
    vNormal = normalMatrix * normal;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}

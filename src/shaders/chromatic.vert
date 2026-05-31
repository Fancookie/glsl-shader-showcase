// ════════════════════════════════════════════════════════════════════════════
// Chromatic Aberration — Screen-Quad Vertex Shader
//
// A PlaneGeometry(2, 2) in clip space fills the entire screen exactly.
// Because we use an OrthographicCamera(-1,1,1,-1,0,1), the vertex positions
// map 1:1 to NDC — no matrix multiplication needed.
//
// This is the canonical "full-screen post-process" setup in WebGL/Three.js:
// the actual scene is first rendered to a WebGLRenderTarget, then this quad
// samples that texture and transforms it pixel by pixel.
// ════════════════════════════════════════════════════════════════════════════

varying vec2 vUv;

void main() {
    vUv = uv;
    // position is already in clip space [-1, 1] — no transform required
    gl_Position = vec4(position, 1.0);
}

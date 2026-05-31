# Technical Concepts — Sample 3: GLSL Shader Showcase

This document lists the core technical concepts implemented in this project.
Each entry names the concept, explains it in plain language, and points to
where it appears in the code.

---

## 1. The GPU Pipeline: Vertex → Fragment

A WebGL/GLSL render pass has two programmable stages:

```
CPU (JS)          GPU
─────────         ──────────────────────────────────────────
geometry   ──►   Vertex Shader   (runs once per vertex)
uniforms   ──►   Rasterisation   (GPU-generated: one frag per pixel)
                 Fragment Shader  (runs once per screen pixel)
                 Framebuffer
```

The **vertex shader** runs in parallel for every vertex — thousands at once.
Its only required output is `gl_Position` (clip-space coordinate).
The **fragment shader** runs for every pixel covered by a triangle.
Its only required output is `gl_FragColor` (RGBA color to write).

Varyings (`varying vec3 vNormal`) pass interpolated values between stages.
Three.js built-in uniforms (`projectionMatrix`, `modelViewMatrix`,
`normalMatrix`, `cameraPosition`) are injected automatically into every
`ShaderMaterial`.

---

## 2. Value Noise — `displacement.vert`

```glsl
float hash(vec3 p) {
    p = fract(p * vec3(127.1, 311.7, 74.7));
    p += dot(p, p.yxz + 19.19);
    return fract((p.x + p.y) * p.z);
}
```

`hash()` maps any 3-D integer lattice point to a pseudo-random float in
[0, 1] using cheap prime-based arithmetic — no texture lookup required.

`noise()` then trilinearly interpolates the hash values at the eight integer
corners surrounding a continuous point `p`.  The **smoothstep** polynomial
`u = 3t²−2t³` replaces linear `t` to eliminate the C¹ discontinuities
(grid-ridge artifacts) that plain linear interpolation would leave.

Result: a continuous, approximately isotropic scalar field — the standard
building block for all procedural noise effects.

---

## 3. Vertex Displacement — `displacement.vert`

```glsl
float disp = noise(position * uFrequency + uTime * 0.18);
vec3 displaced = position + normal * (disp - 0.5) * uAmplitude;
```

Sampling noise at the vertex's **own position** (plus a time offset) and
offsetting along the **surface normal** makes the mesh appear to breathe.
The key insight: because the vertex shader runs on the GPU for all 4096
vertices simultaneously, this is essentially free in terms of CPU cost.

The displacement value `disp ∈ [0, 1]` is forwarded to the fragment shader
and used as a color-ramp parameter (blue → orange), making the deformation
directly visible in the coloring.

---

## 4. Fresnel Effect — `fresnel.frag`

**Augustin-Jean Fresnel** described in 1823 how the fraction of light
reflected at a surface boundary depends on the angle of incidence.

Schlick's 1994 approximation:
```
R(θ) ≈ R₀ + (1 − R₀)(1 − cosθ)^power
```

where `cosθ = dot(N, V)`:
- `N·V = 1` → looking straight at surface → low reflectivity → base color
- `N·V = 0` → grazing angle / silhouette → high reflectivity → rim color

```glsl
float cosTheta = max(dot(normalize(vNormal), normalize(vViewDir)), 0.0);
float fresnel  = pow(1.0 - cosTheta, uPower);
vec3  color    = mix(uBaseColor, uRimColor, fresnel);
```

The view direction must be computed in **world space** so it stays correct
as the camera orbits: `vViewDir = normalize(cameraPosition - worldPos.xyz)`.

---

## 5. Fractal Brownian Motion (FBM) — `dissolve.frag`

FBM sums multiple **octaves** of noise at increasing frequencies and
decreasing amplitudes:

```glsl
float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) {
        v += a * noise2(p);  // add octave
        p  = p * 2.0 + vec2(3.7, 1.9); // double frequency
        a *= 0.5;            // halve amplitude
    }
    return v;
}
```

Each octave contributes fine detail at a smaller scale — mimicking how
real turbulent phenomena (clouds, fire, terrain) have structure at
multiple scales simultaneously. 5 octaves gives a good visual complexity
without being too expensive.

---

## 6. Dissolve with `discard` — `dissolve.frag`

```glsl
float mask = fbm(vUv * 3.0 + uTime * 0.07);
if (mask < uThreshold) discard;
```

`discard` terminates a fragment shader invocation immediately, leaving
the pixel untouched (transparent / whatever is behind).  Combined with an
animated `uThreshold`, this creates a dissolve that advances organically
across the mesh surface following the FBM pattern.

The **burn edge** is a thin color band using `smoothstep`:
```glsl
float edge  = smoothstep(uThreshold, uThreshold + 0.055, mask);
vec3  color = mix(burnColor, baseColor, edge);
```
`edge = 0` right at the threshold boundary → pure burn orange.
`edge = 1` further inside the mesh → base blue.

`THREE.DoubleSide` is set so interior faces are visible as the mesh
dissolves, preventing the "hollow shell" look.

---

## 7. Screen-Space Post-Processing — `chromatic.vert / .frag`

The chromatic aberration effect is a **two-pass render**:

**Pass 1** — scene renders to a `WebGLRenderTarget` (an off-screen texture):
```typescript
renderer.setRenderTarget(rt);
renderer.render(scene, camera);
renderer.setRenderTarget(null);
```

**Pass 2** — a `PlaneGeometry(2, 2)` viewed through an
`OrthographicCamera(-1, 1, 1, -1, 0, 1)` exactly fills clip space.
The fragment shader samples the captured texture three times:
```glsl
vec2 offset = normalize(center) * dist * dist * uStrength;
float r = texture2D(tScene, vUv - offset).r;
float g = texture2D(tScene, vUv).g;
float b = texture2D(tScene, vUv + offset * 1.3).b;
```

The offset grows with `dist²` from the screen center — matching the
real radial barrel-distortion pattern produced by simple camera lenses.
Blue is shifted more than red (shorter wavelength = stronger refraction).

A **vignette** (`smoothstep(0.85, 0.20, dist)`) darkens the corners,
drawing attention to the center and completing the "real lens" aesthetic.

---

## 8. Uniforms and Animation

All shaders receive `uTime` (seconds since start) as a `THREE.ShaderMaterial`
uniform updated every frame in the `requestAnimationFrame` loop:

```typescript
const t = performance.now() / 1000;
displMat.uniforms.uTime.value   = t;
fresnelMat.uniforms.uTime.value = t;
// etc.
```

This is the idiomatic WebGL pattern for GPU animation: the CPU sends one
float per shader per frame; the GPU does all the per-vertex/per-pixel
computation in parallel. The dissolve threshold uses a sin wave:
```typescript
dissolveMat.uniforms.uThreshold.value = Math.sin(t * 0.4) * 0.5 + 0.5;
```
giving a smooth 0→1→0 cycle over ~15 seconds.

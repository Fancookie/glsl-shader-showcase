# Sample 3 — GLSL Shader Showcase

A browser-based interactive showcase of four hand-written GLSL shaders,
built with **Three.js + TypeScript + Vite**. Every shader is in its own
commented `.vert` / `.frag` file — no shader graph, no node editor,
no generated code.

Drag to orbit · scroll to zoom · click the tabs to switch shaders.

---

## What it demonstrates

| Shader | Stage | Core technique |
|---|---|---|
| **Vertex Displacement** | Vertex | Value noise → normal offset; color mapped to displacement |
| **Fresnel / Rim Light** | Fragment | Schlick approximation; Blinn-Phong specular |
| **Dissolve** | Fragment | FBM noise mask + `discard`; smoothstep burn edge |
| **Chromatic Aberration** | Post-process | Two-pass render: scene → RenderTarget → screen quad |

All shaders are animated via a `uTime` uniform passed each frame.
No Three.js lights or materials are used — lighting is implemented from
scratch inside each shader.

---

## How to run

**Requirements:** Node.js 18+

```bash
cd 03-shader-showcase
npm install
npm run dev
# → http://localhost:5173
```

No global installs, no build step needed for development.

---

## Controls

| Input | Action |
|---|---|
| **Left drag** | Orbit camera |
| **Scroll / pinch** | Zoom |
| **Tab buttons** | Switch active shader |

---

## Screenshots

![Shader 1](media/Screenshot%202026-05-31%20142741.png)
![Shader 2](media/Screenshot%202026-05-31%20142824.png)
![Shader 3](media/Screenshot%202026-05-31%20145458.png)
![Shader 4](media/Screenshot%202026-05-31%20145754.png)

---

## Project structure

```
03-shader-showcase/
├── src/
│   ├── main.ts                  # Scene, materials, UI, animate loop
│   └── shaders/
│       ├── displacement.vert    # Per-vertex noise displacement
│       ├── displacement.frag    # Displacement→color + diffuse lighting
│       ├── fresnel.vert         # World-space normal + view direction
│       ├── fresnel.frag         # Schlick Fresnel + Blinn-Phong specular
│       ├── dissolve.vert        # Standard pass-through
│       ├── dissolve.frag        # FBM mask + discard + burn edge
│       ├── chromatic.vert       # Screen-quad clip-space pass-through
│       └── chromatic.frag       # Radial RGB channel separation + vignette
├── index.html                   # Dark-theme UI, tab buttons
├── package.json
└── tsconfig.json
```

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

// Shader source — imported as raw strings via Vite's ?raw loader.
// Each file is a self-contained, commented GLSL program.
import displVert    from './shaders/displacement.vert?raw';
import displFrag    from './shaders/displacement.frag?raw';
import fresnelVert  from './shaders/fresnel.vert?raw';
import fresnelFrag  from './shaders/fresnel.frag?raw';
import dissolveVert from './shaders/dissolve.vert?raw';
import dissolveFrag from './shaders/dissolve.frag?raw';
import chromaVert   from './shaders/chromatic.vert?raw';
import chromaFrag   from './shaders/chromatic.frag?raw';

// ── Renderer ─────────────────────────────────────────────────────────────────
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);

// ── Scene / Camera ────────────────────────────────────────────────────────────
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x050510);

const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 0, 4);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping   = true;
controls.dampingFactor   = 0.06;
controls.enablePan       = false; // prevent accidental target-offset via right-drag
controls.autoRotate      = true;
controls.autoRotateSpeed = 0.8;

// ── Geometry ──────────────────────────────────────────────────────────────────
// TorusKnot has good silhouette complexity (ideal for Fresnel) and enough
// vertex density (128 × 32 = 4096 verts) for smooth displacement.
const geometry = new THREE.TorusKnotGeometry(1, 0.35, 128, 32);

// ── Materials ─────────────────────────────────────────────────────────────────

// 1 — Vertex Displacement
const displMat = new THREE.ShaderMaterial({
  uniforms: {
    uTime:      { value: 0.0 },
    uAmplitude: { value: 0.28 },
    uFrequency: { value: 0.9 },
  },
  vertexShader:   displVert,
  fragmentShader: displFrag,
});

// 2 — Fresnel / Rim Light
const fresnelMat = new THREE.ShaderMaterial({
  uniforms: {
    uTime:      { value: 0.0 },
    uPower:     { value: 3.2 },
    uBaseColor: { value: new THREE.Color(0x081530) },
    uRimColor:  { value: new THREE.Color(0x38c8ff) },
  },
  vertexShader:   fresnelVert,
  fragmentShader: fresnelFrag,
});

// 3 — Dissolve with FBM noise
const dissolveMat = new THREE.ShaderMaterial({
  uniforms: {
    uTime:      { value: 0.0 },
    uThreshold: { value: 0.0 },
  },
  vertexShader:   dissolveVert,
  fragmentShader: dissolveFrag,
  side:           THREE.DoubleSide, // show inner faces as mesh dissolves
});

// ── Mesh ──────────────────────────────────────────────────────────────────────
const mesh = new THREE.Mesh(geometry, displMat);
scene.add(mesh);

// ── Post-Process: Chromatic Aberration ───────────────────────────────────────
// Step 1: render the scene to a texture (WebGLRenderTarget)
const rt = new THREE.WebGLRenderTarget(innerWidth, innerHeight);

// Step 2: a 2×2 PlaneGeometry exactly fills clip space when viewed through
//         an orthographic camera with bounds (-1, 1, 1, -1).
const screenScene  = new THREE.Scene();
const screenCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

const chromaMat = new THREE.ShaderMaterial({
  uniforms: {
    tScene:    { value: rt.texture },
    uStrength: { value: 0.008 },
    uTime:     { value: 0.0 },
  },
  vertexShader:   chromaVert,
  fragmentShader: chromaFrag,
  depthTest:  false,
  depthWrite: false,
});
screenScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), chromaMat));

// ── Shader Metadata (for the UI) ──────────────────────────────────────────────
const shaders = [
  {
    label: '01  Displacement',
    name:  'Vertex Displacement',
    desc:  'The vertex shader displaces each point along its surface normal by a ' +
           'value noise sample. Color maps displacement 0→1 from blue to orange. ' +
           'Entirely GPU-driven — zero CPU work per frame.',
  },
  {
    label: '02  Fresnel',
    name:  'Fresnel / Rim Light',
    desc:  'pow(1 − dot(N, V), p) peaks at silhouette edges where normal and view ' +
           'direction are perpendicular. Physically: why glass looks reflective at ' +
           'grazing angles. Here used as a stylised rim light.',
  },
  {
    label: '03  Dissolve',
    name:  'Dissolve with FBM Noise',
    desc:  'Fragment shader calls discard where fbm(uv) < threshold. A smoothstep ' +
           'band at the boundary gets an orange burn color. Threshold is animated ' +
           '0→1→0 — the mesh repeatedly dissolves and reforms.',
  },
  {
    label: '04  Chromatic Aberration',
    name:  'Chromatic Aberration (Post-process)',
    desc:  'Scene renders to a texture, then a screen-space shader samples R, G, B ' +
           'at radially offset UVs — simulating lens color fringing. Offset grows ' +
           'with dist² from center, matching real barrel distortion.',
  },
] as const;

// ── UI ────────────────────────────────────────────────────────────────────────
let activeShader = 0;

const tabsEl = document.getElementById('shader-tabs')!;
const nameEl = document.getElementById('info-name')!;
const descEl = document.getElementById('info-desc')!;

function setShader(idx: number): void {
  activeShader = idx;

  // For shaders 0–2 set the mesh material directly.
  // Shader 3 uses fresnelMat for the 3-D pass (set in animate()).
  const mats = [displMat, fresnelMat, dissolveMat] as const;
  if (idx < 3) mesh.material = mats[idx];

  nameEl.textContent = shaders[idx].name;
  descEl.textContent = shaders[idx].desc;

  tabsEl.querySelectorAll<HTMLButtonElement>('.tab').forEach((el, i) => {
    el.classList.toggle('active', i === idx);
  });
}

shaders.forEach((s, i) => {
  const btn = document.createElement('button');
  btn.className = `tab${i === 0 ? ' active' : ''}`;
  btn.textContent = s.label;
  btn.addEventListener('click', () => setShader(i));
  tabsEl.appendChild(btn);
});

setShader(0);

// ── Resize ────────────────────────────────────────────────────────────────────
window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  rt.setSize(innerWidth, innerHeight);
});

// ── Animate ───────────────────────────────────────────────────────────────────
function animate(): void {
  requestAnimationFrame(animate);

  const t = performance.now() / 1000;

  // Update time uniforms every frame
  displMat.uniforms.uTime.value    = t;
  fresnelMat.uniforms.uTime.value  = t;
  dissolveMat.uniforms.uTime.value = t;
  chromaMat.uniforms.uTime.value   = t;

  // Animate dissolve threshold: full mesh → nothing → full mesh (~15 s cycle)
  dissolveMat.uniforms.uThreshold.value = Math.sin(t * 0.4) * 0.5 + 0.5;

  // Breathe the aberration strength — strong enough to be clearly visible
  chromaMat.uniforms.uStrength.value = 0.022 + 0.010 * Math.sin(t * 1.4);

  controls.update();

  if (activeShader === 3) {
    // ── Two-pass render ────────────────────────────────────────────────────
    // Pass 1: render with displacement mat (orange↔blue gradient gives
    // clearly separable RGB channels — Fresnel is too monochrome to show the effect)
    mesh.material = displMat;
    renderer.setRenderTarget(rt);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);

    // Pass 2: apply chromatic aberration on the screen quad
    chromaMat.uniforms.tScene.value = rt.texture;
    renderer.render(screenScene, screenCamera);
  } else {
    renderer.render(scene, camera);
  }
}

animate();

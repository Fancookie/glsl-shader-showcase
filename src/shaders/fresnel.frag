// ════════════════════════════════════════════════════════════════════════════
// Fresnel / Rim Light — Fragment Shader
//
// The Fresnel equations describe how much light is reflected vs. refracted
// at a surface boundary, as a function of the viewing angle.
//
// Schlick's approximation (1994):
//   R(θ) ≈ R₀ + (1 − R₀)(1 − cosθ)^power
//
// cosθ = dot(N, V).  When N and V are parallel (looking straight at the
// surface) cosθ = 1 → R = R₀ (minimal reflection).  When perpendicular
// (grazing angle / silhouette edge) cosθ = 0 → R = 1 (full rim color).
//
// Here we use this purely as a stylised rim light, not physically accurate.
// ════════════════════════════════════════════════════════════════════════════

uniform float uTime;
uniform float uPower;      // rim sharpness: higher = thinner rim band
uniform vec3  uBaseColor;  // center color (low Fresnel)
uniform vec3  uRimColor;   // edge color  (high Fresnel)

varying vec3 vNormal;
varying vec3 vViewDir;

void main() {
    float cosTheta = max(dot(normalize(vNormal), normalize(vViewDir)), 0.0);

    // Fresnel term: 0 at center, 1 at silhouette edges
    float fresnel = pow(1.0 - cosTheta, uPower);

    // Gentle animated pulse so the rim "breathes"
    float pulse = 0.80 + 0.20 * sin(uTime * 1.6);
    fresnel *= pulse;

    vec3 color = mix(uBaseColor, uRimColor, fresnel);

    // Add a modest Blinn-Phong specular highlight
    vec3  lightDir  = normalize(vec3(1.0, 1.5, 1.0));
    vec3  halfVec   = normalize(lightDir + normalize(vViewDir));
    float spec      = pow(max(dot(normalize(vNormal), halfVec), 0.0), 48.0) * 0.5;

    gl_FragColor = vec4(color + vec3(spec), 1.0);
}

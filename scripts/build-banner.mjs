/**
 * Génère assets/banner.svg : bannière animée du profil GitHub,
 * même univers que le portfolio (réseau de neurones cyan / violet).
 *
 * Lancer depuis la racine du dépôt :  node scripts/build-banner.mjs
 *
 * L'animation est en CSS + SMIL, à l'intérieur du SVG : GitHub affiche le
 * fichier comme une image, donc pas de JavaScript (il serait bloqué).
 * Positions tirées d'un générateur à graine fixe : même rendu à chaque fois.
 */
import { writeFileSync, mkdirSync } from 'node:fs'

const W = 1200
const H = 300

// Générateur pseudo-aléatoire à graine (mulberry32), comme dans le portfolio
function mulberry32(a) {
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rand = mulberry32(2026)

// Couches verticales à gauche et à droite ; le centre reste libre pour le texte
const layersX = [60, 150, 240, 960, 1050, 1140]
const counts = [4, 5, 4, 4, 5, 4]
const layers = layersX.map((x, li) =>
  Array.from({ length: counts[li] }, (_, i) => ({
    x: x + (rand() - 0.5) * 30,
    y: ((i + 1) / (counts[li] + 1)) * H + (rand() - 0.5) * 26,
    color: li < 3 ? '#00E5FF' : '#8B5CF6',
  })),
)

// Connexions entre couches voisines d'un même côté
const edges = []
for (const [a, b] of [[0, 1], [1, 2], [3, 4], [4, 5]]) {
  for (const p of layers[a]) for (const q of layers[b]) if (rand() > 0.35) edges.push([p, q])
}

const lines = edges
  .map(([p, q]) => `<line x1="${p.x.toFixed(1)}" y1="${p.y.toFixed(1)}" x2="${q.x.toFixed(1)}" y2="${q.y.toFixed(1)}" stroke="url(#edge)" stroke-opacity="${(0.15 + rand() * 0.2).toFixed(2)}"/>`)
  .join('\n    ')

// Signaux lumineux qui parcourent certaines connexions (animation SMIL)
const signals = edges
  .filter(() => rand() < 0.3)
  .map(([p, q], i) => {
    const dur = (1.6 + rand() * 1.8).toFixed(2)
    const begin = (rand() * 3).toFixed(2)
    const color = i % 2 ? '#00E5FF' : '#A78BFA'
    return `<circle r="2.6" fill="${color}" filter="url(#glow)">
      <animateMotion dur="${dur}s" begin="${begin}s" repeatCount="indefinite" path="M${p.x.toFixed(1)},${p.y.toFixed(1)} L${q.x.toFixed(1)},${q.y.toFixed(1)}"/>
      <animate attributeName="opacity" values="0;1;1;0" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/>
    </circle>`
  })
  .join('\n    ')

// Neurones : halo qui "respire" + cœur net
const nodes = layers
  .flat()
  .map((n, i) => {
    const r = 3.5 + rand() * 2.5
    const delay = (rand() * 3).toFixed(2)
    return `<circle class="halo" style="animation-delay:${delay}s" cx="${n.x.toFixed(1)}" cy="${n.y.toFixed(1)}" r="${(r * 2.6).toFixed(1)}" fill="${n.color}" filter="url(#glow)"/>
    <circle cx="${n.x.toFixed(1)}" cy="${n.y.toFixed(1)}" r="${r.toFixed(1)}" fill="${n.color}"/>`
  })
  .join('\n    ')

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Walid EL KHADIR — Étudiant en IA &amp; Data Science, Développeur Full Stack">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#05060f"/><stop offset="1" stop-color="#0b0820"/>
    </linearGradient>
    <radialGradient id="glowL" cx="0.15" cy="0.5" r="0.45"><stop offset="0" stop-color="#00E5FF" stop-opacity="0.14"/><stop offset="1" stop-color="#00E5FF" stop-opacity="0"/></radialGradient>
    <radialGradient id="glowR" cx="0.85" cy="0.5" r="0.45"><stop offset="0" stop-color="#8B5CF6" stop-opacity="0.2"/><stop offset="1" stop-color="#8B5CF6" stop-opacity="0"/></radialGradient>
    <linearGradient id="edge" x1="0" x2="1"><stop offset="0" stop-color="#00E5FF"/><stop offset="1" stop-color="#8B5CF6"/></linearGradient>
    <linearGradient id="name" x1="0" x2="1"><stop offset="0" stop-color="#00E5FF"/><stop offset="1" stop-color="#A78BFA"/></linearGradient>
    <filter id="glow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="3"/></filter>
  </defs>
  <style>
    .halo { opacity: .35; animation: pulse 3s ease-in-out infinite; }
    @keyframes pulse { 0%, 100% { opacity: .15 } 50% { opacity: .6 } }
    .t { font-family: 'Segoe UI', 'Inter', 'Helvetica Neue', Arial, sans-serif; }
    .m { font-family: 'JetBrains Mono', 'Cascadia Code', Consolas, 'Courier New', monospace; }
    @media (prefers-reduced-motion: reduce) { .halo { animation: none } }
  </style>

  <rect width="${W}" height="${H}" rx="18" fill="url(#bg)"/>
  <rect width="${W}" height="${H}" rx="18" fill="url(#glowL)"/>
  <rect width="${W}" height="${H}" rx="18" fill="url(#glowR)"/>

  <g stroke-width="1">
    ${lines}
  </g>
  <g>
    ${signals}
  </g>
  <g>
    ${nodes}
  </g>

  <text class="m" x="600" y="98" text-anchor="middle" font-size="18" fill="#00E5FF"><tspan fill="#6b7394">// </tspan>Bonjour, je suis</text>
  <text class="t" x="600" y="158" text-anchor="middle" font-size="54" font-weight="700" fill="#E6E9F5">Walid <tspan fill="url(#name)">EL KHADIR</tspan></text>
  <text class="t" x="600" y="202" text-anchor="middle" font-size="20" fill="#C9CEE3">Étudiant en IA &amp; Data Science · Développeur Full Stack · Automatisation n8n</text>
  <text class="m" x="600" y="240" text-anchor="middle" font-size="15" fill="#8b93b3">Midelt, Maroc · Développeur Automatisation &amp; Web @Maamora</text>
</svg>
`

mkdirSync('assets', { recursive: true })
writeFileSync('assets/banner.svg', svg)
console.log('assets/banner.svg généré')

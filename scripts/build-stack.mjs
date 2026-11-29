/**
 * Génère assets/stack-*.svg : les rangées d'icônes de la stack, animées en
 * « vague » douce (chaque icône monte et descend légèrement, en décalé).
 *
 * Lancer depuis la racine du dépôt :  node scripts/build-stack.mjs
 * (nécessite Internet : les icônes sont téléchargées puis intégrées au SVG)
 *
 * Sources des icônes :
 *  - skillicons.dev (tuiles sombres arrondies)
 *  - simpleicons.org pour celles qui n'existent pas sur skillicons :
 *    on les place dans une tuile identique pour garder un rendu uniforme.
 *
 * Pourquoi intégrer les icônes dans nos propres SVG ? GitHub interdit le CSS
 * dans un README, mais autorise l'animation à l'intérieur d'une image SVG.
 */
import { writeFileSync, mkdirSync } from 'node:fs'

const SIZE = 48 // taille d'une icône à l'écran
const GAP = 12 // espace entre deux icônes
const PAD = 8 // marge haute/basse pour laisser la place au mouvement

// Rangées : [nom du fichier, liste d'icônes]
// 'si:nom:couleur' = icône simpleicons dans une tuile ; sinon id skillicons
const ROWS = {
  web: ['react', 'ts', 'js', 'nextjs', 'tailwind', 'bootstrap', 'laravel', 'php', 'nodejs'],
  data: ['mysql', 'mongodb', 'supabase', 'postgres'],
  ai: ['python', 'sklearn', 'si:pandas:E70488', 'si:numpy:4DABCF', 'si:jupyter:F37626'],
  tools: ['si:n8n:EA4B71', 'git', 'github', 'docker', 'vscode', 'postman'],
}

async function fetchText(url) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${res.status} pour ${url}`)
  return res.text()
}

// Renomme les id internes (dégradés, masques…) pour éviter les collisions
// quand plusieurs icônes sont réunies dans un même fichier SVG.
function prefixIds(svg, prefix) {
  return svg
    .replace(/id="([^"]+)"/g, `id="${prefix}-$1"`)
    .replace(/url\(#([^)]+)\)/g, `url(#${prefix}-$1)`)
    .replace(/href="#([^"]+)"/g, `href="#${prefix}-$1"`)
}

// Contenu intérieur (viewBox 256×256) d'une icône
async function iconInner(id, prefix) {
  if (id.startsWith('si:')) {
    const [, name, color] = id.split(':')
    const svg = await fetchText(`https://cdn.simpleicons.org/${name}/${color}`)
    const paths = svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>.*?<\/title>/, '')
    // Tuile identique à skillicons (fond #242938, coins arrondis), logo centré
    return `<rect width="256" height="256" fill="#242938" rx="60"/><g transform="translate(56 56) scale(6)" fill="#${color}">${paths}</g>`
  }
  const svg = await fetchText(`https://skillicons.dev/icons?i=${id}&theme=dark`)
  // Le SVG renvoyé contient l'icône complète (un <svg> 256×256) dans un
  // <g transform="translate(0, 0)"> : on récupère ce <svg> en entier
  const inner = svg.match(/<g transform="translate\(0, 0\)">\s*(<svg[\s\S]*<\/svg>)\s*<\/g>/)
  if (!inner) throw new Error(`Format inattendu pour ${id}`)
  return prefixIds(inner[1], prefix)
}

mkdirSync('assets', { recursive: true })

for (const [name, icons] of Object.entries(ROWS)) {
  const width = icons.length * SIZE + (icons.length - 1) * GAP
  const height = SIZE + PAD * 2
  const parts = []
  for (const [i, id] of icons.entries()) {
    const inner = await iconInner(id, `${name}${i}`)
    const x = i * (SIZE + GAP)
    parts.push(
      `<g class="i" style="animation-delay:${(i * 0.18).toFixed(2)}s"><svg x="${x}" y="${PAD}" width="${SIZE}" height="${SIZE}" viewBox="0 0 256 256">${inner}</svg></g>`,
    )
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none">
<style>
  .i { animation: wave 3.2s ease-in-out infinite; }
  @keyframes wave { 0%, 60%, 100% { transform: translateY(0) } 30% { transform: translateY(-${PAD - 2}px) } }
  @media (prefers-reduced-motion: reduce) { .i { animation: none } }
</style>
${parts.join('\n')}
</svg>
`
  writeFileSync(`assets/stack-${name}.svg`, svg)
  console.log(`assets/stack-${name}.svg (${icons.length} icônes)`)
}

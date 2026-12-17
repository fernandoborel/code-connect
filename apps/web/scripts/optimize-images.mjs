// Gera variantes AVIF e WebP responsivas das imagens exportadas do Figma.
// Uso: `pnpm web images` (rode de novo sempre que um dos PNGs abaixo for substituído).
import { stat } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const publicDir = fileURLToPath(new URL('../public/', import.meta.url))

// Larguras geradas por imagem — mantenha em sincronia com `src/components/pages/banners.ts`.
// Nunca passe da largura do PNG original (as imagens da página "Sobre nós" têm 1024px).
const images = [
  { name: 'banner-login', widths: [640, 1040, 1344] },
  { name: 'banner-cadastro', widths: [640, 1040, 1344] },
  { name: 'sobre-hero', widths: [640, 1024] },
  { name: 'sobre-missao', widths: [640, 1024] },
]
const formats = {
  avif: (img) => img.avif({ quality: 55, effort: 6 }),
  webp: (img) => img.webp({ quality: 75, effort: 6 }),
}

const kb = (bytes) => `${Math.round(bytes / 1024)} KB`

for (const { name, widths } of images) {
  const source = `${publicDir}${name}.png`
  console.log(`${name}.png (${kb((await stat(source)).size)})`)
  for (const width of widths) {
    for (const [ext, encode] of Object.entries(formats)) {
      const output = `${publicDir}${name}-${width}.${ext}`
      // As imagens não usam transparência: descarta o canal alfa.
      const { size } = await encode(sharp(source).removeAlpha().resize({ width })).toFile(output)
      console.log(`  → ${name}-${width}.${ext} (${kb(size)})`)
    }
  }
}

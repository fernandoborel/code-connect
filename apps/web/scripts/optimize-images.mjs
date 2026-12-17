// Gera variantes AVIF e WebP responsivas dos banners exportados do Figma.
// Uso: `pnpm web images` (rode de novo sempre que um banner-*.png for substituído).
import { stat } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const publicDir = fileURLToPath(new URL('../public/', import.meta.url))

const banners = ['banner-login', 'banner-cadastro']
const widths = [640, 1040, 1344]
const formats = {
  avif: (img) => img.avif({ quality: 55, effort: 6 }),
  webp: (img) => img.webp({ quality: 75, effort: 6 }),
}

const kb = (bytes) => `${Math.round(bytes / 1024)} KB`

for (const name of banners) {
  const source = `${publicDir}${name}.png`
  console.log(`${name}.png (${kb((await stat(source)).size)})`)
  for (const width of widths) {
    for (const [ext, encode] of Object.entries(formats)) {
      const output = `${publicDir}${name}-${width}.${ext}`
      // Os banners não usam transparência: descarta o canal alfa.
      const { size } = await encode(sharp(source).removeAlpha().resize({ width })).toFile(output)
      console.log(`  → ${name}-${width}.${ext} (${kb(size)})`)
    }
  }
}

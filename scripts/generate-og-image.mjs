import sharp from 'sharp'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const logoPath = process.argv[2] ?? 'public/og/logo.svg'

const logo = await sharp(path.join(root, logoPath))
  .resize({ width: 800, height: 360, fit: 'inside' })
  .png()
  .toBuffer()

const logoMeta = await sharp(logo).metadata()

await sharp({
  create: {
    width: 1200,
    height: 630,
    channels: 4,
    background: { r: 244, g: 247, b: 255, alpha: 1 },
  },
})
  .composite([
    {
      input: logo,
      left: Math.round((1200 - (logoMeta.width ?? 640)) / 2),
      top: Math.round((630 - (logoMeta.height ?? 242)) / 2),
    },
  ])
  .png({ quality: 92 })
  .toFile(path.join(root, 'public/og/og-image.png'))

console.log('OG image created')

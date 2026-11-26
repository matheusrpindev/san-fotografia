// Gera o logo com fundo transparente a partir da versão de fundo preto.
import sharp from 'sharp';
const [src, out] = process.argv.slice(2);
const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const px = Buffer.alloc(info.width * info.height * 4);
for (let i = 0, j = 0; i < data.length; i += 3, j += 4) {
  const a = Math.max(data[i], data[i + 1], data[i + 2]);
  const k = a ? 255 / a : 0;
  px[j] = Math.min(255, data[i] * k); px[j + 1] = Math.min(255, data[i + 1] * k); px[j + 2] = Math.min(255, data[i + 2] * k); px[j + 3] = a;
}
const img = sharp(px, { raw: { width: info.width, height: info.height, channels: 4 } }).trim();
const meta = await img.png().toFile(out);
console.log(meta.width, meta.height);

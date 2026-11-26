import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';

export default defineConfig({
  output: 'server',
  adapter: cloudflare({ imageService: 'passthrough' }),
  security: { checkOrigin: true },
  // O painel usa sessões próprias no D1; sem isto o adaptador criaria um KV à toa.
  session: false,
});

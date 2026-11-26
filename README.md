# SAN Fotografia

Site e painel do fotógrafo. Astro + Cloudflare Workers, com fotos no KV e dados no D1.

- Site público: `/`, `/casamentos`, `/retratos`, `/ensaios`, `/eventos`
- Painel: `/painel` (login por senha; upload, ordem, capa, destaque, ocultar e excluir fotos)
- Textos, serviços e contatos: `src/lib/site.ts`

## Rodar localmente

```bash
npm install
cp .dev.vars.example .dev.vars   # e cole o hash gerado por: npm run senha -- "sua senha"
npm run types
npm run db:local
npm run dev
```

## Publicar (Cloudflare)

O deploy é feito pelo próprio Cloudflare a cada push na `main` (Workers & Pages → projeto
`san-fotografia`, ligado a este repositório; build `npm run build`, deploy `npx wrangler deploy`).
O D1 e o namespace KV já existem e estão apontados no `wrangler.jsonc`.

```bash
npm run db:remote                               # aplica migrations novas no D1 de produção
npm run senha -- "senha do painel"              # gera o hash para trocar a senha
npx wrangler secret put ADMIN_PASSWORD_HASH     # cole o hash gerado
```

## Como as fotos funcionam

O navegador reduz cada foto (2400 px e miniatura de 900 px, WebP) antes do envio. O servidor confere o
tipo real do arquivo, grava no KV com nome aleatório e registra no D1. A primeira foto publicada de
cada serviço é a capa na página inicial; as marcadas como "Destaque" aparecem na seção de destaques.

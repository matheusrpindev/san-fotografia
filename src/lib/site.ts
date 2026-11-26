// Dados fixos do site. Textos e contatos ficam aqui para serem fáceis de ajustar.
export const SITE = {
  name: 'SAN Fotografia',
  tagline: 'Casamentos, retratos, ensaios e eventos.',
  region: 'São Paulo e Grande São Paulo',
  whatsapp: '5511951001303',
  whatsappLabel: '(11) 95100-1303',
  instagram: 'studiosan.fotografia',
} as const;

// `description` aparece nos cartões da página inicial; `summary` é o resumo da página do serviço.
export const SERVICES = [
  {
    slug: 'casamentos',
    title: 'Casamentos',
    description: 'Fotografia de casamento.',
    summary:
      'Do making of à festa, registro o dia de vocês com atenção aos momentos espontâneos, às pessoas queridas e aos detalhes que contam a história do casamento.',
  },
  {
    slug: 'retratos',
    title: 'Retratos profissionais',
    description: 'Retratos corporativos e de perfil profissional.',
    summary:
      'Retratos para LinkedIn, site, currículo e material de divulgação. Atendo profissionais autônomos, executivos e equipes de empresas.',
  },
  {
    slug: 'ensaios',
    title: 'Ensaios',
    description: 'Ensaios individuais, de casal, gestante e família.',
    summary:
      'Ensaios individuais, de casal, gestante, família e 15 anos, em estúdio ou ao ar livre, pensados junto com você para ter a sua cara.',
  },
  {
    slug: 'eventos',
    title: 'Eventos',
    description: 'Aniversários, formaturas e eventos corporativos.',
    summary:
      'Cobertura de aniversários, formaturas, confraternizações e eventos corporativos, do ambiente e da decoração aos momentos mais importantes.',
  },
] as const;

export type ServiceSlug = (typeof SERVICES)[number]['slug'];

export function getService(slug: string | undefined | null) {
  return SERVICES.find((s) => s.slug === slug);
}

export function whatsAppLink(message?: string) {
  const base = `https://wa.me/${SITE.whatsapp}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export const instagramLink = `https://www.instagram.com/${SITE.instagram}/`;

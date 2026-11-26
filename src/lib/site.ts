// Dados fixos do site. Textos e contatos ficam aqui para serem fáceis de ajustar.
export const SITE = {
  name: 'SAN Fotografia',
  tagline: 'Casamentos, retratos, ensaios e eventos.',
  whatsapp: '5511951001303',
  whatsappLabel: '(11) 95100-1303',
  instagram: 'studiosan.fotografia',
} as const;

export const SERVICES = [
  { slug: 'casamentos', title: 'Casamentos', description: 'Fotografia de casamento.' },
  { slug: 'retratos', title: 'Retratos profissionais', description: 'Retratos corporativos e de perfil profissional.' },
  { slug: 'ensaios', title: 'Ensaios', description: 'Ensaios individuais, de casal, gestante e família.' },
  { slug: 'eventos', title: 'Eventos', description: 'Aniversários, formaturas e eventos corporativos.' },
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

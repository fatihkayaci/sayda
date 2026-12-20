export const blogCategories: { key: string; label: string }[] = [
  { key: 'kentsel-donusum', label: 'Kentsel Dönüşüm' },
  { key: 'kat-karsiligi', label: 'Kat Karşılığı' },
  { key: 'muteahhitlik', label: 'Müteahhitlik' },
];

export const blogCategoryLabel: Record<string, string> = Object.fromEntries(
  blogCategories.map((c) => [c.key, c.label])
);

// Post bodies live in `blog.json` as blocks; a post may override its reading time with `readMinutes`.
// Text may carry **bold** and [links](/path); render it with `inline()`.
export type BlogBlock =
  | { type: 'lead' | 'p' | 'heading' | 'note' | 'sources'; text: string }
  | { type: 'quote'; text: string; author?: string }
  /** Contact box inside the text: a question about the reader's own case, then phone and form. */
  | { type: 'cta'; title: string; text: string }
  /** One-line call to action with the phone number, for right after the part that answers the title. */
  | { type: 'cta-line'; text: string }
  | { type: 'steps'; items: { title?: string; text: string }[] }
  | { type: 'list'; items: string[] }
  | { type: 'table'; head: string[]; rows: string[][] }
  | { type: 'faq'; items: { question: string; answer: string }[] };

const blockText = (block: BlogBlock): string => {
  switch (block.type) {
    case 'steps':
      return block.items.map((i) => `${i.title ?? ''} ${i.text}`).join(' ');
    case 'list':
      return block.items.join(' ');
    case 'table':
      return [block.head, ...block.rows].flat().join(' ');
    case 'faq':
      return block.items.map((i) => `${i.question} ${i.answer}`).join(' ');
    case 'cta':
    case 'cta-line':
      return '';
    default:
      return block.text;
  }
};

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Turns the small markup used in blog.json (**bold**, [text](href)) into HTML; everything else is escaped. */
export function inline(text: string): string {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label: string, href: string) =>
      href.startsWith('/')
        ? `<a href="${href}">${label}</a>`
        : `<a href="${href}" target="_blank" rel="noopener">${label}</a>`
    );
}

/** Plain text of inline markup, for JSON-LD and other places that take no HTML. */
export const plain = (text: string) => text.replace(/\*\*(.+?)\*\*/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

export function readMinutes(post: { blocks: unknown[]; readMinutes?: number }): number {
  if (post.readMinutes) return post.readMinutes;
  const words = (post.blocks as BlogBlock[]).map(blockText).join(' ').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

// Every post is written in the founder's name (see the founder section on /hakkimizda).
export const blogAuthor = {
  name: 'Ali Orhan Onur',
  role: 'Kurucu & Genel Müdür, İnşaat Mühendisi',
  initials: 'AO',
  href: '/hakkimizda#kurucu',
};

// Shape of a post in `blog.json`.
export interface BlogPost {
  slug: string;
  title: string;
  seoTitle: string;
  seoDescription: string;
  date: string;
  image: string;
  excerpt: string;
  category: string;
  blocks: BlogBlock[];
  readMinutes?: number;
}

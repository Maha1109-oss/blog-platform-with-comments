import type { Category, Post } from './types.ts';

export interface SeedEssay {
  id: string;
  title: string;
  subtitle: string;
  category: Category;
  tags: string[];
  coverImage: string;
  content: string;
  publishedLabel: string;
}

export const EDITORIAL_COVER_CHOICES = [
  {
    label: 'Timber Library',
    url: '/src/assets/images/cover_urban_architecture_1797774920204.jpg',
  },
  {
    label: 'Letterpress Type',
    url: '/src/assets/images/cover_analog_craft_1797774919652.jpg',
  },
  {
    label: 'Coastal Fog',
    url: '/src/assets/images/cover_coastal_fog_1797774920654.jpg',
  },
  {
    label: 'Field Notebook',
    url: '/src/assets/images/cover_botanical_notes_1797774919964.jpg',
  },
  {
    label: 'Ceramic Studio',
    url: '/src/assets/images/cover_ceramic_studio_1797774918496.jpg',
  },
] as const;

export const SEED_ESSAYS: SeedEssay[] = [
  {
    id: 'quiet-civic-room',
    title: 'The Quiet Civic Room',
    subtitle:
      'Why the best contemporary libraries still organize themselves around daylight, long oak tables, and the acoustic calm of shared reading.',
    category: 'Architecture',
    tags: ['libraries', 'timber', 'daylight', 'civic'],
    coverImage: '/src/assets/images/cover_urban_architecture_1797774920204.jpg',
    publishedLabel: 'Spring Issue',
    content: `Step inside a well-proportioned reading room at four in the afternoon and you notice the silence before you notice the books. It is not the sealed quiet of an office corridor or a gallery vault. It is a lived-in stillness built from timber soffits, soft linen light, and the gentle friction of pages turning across a long table.

In an era when nearly every public institution has been pressured to behave like a coffee bar or a coworking lobby, the most enduring new libraries resist constant stimulation. Instead, they treat attention itself as a fragile civic resource worthy of careful engineering.

## Proportions that invite lingering

Ceiling height changes how a room holds a crowd. Low suspended ceilings amplify small conversations into background haze, while a double-height timber bay diffuses sound upward and slows the eye. When tall north or east windows line one side of the hall, the floor becomes a slow sundial marking the hours without a wall clock.

> A generous table does not demand that strangers speak. It simply lets them share the same light without guarding an invisible border.

Board-formed concrete alongside pale oak creates a second layer of honesty. Neither material pretends to be pristine forever. Over twenty winters, table edges darken where forearms rest and concrete softens into quiet warm grey. That visible patina tells newcomers they are free to use the space rather than merely admire it.

## Designing for digital rest

Even readers carrying laptops behave differently inside a calm hall. They sit straighter, close superfluous browser tabs, and stay longer on a single paragraph. Architecture cannot solve distraction on its own, yet a room built with legible axes, real daylight, and acoustic grace makes focus feel ordinary again.

When municipalities budget for civic space, the temptation is always to maximize flexible event capacity. Flexibility often collapses into anonymity. What endures is specificity: a quiet room sized for a book, a lamp, and an unhurried afternoon.`,
  },
  {
    id: 'weight-lead-reading-distance',
    title: 'Weight, Lead, and Reading Distance',
    subtitle:
      'Lessons from movable metal type that still govern how digital prose breathes on glass screens at arm’s length.',
    category: 'Typography',
    tags: ['typography', 'print', 'reading', 'editorial'],
    coverImage: '/src/assets/images/cover_analog_craft_1797774919652.jpg',
    publishedLabel: 'Spring Issue',
    content: `Before type became coordinates in a rendering engine, it possessed heft. A galley tray of fourteen-point serif sorts weighed enough to remind any compositor that white space was never free—you built emptiness physically out of lead slugs called leading.

Working next to cotton rag paper forces a healthy skepticism toward cramped layouts. Every millimeter of line length, ink density, and margin proportion serves a single physiological goal: keeping the reader’s eye moving smoothly from the end of one line to the start of the next without hesitation.

## The discipline of measure

On wide desktop displays, unrestrained text columns quietly break concentration. Once lines stretch past roughly seventy-five characters, the eye struggles to track vertically during the return sweep. Constraining article prose to a calm sixty-five-character column restores the effortless cadence of a paperback essay.

\`\`\`css
.editorial-prose {
  max-width: 65ch;
  line-height: 1.72;
  font-feature-settings: "kern", "liga";
}
\`\`\`

## Contrast without glare

Pure black ink on blinding digital white feels harsher than ink pressed into unbleached paper. Slightly warmed neutrals—alabaster ground, antique charcoal text—soften edge halation and invite twenty-minute sessions rather than quick skims. Good web typography disappears the moment reading begins.`,
  },
  {
    id: 'wayfinding-low-visibility',
    title: 'Wayfinding in Low Visibility',
    subtitle:
      'Notes from a coastal headland on building interfaces and documentation that remain steady when conditions turn uncertain.',
    category: 'Field Notes',
    tags: ['systems', 'wayfinding', 'clarity', 'coastal'],
    coverImage: '/src/assets/images/cover_coastal_fog_1797774920654.jpg',
    publishedLabel: 'Field Dispatch',
    content: `By seven in the morning the fog erased the horizon line completely. From the gravel ridge above the beach, the only reliable marker was the limewashed tower standing two hundred meters ahead—not bright, simply unmistakable in proportion and silhouette.

Good software systems borrow their best habits from maritime markers. On a clear afternoon, clever flourishes seem harmless. When an outage hits or a first-time user loses their place, ornamental complexity turns opaque in seconds.

## Signal over volume

A lighthouse never explains the geology of the reef. It states its rhythm cleanly and leaves the skipper to navigate. In interface design and technical documentation, restraint achieves the same steadiness:

- Plain labels that describe what happens when clicked
- Honest error states explaining both cause and next step
- Predictable navigation anchored in the same position across views

> Clarity is kindness measured at the moment someone is tired, hurried, or reading through fog.

When we trim decorative status badges and redundant controls, the remaining elements carry genuine authority. Readers stop scanning for traps and start trusting the path in front of them.`,
  },
  {
    id: 'field-guide-keeping-notebooks',
    title: 'A Field Guide to Keeping Notebooks',
    subtitle:
      'Why slow capture on blank paper sharpens long-form thinking before a single paragraph reaches a public page.',
    category: 'Essays',
    tags: ['writing', 'notebooks', 'process', 'craft'],
    coverImage: '/src/assets/images/cover_botanical_notes_1797774919964.jpg',
    publishedLabel: 'Writer Notes',
    content: `A blank linen notebook invites small observations before they harden into opinions. Pressed leaves, overheard phrases, crooked sketches of a floor plan—none of them arrive with headings or bullet lists attached. They sit side by side until an unexpected connection surfaces weeks later.

Digital drafting tools excel at revision and sharing. Their weakness appears at the very start, when neat formatting tricks an unfinished thought into sounding settled too soon. Putting a fountain pen to textured paper keeps early ideas tentative, provisional, and open to surprise.

## Separating gathering from publishing

The essays that linger with readers usually pass through three calm stages:

1. Unfiltered field notes collected with zero audience in mind
2. A quiet synthesis identifying the single question worth testing
3. Structured revision focused on rhythm, evidence, and economy

Skipping the first stage leaves writing hollow and predictable. Even twenty minutes a week spent transcribing fragments from paper into a living draft gives an online journal a voice that feels unmistakably human.`,
  },
  {
    id: 'tolerance-unfired-vessel',
    title: 'Tolerance and the Unfired Vessel',
    subtitle:
      'What studio stoneware teaches software engineers about shrinkage, structural patience, and letting work settle before release.',
    category: 'Craft',
    tags: ['ceramics', 'engineering', 'patience', 'craft'],
    coverImage: '/src/assets/images/cover_ceramic_studio_1797774918496.jpg',
    publishedLabel: 'Studio Profile',
    content: `Along the raw oak shelves beneath the skylight sit thirty bowls drying slowly toward leather-hard stillness. A potter learns early that speed is the enemy of survival: rush a rim under a heat gun and the moisture differential tears the clay apart hours later inside the kiln.

Every stoneware body shrinks between ten and fourteen percent from wheel to finished firing. Rather than fighting that contraction, makers account for it from the very first pull—throwing slightly taller, leaving steady thickness at the foot ring, and trusting air flow over impatience.

## Building room to breathe

Software teams forget this physical lesson whenever deadlines compress testing and design polish into a final evening. Features shipped without cooling time carry silent hairline fractures: brittle state assumptions, unclear permissions, or rushed interfaces that break the moment real users lean on them.

Leaving deliberate space between drafting, review, and publication is not delay. It is the firing schedule that lets a piece of work endure.`,
  },
];

export function seedEssaysAsPreviews(): Post[] {
  const iso = '2026-03-14T10:00:00.000Z';
  return SEED_ESSAYS.map((essay, idx) => ({
    id: essay.id,
    title: essay.title,
    subtitle: essay.subtitle,
    slug: essay.id,
    content: essay.content,
    excerpt: essay.subtitle,
    category: essay.category,
    tags: essay.tags,
    coverImage: essay.coverImage,
    readTimeMinutes: Math.max(2, Math.ceil(essay.content.split(/\s+/).length / 210)),
    status: 'published',
    authorId: 'archive',
    authorName: ['Hannah Lind', 'Tomasz Nowak', 'Claire Bennett', 'Devon Ortiz', 'Mei-Ling Zhou'][idx] || 'Folio Editors',
    authorHandle: ['hlind', 'tnowak', 'cbennett', 'dortiz', 'mlzhou'][idx] || 'folio_editors',
    authorPhotoURL: '',
    likesCount: 0,
    commentCount: 0,
    lastCommentId: '',
    createdAt: iso,
    updatedAt: iso,
    isArchivePreview: true,
  }));
}

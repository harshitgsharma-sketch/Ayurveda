// Small hand-written data that the markdown chapters don't hold in a parseable form.
// Everything else (quiz, habits, seasons, evidence) is parsed from the guide's markdown
// at runtime, so the chapters stay the single source of truth.

export const GUIDE_BASE = '../';

export const CHAPTERS = [
  { id: 'README', title: 'Start here', icon: '🌿', blurb: 'The core idea and the 10 habits that matter most.' },
  { id: '01-foundations', title: 'Foundations', icon: '🜁', blurb: 'Doshas, digestion, vitality, and the shape of your mind.' },
  { id: '02-daily-routine', title: 'Daily routine', icon: '🌅', blurb: 'The day’s rhythm, morning rituals, movement and sleep.' },
  { id: '03-food-and-digestion', title: 'Food & digestion', icon: '🍲', blurb: 'How, when and what to eat, plus core recipes.' },
  { id: '04-seasons', title: 'Seasons', icon: '🍂', blurb: 'Adjusting food and habits as the year turns.' },
  { id: '05-mind-and-conduct', title: 'Mind & conduct', icon: '🧘', blurb: 'Breath, meditation, senses, ethics and purpose.' },
  { id: '06-long-term', title: 'Long-term path', icon: '🌳', blurb: 'Life stages, rejuvenation, cleansing and herbs.' },
  { id: '07-safety-and-evidence', title: 'Safety & evidence', icon: '🔬', blurb: 'What science supports, and the real risks.' },
  { id: '08-roadmap', title: 'Roadmap', icon: '🗺️', blurb: 'The 12-week plan, quick fixes and trackers.' },
  { id: '09-clean-living', title: 'Clean living', icon: '🧺', blurb: 'Clothes, bedding, personal care, kitchen and home air: what to replace first.' },
];

export const DOSHAS = {
  v: { key: 'v', name: 'Vata', elements: 'Space + Air', word: 'Movement' },
  p: { key: 'p', name: 'Pitta', elements: 'Fire + Water', word: 'Transformation' },
  k: { key: 'k', name: 'Kapha', elements: 'Water + Earth', word: 'Structure' },
};

// The dosha clock (Chapter 2.1). Hours are 24h starts; each block lasts 4 hours.
export const CLOCK = [
  { start: 2, dosha: 'v', label: '2–6 am', now: 'Light, clear Vata time. Wake before sunrise if you can; meditate, study, create.' },
  { start: 6, dosha: 'k', label: '6–10 am', now: 'Heavy Kapha time. Move your body to shake it off; keep breakfast light.' },
  { start: 10, dosha: 'p', label: '10 am–2 pm', now: 'Pitta time: digestion is strongest. Have your main meal; do demanding work.' },
  { start: 14, dosha: 'v', label: '2–6 pm', now: 'Airy Vata time. Good for creative work and talking; take a short walk.' },
  { start: 18, dosha: 'k', label: '6–10 pm', now: 'Calm Kapha time. Light, early dinner, then wind down. Aim for bed by 10–10:30.' },
  { start: 22, dosha: 'p', label: '10 pm–2 am', now: 'Pitta night: the body repairs and “digests” the day. Be asleep, not on a screen.' },
];

// What to focus on for your current (Vikriti) dominant dosha. Drawn from Chapters 2, 3 and 5.
export const FOCUS = {
  v: {
    headline: 'Ground and warm',
    why: 'Your recent answers lean Vata: movement, dryness and restlessness are running high.',
    do: ['Same wake, meal and bed times every day', 'Warm, cooked, slightly oily food: soups, stews, ghee', 'Warm sesame oil on feet and scalp before bed'],
    ease: ['Raw salads, iced drinks, skipped meals', 'Too much caffeine and late screens'],
    breath: 'Nāḍī Śodhana (alternate nostril), long slow exhales',
    move: 'Walking, gentle or restorative yoga, light strength work',
  },
  p: {
    headline: 'Cool and soften',
    why: 'Your recent answers lean Pitta: heat, intensity and sharpness are running high.',
    do: ['Never skip meals; lunch as the main meal', 'Cooling food: cucumber, coconut, leafy greens, sweet fruit', 'Coconut oil on scalp and feet; time in nature'],
    ease: ['Chilli, alcohol, coffee, fried and sour food', 'Working late and competitive pressure'],
    breath: 'Śītalī (cooling breath) and slow breathing',
    move: 'Swimming, cycling, moderate yoga in the cool of the day',
  },
  k: {
    headline: 'Lighten and energise',
    why: 'Your recent answers lean Kapha: heaviness, slowness and congestion are running high.',
    do: ['Wake by 6 am and exercise in the morning', 'Light, warm, spiced food; lots of vegetables', 'Ginger before meals and a walk after them'],
    ease: ['Snacking, sweets, dairy and heavy late dinners', 'Daytime naps and long sitting'],
    breath: 'Kapālabhāti or Bhastrikā (energising), if safe for you',
    move: 'Brisk running, vigorous yoga, strength training, dance',
  },
};

export const TONGUE = {
  clear: { label: 'Clear', hint: 'Digestion is in good shape. Keep your usual meals.' },
  thin: { label: 'Thin coat', hint: 'A little residue. Keep dinner light and sip warm water today.' },
  thick: { label: 'Thick coat', hint: 'Ama is building up. Eat light and warm today (kitchari or soup), skip snacks and have an early dinner.' },
};

// Season calendars. `col` names a column in the Chapter 4 checklist table.
export const SEASON_MODES = {
  india: {
    label: 'India (6 seasons)',
    seasons: [
      { name: 'Śiśira · late winter', start: [1, 15], dosha: 'k', col: 'Winter' },
      { name: 'Vasanta · spring', start: [3, 15], dosha: 'k', col: 'Spring' },
      { name: 'Grīṣma · summer', start: [5, 15], dosha: 'p', col: 'Summer' },
      { name: 'Varṣā · monsoon', start: [7, 15], dosha: 'v', col: 'Monsoon' },
      { name: 'Śarad · autumn', start: [9, 15], dosha: 'p', col: 'Autumn' },
      { name: 'Hemanta · early winter', start: [11, 15], dosha: 'k', col: 'Winter' },
    ],
  },
  north: {
    label: 'Temperate north (modern scheme)',
    seasons: [
      { name: 'Kapha season · spring', start: [3, 1], dosha: 'k', col: 'Spring' },
      { name: 'Pitta season · summer', start: [7, 1], dosha: 'p', col: 'Summer' },
      { name: 'Vata season · autumn & winter', start: [11, 1], dosha: 'v', col: 'Winter' },
    ],
  },
  south: {
    label: 'Temperate south (modern scheme)',
    seasons: [
      { name: 'Kapha season · spring', start: [9, 1], dosha: 'k', col: 'Spring' },
      { name: 'Pitta season · summer', start: [1, 1], dosha: 'p', col: 'Summer' },
      { name: 'Vata season · autumn & winter', start: [5, 1], dosha: 'v', col: 'Winter' },
    ],
  },
};

// Evidence badges shown on lesson cards whose heading matches. Ratings mirror Chapter 7.
export const CARD_EVIDENCE = [
  { re: /sleep|nidr/i, rating: 'green', note: 'Regular, sufficient sleep has strong evidence.' },
  { re: /movement|vyāyāma|exercise/i, rating: 'green', note: 'Exercise has some of the strongest evidence in medicine.' },
  { re: /abhyanga/i, rating: 'yellow', note: 'Massage helps relaxation; few specific trials.' },
  { re: /prāṇāyāma|breath/i, rating: 'yellow', note: 'Slow breathing modestly lowers blood pressure; mental-health studies are small.' },
  { re: /meditation/i, rating: 'yellow', note: 'Moderate evidence for anxiety, depression and stress.' },
  { re: /yoga/i, rating: 'yellow', note: 'Good for back pain, stress and balance; modest elsewhere.' },
  { re: /rules of eating|āhāra vidhi/i, rating: 'yellow', note: 'Mindful, slower eating supports appetite control.' },
  { re: /fasting|laṅghana/i, rating: 'yellow', note: 'Earlier eating windows look promising; long-term data are limited.' },
  { re: /incompatible|viruddha/i, rating: 'red', note: 'Little direct evidence; mostly harmless to follow.' },
  { re: /prakriti|self-assessment/i, rating: 'grey', note: 'Useful for reflection; typing reliability is only fair.' },
  { re: /rasāyana/i, rating: 'yellow', note: 'Herbs have mixed evidence and real risks. Read the cautions.' },
  { re: /cleansing|shodhana|pañcakarma/i, rating: 'red', note: 'Little high-quality research; deep cleanses need medical supervision.' },
  { re: /dosha clock|daily routine|ideal day/i, rating: 'yellow', note: 'Broadly matches circadian science.' },
];

export const RATING_LABEL = {
  green: 'Good evidence',
  yellow: 'Some evidence',
  red: 'Weak evidence or real risks',
  grey: 'Philosophical / not testable',
};

// Sanskrit terms explained on hover/tap in lessons. First match per card only.
export const GLOSSARY = {
  'Vata': 'The dosha of movement (space + air): breath, nerves, elimination, thought.',
  'Pitta': 'The dosha of transformation (fire + water): digestion, metabolism, heat, intellect.',
  'Kapha': 'The dosha of structure (water + earth): tissues, lubrication, immunity, stability.',
  'Prakriti': 'Your constitution: the dosha mix you were born with.',
  'Vikriti': 'Your current state: the imbalance you actually work on.',
  'Agni': 'Digestive fire: your capacity to digest food, experiences and emotions.',
  'Ama': 'Sticky residue of incomplete digestion. A thick tongue coating is its sign.',
  'Ojas': 'The refined essence of good digestion: immunity, stability, contentment.',
  'Tejas': 'Subtle fire: clarity, insight, discernment.',
  'Prana': 'Life force and breath.',
  'Sattva': 'The mental quality of clarity, harmony and balance.',
  'Rajas': 'The mental quality of activity, passion and turbulence.',
  'Tamas': 'The mental quality of inertia, heaviness and dullness.',
  'Dinacharya': 'Daily routine.',
  'Ritucharya': 'Seasonal routine.',
  'Abhyanga': 'Warm-oil self-massage.',
  'Nasya': 'Oil drops in the nose.',
  'Kitchari': 'Rice and mung dal porridge: the classic easy-to-digest reset meal.',
  'Rasāyana': 'Rejuvenation: practices, foods and herbs for longevity.',
  'Pañcakarma': 'Five-part intensive cleansing therapy, done under medical supervision.',
  'Sadvṛtta': 'Good conduct, treated in Ayurveda as medicine for the mind.',
  'Brahmacharya': 'Wise use of energy, especially sexual and sensory energy.',
  'Dharma': 'Purpose, duty, right action.',
  'Ghee': 'Clarified butter.',
};

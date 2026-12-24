import type { CertificateSectionId, StarPoints, TrackId } from '../types';

export const TRACK_META: Record<
  TrackId,
  { id: TrackId; title: string; subtitle: string; code: string; accent: string }
> = {
  umumiy: {
    id: 'umumiy',
    title: 'Umumiy kimyo',
    subtitle: 'Atom tuzilishi, stexiometriya, eritmalar, pH va kinetika asoslari.',
    code: 'UK',
    accent: 'text-[#2F7D5D] dark:text-[#57B68E]',
  },
  organik: {
    id: 'organik',
    title: 'Organikus',
    subtitle: 'Uglevodorodlar, spirtlar, kislotalar, murakkab efirlar va izomeriya.',
    code: 'OK',
    accent: 'text-[#1E6F8C] dark:text-[#65B4D1]',
  },
  anorganik: {
    id: 'anorganik',
    title: 'Anorganikus',
    subtitle: 'Oksid, asos, kislota, tuzlar, metallar va oksidlanish-qaytarilish.',
    code: 'AK',
    accent: 'text-[#8C6825] dark:text-[#DFB35B]',
  },
  reaksiyalar: {
    id: 'reaksiyalar',
    title: 'Reaksiyalarni o‘rganaman',
    subtitle: 'Tenglamalar, mahsulotlarni topish va 20 talik yozma mashq bloklari.',
    code: 'RK',
    accent: 'text-[#2F7D5D] dark:text-[#57B68E]',
  },
  laboratoriya: {
    id: 'laboratoriya',
    title: 'Mening laboratoriyam',
    subtitle: 'Kolbalar, titrlash, indikator ranglari va sifat reaksiyalari.',
    code: 'LB',
    accent: 'text-[#266D7D] dark:text-[#67BCCF]',
  },
};

export const TRACK_ORDER: TrackId[] = [
  'umumiy',
  'organik',
  'anorganik',
  'reaksiyalar',
  'laboratoriya',
];

export const CERTIFICATE_SECTIONS: Array<{
  id: CertificateSectionId;
  title: string;
  subtitle: string;
  durationMinutes: number;
  durationLabel: string;
}> = [
  {
    id: 'past_exams',
    title: 'Sertifikat imtihonlarida tushgan savollar',
    subtitle: 'Avvalgi haqiqiy imtihon to‘plamlari va to‘liq tahlillar.',
    durationMinutes: 150,
    durationLabel: '2 soat 30 daqiqa',
  },
  {
    id: 'sample_mocks',
    title: 'Namunaviy mock testlar',
    subtitle: 'Rasmiy formatga yaqinlashtirilgan to‘liq namunaviy variantlar.',
    durationMinutes: 130,
    durationLabel: '2 soat 10 daqiqa',
  },
  {
    id: 'medium_mocks',
    title: 'O‘rtacha darajadagi mocklar',
    subtitle: 'Bilimni mustahkamlash va vaqt taqsimotini mashq qilish uchun.',
    durationMinutes: 110,
    durationLabel: '1 soat 50 daqiqa',
  },
  {
    id: 'easy_mocks',
    title: 'Oson (boshlovchilar uchun) mocklar',
    subtitle: 'Tayyorgarlikni ishonchli boshlash uchun qulay variantlar.',
    durationMinutes: 90,
    durationLabel: '1 soat 30 daqiqa',
  },
  {
    id: 'part_1_35',
    title: '1–35 bo‘lim',
    subtitle: 'Test qismidagi asosiy yopiq va tanlovli savollar bloki.',
    durationMinutes: 70,
    durationLabel: '1 soat 10 daqiqa',
  },
  {
    id: 'part_36_45',
    title: '36–45 bo‘lim',
    subtitle: 'Murakkabroq kombinatsion va moslashtirish savollari.',
    durationMinutes: 50,
    durationLabel: '50 daqiqa',
  },
  {
    id: 'written',
    title: 'Yozma bo‘lim',
    subtitle: 'Batafsil yechim va asoslash talab etiladigan yozma masalalar.',
    durationMinutes: 50,
    durationLabel: '50 daqiqa',
  },
];

export const STAR_META: Record<
  StarPoints,
  { label: string; colorClass: string; fillClass: string; description: string }
> = {
  1: {
    label: 'Qizil yulduz',
    colorClass: 'text-[#C84343] dark:text-[#EE7878]',
    fillClass: 'fill-[#C84343] dark:fill-[#EE7878]',
    description: '1 ball — oddiy ishlar va pastroq natijalar uchun',
  },
  3: {
    label: 'Sariq yulduz',
    colorClass: 'text-[#C58A17] dark:text-[#F2BE4A]',
    fillClass: 'fill-[#C58A17] dark:fill-[#F2BE4A]',
    description: '3 ball — o‘rtachadan yuqori unumdorlik uchun',
  },
  5: {
    label: 'Yashil yulduz',
    colorClass: 'text-[#287D57] dark:text-[#54C28E]',
    fillClass: 'fill-[#287D57] dark:fill-[#54C28E]',
    description: '5 ball — 80% dan yuqori va muntazam mukammal natija',
  },
};

export function calculateStarFromAccuracy(accuracyPercent: number): StarPoints {
  if (accuracyPercent >= 80) return 5;
  if (accuracyPercent >= 55) return 3;
  return 1;
}

/**
 * Normalize plain keyboard chemical reaction products for fair grading:
 * - lowercases & removes spaces
 * - converts common Unicode subscripts/arrows
 * - splits by '+' and sorts species alphabetically so "H2O + NaCl" == "NaCl + H2O"
 */
export function normalizeReactionSide(input: string): string[] {
  const cleaned = input
    .replace(/₀/g, '0')
    .replace(/₁/g, '1')
    .replace(/₂/g, '2')
    .replace(/₃/g, '3')
    .replace(/₄/g, '4')
    .replace(/₅/g, '5')
    .replace(/₆/g, '6')
    .replace(/₇/g, '7')
    .replace(/₈/g, '8')
    .replace(/₉/g, '9')
    .replace(/[↑↓]/g, '')
    .replace(/^\s*[-=]*>\s*/, '')
    .replace(/\s+/g, '')
    .toLowerCase();

  return cleaned
    .split('+')
    .map((part) => part.replace(/^\d+(?=[a-z(])/, '')) // strip leading stoichiometric coefficients if omitted
    .filter(Boolean)
    .sort();
}

export function isReactionAnswerCorrect(
  userInput: string,
  expected: string,
  acceptedAlternatives?: string[]
): boolean {
  const trimmed = userInput.trim();
  if (!trimmed) return false;

  const userStrict = normalizeReactionSide(trimmed);
  const candidates = [expected, ...(acceptedAlternatives || [])];

  for (const candidate of candidates) {
    const expNorm = normalizeReactionSide(candidate);
    if (
      userStrict.length === expNorm.length &&
      userStrict.every((token, idx) => token === expNorm[idx])
    ) {
      return true;
    }
  }
  return false;
}

export function formatSeconds(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(clamped / 3600);
  const m = Math.floor((clamped % 3600) / 60);
  const s = clamped % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (h > 0) {
    return `${pad(h)}:${pad(m)}:${pad(s)}`;
  }
  return `${pad(m)}:${pad(s)}`;
}

export function formatUzDate(iso: string): string {
  try {
    const d = new Date(iso);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
  } catch {
    return iso;
  }
}

export function getTodayKey(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function getLastNDays(days: number): Array<{ key: string; dayNum: string; shortLabel: string }> {
  const out: Array<{ key: string; dayNum: string; shortLabel: string }> = [];
  const today = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    out.push({
      key: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
      dayNum: pad(d.getDate()),
      shortLabel: `${pad(d.getDate())}.${pad(d.getMonth() + 1)}`,
    });
  }
  return out;
}

export function formatUZS(amount: number): string {
  return `${amount.toLocaleString('uz-UZ').replace(/,/g, ' ')} so‘m`;
}

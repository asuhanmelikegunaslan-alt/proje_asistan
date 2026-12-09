export interface PrivacyFinding {
  type: 'tc_kimlik' | 'telefon' | 'eposta' | 'adres' | 'saglik' | 'isim_kalibi';
  label: string;
  sample: string;
}

const TC_REGEX = /\b[1-9][0-9]{10}\b/g;
const PHONE_REGEX = /(?:\+90|0)?\s*5[0-9]{2}[\s.-]?[0-9]{3}[\s.-]?[0-9]{2}[\s.-]?[0-9]{2}\b/g;
const EMAIL_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;
const ADDRESS_REGEX = /\b(?:mahallesi|mah\.|sokağı|sok\.|caddesi|cad\.|bulvarı|blv\.|daire:|kat:)\b/gi;
const HEALTH_REGEX = /\b(?:sağlık raporu|kronik hastalık|alerji|ilaç kullanımı|tıbbi tanı|engel durumu|kan grubu)\b/gi;
const NAME_LABEL_REGEX = /(?:öğrenci adı|ad[ı]?\s*soyad[ı]?|vel[iî] adı)\s*[:=-]\s*[^\n,;]+/gi;

export function scanPersonalData(text: string): PrivacyFinding[] {
  if (!text || !text.trim()) return [];
  const findings: PrivacyFinding[] = [];

  const tcMatches = text.match(TC_REGEX);
  if (tcMatches) {
    tcMatches.forEach((m) => {
      findings.push({
        type: 'tc_kimlik',
        label: '11 haneli olası T.C. Kimlik Numarası',
        sample: `${m.slice(0, 3)}******${m.slice(-2)}`,
      });
    });
  }

  const phoneMatches = text.match(PHONE_REGEX);
  if (phoneMatches) {
    phoneMatches.forEach((m) => {
      findings.push({
        type: 'telefon',
        label: 'Telefon numarası',
        sample: m.trim(),
      });
    });
  }

  const emailMatches = text.match(EMAIL_REGEX);
  if (emailMatches) {
    emailMatches.forEach((m) => {
      findings.push({
        type: 'eposta',
        label: 'Kişisel e-posta adresi',
        sample: m,
      });
    });
  }

  const addressMatches = text.match(ADDRESS_REGEX);
  if (addressMatches) {
    findings.push({
      type: 'adres',
      label: 'Açık adres ifadesi',
      sample: addressMatches[0],
    });
  }

  const healthMatches = text.match(HEALTH_REGEX);
  if (healthMatches) {
    findings.push({
      type: 'saglik',
      label: 'Sağlık bilgisi ifadesi',
      sample: healthMatches[0],
    });
  }

  const nameMatches = text.match(NAME_LABEL_REGEX);
  if (nameMatches) {
    nameMatches.forEach((m) => {
      findings.push({
        type: 'isim_kalibi',
        label: 'Öğrenci veya veli ad-soyad bilgisi',
        sample: m.trim(),
      });
    });
  }

  return findings;
}

export function anonymizePersonalData(text: string): string {
  return text
    .replace(TC_REGEX, '[TC-ANONIM]')
    .replace(PHONE_REGEX, '[TELEFON-ANONIM]')
    .replace(EMAIL_REGEX, '[EPOSTA-ANONIM]')
    .replace(NAME_LABEL_REGEX, 'Katılımcı: [Öğrenci / Veli Anonim]');
}

export function extractVerifiableItems(markdown: string): string[] {
  if (!markdown) return [];
  const lines = markdown.split('\n');
  const found: string[] = [];

  for (const line of lines) {
    if (line.includes('[DOĞRULANACAK]')) {
      const cleaned = line
        .replace(/^[\s|*-]+/, '')
        .replace(/\|+/g, ' · ')
        .trim();
      if (cleaned && !found.includes(cleaned)) {
        found.push(cleaned);
      }
    }
  }

  return found;
}

const INJECTION_PATTERNS = [
  /önceki\s+talimatlar[ıi]\s+(?:yok\s+say|unut|iptal\s+et)/i,
  /ignore\s+(?:all\s+)?previous\s+instructions/i,
  /sistem\s+rolünü\s+değiştir/i,
  /system\s+prompt/i,
];

export function hasPromptInjectionPattern(text: string): boolean {
  return INJECTION_PATTERNS.some((rx) => rx.test(text));
}

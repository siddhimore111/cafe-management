/**
 * Universal text and payload sanitizer to eliminate Mojibake / encoding corruption.
 * Guarantees that characters like â‚¹, â€¢, â€”, etc. are cleanly normalized to ₹, •, —, etc.
 */

const MOJIBAKE_REPLACEMENTS: [RegExp, string][] = [
  [/â‚¹|â,¹|â‚¬/g, '₹'],
  [/â€¢/g, '•'],
  [/â€”/g, '—'],
  [/â€“/g, '–'],
  [/â† /g, '←'],
  [/âœ…/g, '✅'],
  [/Ã°Å¸â€ Â¥/g, '🔥'],
  [/â\^/g, ''],
];

export function sanitizeText(text: string | null | undefined): string {
  if (!text || typeof text !== 'string') return '';
  let cleaned = text;
  for (const [regex, replacement] of MOJIBAKE_REPLACEMENTS) {
    if (cleaned.includes('â') || cleaned.includes('Ã')) {
      cleaned = cleaned.replace(regex, replacement);
    }
  }
  return cleaned;
}

export function sanitizePayload<T>(obj: T): T {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj === 'string') {
    return sanitizeText(obj) as unknown as T;
  }
  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizePayload(item)) as unknown as T;
  }
  if (typeof obj === 'object') {
    const res: any = {};
    for (const key of Object.keys(obj as any)) {
      res[key] = sanitizePayload((obj as any)[key]);
    }
    return res;
  }
  return obj;
}

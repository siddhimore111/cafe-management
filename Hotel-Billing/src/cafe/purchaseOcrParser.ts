import Tesseract from 'tesseract.js';

export interface ParsedPurchaseItem {
  id: number;
  name: string;
  unit: string;
  qty: number;
  rate: number;
  tax: number;
  discount: number;
  amount: number;
}

export interface ScanPurchaseResult {
  items: ParsedPurchaseItem[];
  detectedVendor?: string;
  detectedBillNo?: string;
  rawText: string;
  source: 'gemini' | 'tesseract' | 'manual';
}

// Normalized supported units in cafe purchase order
export const UNIT_MAP: Record<string, string> = {
  kg: 'kg',
  kgs: 'kg',
  kilo: 'kg',
  kilos: 'kg',
  kilogram: 'kg',
  kilograms: 'kg',
  ltr: 'ltr',
  l: 'ltr',
  lt: 'ltr',
  lts: 'ltr',
  liter: 'ltr',
  liters: 'ltr',
  litre: 'ltr',
  litres: 'ltr',
  pcs: 'pcs',
  pc: 'pcs',
  piece: 'pcs',
  pieces: 'pcs',
  nos: 'pcs',
  no: 'pcs',
  g: 'g',
  gm: 'g',
  gms: 'g',
  gram: 'g',
  grams: 'g',
  pkt: 'pkt',
  pkts: 'pkt',
  pack: 'pkt',
  packs: 'pkt',
  packet: 'pkt',
  packets: 'pkt',
  box: 'box',
  boxes: 'box',
  bx: 'box',
  bottle: 'bottle',
  bottles: 'bottle',
  btl: 'bottle',
  btls: 'bottle',
  bag: 'bag',
  bags: 'bag',
  can: 'bottle',
  tin: 'box',
  jar: 'bottle',
};

// Common bill header/footer noise patterns to skip
const IGNORE_PATTERNS = [
  /^(tax\s+)?invoice/i,
  /^(purchase\s+)?(order|receipt|bill|memo|cash\s+memo|challan)/i,
  /^(date|time|dated|dt|gst|gstin|pan|fssai|phone|mob|mobile|tel|address|email|website|web)/i,
  /^(sr(\.|\s)?no|s\.?n\.?|item(\s+name)?|description|particulars|qty|quantity|rate|unit|price|amount|disc|discount|tax|gst%)/i,
  /^(subtotal|total|grand\s+total|round\s+off|cgst|sgst|igst|net\s+amount|net\s+payable|balance|paid)/i,
  /^(thank\s+you|visit\s+again|signature|authorized|for\s+|terms|conditions|e\s*&\s*oe)/i,
  /^[=\-_~*#]{3,}$/,
];

function sanitizeNumber(val: string): number {
  if (!val) return 0;
  const cleaned = val
    .replace(/[₹Rs\.,\s]+$/, '')
    .replace(/^[₹Rs\.,\s]+/, '')
    .replace(/[oO]/g, '0')
    .replace(/,/g, '');
  const parsed = parseFloat(cleaned);
  return isNaN(parsed) ? 0 : Math.abs(parsed);
}

function cleanItemName(name: string): string {
  return name
    .replace(/^[0-9]+[\.\)\-:]+\s*/, '')
    .replace(/[|:;~_=*+\-]+$/, '')
    .replace(/^[|:;~_=*+\-]+/, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * Parses raw OCR or pasted text lines into structured PurchaseOrderItem objects
 */
export function parseOcrTextToItems(text: string): ScanPurchaseResult {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const items: ParsedPurchaseItem[] = [];
  let detectedVendor: string | undefined;
  let detectedBillNo: string | undefined;

  const unitKeys = Object.keys(UNIT_MAP).sort((a, b) => b.length - a.length);
  const unitRegexStr = unitKeys.join('|');

  // Look for vendor and bill no in the top 10 lines
  for (let i = 0; i < Math.min(10, lines.length); i++) {
    const line = lines[i];

    if (!detectedBillNo) {
      const billMatch = line.match(/(?:inv(?:oice)?|bill|po)[\s\.\-#:No]*([A-Za-z0-9\-_/]+)/i);
      if (billMatch && billMatch[1] && billMatch[1].length >= 3) {
        detectedBillNo = billMatch[1];
      }
    }

    if (!detectedVendor) {
      const vendorMatch = line.match(/(?:m\/s|supplier|vendor|from|firm)[\s\.:]+([A-Za-z0-9\s&]+)/i);
      if (vendorMatch && vendorMatch[1] && vendorMatch[1].trim().length > 3) {
        detectedVendor = vendorMatch[1].trim();
      } else if (
        i < 3 &&
        /(?:foods|dairy|bakery|traders|enterprises|suppliers|store|distributors|market|mart|cafe)/i.test(line) &&
        !IGNORE_PATTERNS.some((p) => p.test(line))
      ) {
        detectedVendor = line.replace(/[^\w\s&]/g, '').trim();
      }
    }
  }

  for (const rawLine of lines) {
    let line = rawLine.replace(/^[0-9]+[\.\)\-:]+\s*/, '').trim();
    if (!line || line.length < 2) continue;

    // Check if line should be skipped
    if (IGNORE_PATTERNS.some((pattern) => pattern.test(line))) {
      continue;
    }

    // Pattern 1: [Item Name] [- or :] [Qty] [Unit] [Rate] [optional Amount / ₹]
    // Examples:
    // "Sugar - 1 kg 100 ₹"
    // "Oats - 1 kg 200 ₹"
    // "Rice cake - 200 g 80 ₹"
    // "Amul Taaza Milk 10 Ltr 60 600"
    const p1 = new RegExp(
      `^(.+?)[\\s\\-:]+([0-9]+(?:\\.[0-9]+)?)\\s*(${unitRegexStr})?(?:\\s*[@xX=]?\\s*([0-9]+(?:\\.[0-9]+)?))?(?:\\s*₹?\\s*([0-9]+(?:\\.[0-9]+)?)?\\s*₹?)?$`,
      'i'
    );
    const m1 = line.match(p1);

    if (m1) {
      const rawName = cleanItemName(m1[1]);
      const qty = sanitizeNumber(m1[2]) || 1;
      const rawUnit = (m1[3] || '').toLowerCase();
      const unit = UNIT_MAP[rawUnit] || (qty >= 50 ? 'g' : 'kg');
      const num1 = m1[4] ? sanitizeNumber(m1[4]) : 0;
      const num2 = m1[5] ? sanitizeNumber(m1[5]) : 0;

      let rate = num1;
      let amount = num2 || (rate > 0 ? Math.round(qty * rate * 100) / 100 : 0);

      if (num1 > 0 && num2 === 0 && rate > 0) {
        amount = rate;
      }

      if (rawName.length >= 2 && !IGNORE_PATTERNS.some((p) => p.test(rawName))) {
        items.push({
          id: Date.now() + items.length + Math.floor(Math.random() * 1000),
          name: rawName,
          unit,
          qty,
          rate,
          tax: 0,
          discount: 0,
          amount,
        });
        continue;
      }
    }

    // Pattern 2: [Qty] [Unit] [Item Name] [Rate]
    const p2 = new RegExp(
      `^([0-9]+(?:\\.[0-9]+)?)\\s*(${unitRegexStr})\\s+(.+?)(?:\\s*[@xX=]?\\s*([0-9]+(?:\\.[0-9]+)?))?(?:\\s*₹?\\s*([0-9]+(?:\\.[0-9]+)?)?\\s*₹?)?$`,
      'i'
    );
    const m2 = line.match(p2);

    if (m2) {
      const qty = sanitizeNumber(m2[1]) || 1;
      const unit = UNIT_MAP[m2[2].toLowerCase()] || 'kg';
      const rawName = cleanItemName(m2[3]);
      const num1 = m2[4] ? sanitizeNumber(m2[4]) : 0;
      const num2 = m2[5] ? sanitizeNumber(m2[5]) : 0;
      const rate = num1 || num2;
      const amount = rate > 0 ? rate : 0;

      if (rawName.length >= 2 && !IGNORE_PATTERNS.some((p) => p.test(rawName))) {
        items.push({
          id: Date.now() + items.length + Math.floor(Math.random() * 1000),
          name: rawName,
          unit,
          qty,
          rate,
          tax: 0,
          discount: 0,
          amount,
        });
        continue;
      }
    }

    // Pattern 3: Simple Item Name with Quantity and Unit inside it, e.g. "Milk 10 ltr" or "Butter - 2 pkt"
    const p3 = new RegExp(`^(.+?)[\\s\\-:]+([0-9]+(?:\\.[0-9]+)?)\\s*(${unitRegexStr})$`, 'i');
    const m3 = line.match(p3);
    if (m3) {
      const rawName = cleanItemName(m3[1]);
      const qty = sanitizeNumber(m3[2]) || 1;
      const unit = UNIT_MAP[m3[3].toLowerCase()] || 'kg';

      if (rawName.length >= 2 && !IGNORE_PATTERNS.some((p) => p.test(rawName))) {
        items.push({
          id: Date.now() + items.length + Math.floor(Math.random() * 1000),
          name: rawName,
          unit,
          qty,
          rate: 0,
          tax: 0,
          discount: 0,
          amount: 0,
        });
        continue;
      }
    }

    // Pattern 4: Fallback - Line ending with a single number
    const p4 = line.match(/^(.+?)\s+([0-9]+(?:\.[0-9]+)?)\s*₹?$/);
    if (p4) {
      const rawName = cleanItemName(p4[1]);
      const num = sanitizeNumber(p4[2]);
      if (rawName.length >= 2 && !IGNORE_PATTERNS.some((p) => p.test(rawName))) {
        const isQty = num <= 20 && Number.isInteger(num);
        const qty = isQty ? num : 1;
        const rate = isQty ? 0 : num;
        items.push({
          id: Date.now() + items.length + Math.floor(Math.random() * 1000),
          name: rawName,
          unit: 'kg',
          qty,
          rate,
          tax: 0,
          discount: 0,
          amount: rate * qty,
        });
        continue;
      }
    }

    // Pattern 5: Plain text line without numbers
    if (/^[A-Za-z\s&'\-]+$/.test(line) && line.length >= 3 && line.length <= 40) {
      const rawName = cleanItemName(line);
      if (rawName.length >= 3 && !IGNORE_PATTERNS.some((p) => p.test(rawName))) {
        items.push({
          id: Date.now() + items.length + Math.floor(Math.random() * 1000),
          name: rawName,
          unit: 'kg',
          qty: 1,
          rate: 0,
          tax: 0,
          discount: 0,
          amount: 0,
        });
      }
    }
  }

  return {
    items,
    detectedVendor,
    detectedBillNo,
    rawText: text,
    source: 'manual',
  };
}

/**
 * Rotates an image by specified angle (90, 180, 270) using HTML5 Canvas
 */
export async function rotateImage(imageSource: string, degrees: number): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(imageSource);
          return;
        }

        const angle = (degrees * Math.PI) / 180;
        const isSideways = degrees === 90 || degrees === 270 || degrees === -90;

        canvas.width = isSideways ? img.height : img.width;
        canvas.height = isSideways ? img.width : img.height;

        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate(angle);
        ctx.drawImage(img, -img.width / 2, -img.height / 2);

        resolve(canvas.toDataURL('image/jpeg', 0.9));
      } catch {
        resolve(imageSource);
      }
    };
    img.onerror = () => resolve(imageSource);
    img.src = imageSource;
  });
}

/**
 * Preprocesses image on a canvas (scaling and contrast adjustment)
 */
export async function preprocessImage(imageSource: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(imageSource);
          return;
        }

        const maxDim = 1800;
        let width = img.width;
        let height = img.height;

        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        canvas.width = width;
        canvas.height = height;
        ctx.drawImage(img, 0, 0, width, height);

        const imgData = ctx.getImageData(0, 0, width, height);
        const d = imgData.data;
        const contrast = 1.25;
        const factor = (259 * (contrast * 255 + 255)) / (255 * (259 - contrast * 255));

        for (let i = 0; i < d.length; i += 4) {
          const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          const enhanced = factor * (gray - 128) + 128;
          const clamped = Math.min(255, Math.max(0, enhanced));
          d[i] = clamped;
          d[i + 1] = clamped;
          d[i + 2] = clamped;
        }

        ctx.putImageData(imgData, 0, 0);
        resolve(canvas.toDataURL('image/jpeg', 0.9));
      } catch {
        resolve(imageSource);
      }
    };
    img.onerror = () => resolve(imageSource);
    img.src = imageSource;
  });
}

/**
 * Extracts items using Google Gemini Vision AI (handles handwriting, rotations, cursive, and ruled paper)
 */
export async function scanWithGeminiVision(
  imageDataUrl: string,
  apiKey: string,
  onProgress?: (pct: number, status: string) => void
): Promise<ScanPurchaseResult> {
  onProgress?.(30, 'Connecting to Gemini Vision AI for handwriting extraction...');

  // Extract base64 and mime type
  const match = imageDataUrl.match(/^data:([^;]+);base64,(.+)$/);
  const mimeType = match ? match[1] : 'image/jpeg';
  const base64Data = match ? match[2] : imageDataUrl;

  const prompt = `You are a specialized invoice and grocery item list scanner for a cafe/hotel.
Examine this image (which may be a printed receipt, invoice, or handwritten grocery list, in English, Marathi, or Hindi, and might be rotated).
Extract all purchased item lines. For each item:
- "name": Clean item title (e.g. "Sugar", "Oats", "Peanut butter", "Rice cake", "Kaju", "Badam")
- "qty": number (e.g. 1, 200, 250, 500)
- "unit": string ("kg", "g", "ltr", "pcs", "pkt", "box", "bottle", "bag")
- "rate": number (price/rate in ₹ if shown, otherwise calculate from amount or put 0)
- "discount": 0
- "tax": 0
- "amount": total amount for this row (e.g. 100, 200, 500, 80, 180)

Return ONLY a valid JSON array of objects. Do not write markdown blocks or text.`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey.trim()}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inline_data: {
                mime_type: mimeType,
                data: base64Data,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${errText}`);
  }

  onProgress?.(85, 'Parsing AI response into purchase items...');
  const json = await response.json();
  const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text || '';

  // Extract JSON array from text
  const cleanJsonMatch = rawText.match(/\[\s*\{[\s\S]*\}\s*\]/);
  if (!cleanJsonMatch) {
    throw new Error('AI could not identify structured item rows.');
  }

  const rawItems = JSON.parse(cleanJsonMatch[0]);
  const parsedItems: ParsedPurchaseItem[] = rawItems.map((r: any, idx: number) => ({
    id: Date.now() + idx + Math.floor(Math.random() * 1000),
    name: String(r.name || `Item ${idx + 1}`).trim(),
    unit: UNIT_MAP[String(r.unit || '').toLowerCase()] || (r.qty >= 50 ? 'g' : 'kg'),
    qty: Number(r.qty) || 1,
    rate: Number(r.rate) || 0,
    tax: 0,
    discount: 0,
    amount: Number(r.amount) || Number(r.rate) || 0,
  }));

  onProgress?.(100, `Done! Extracted ${parsedItems.length} items with Gemini Vision`);

  return {
    items: parsedItems,
    rawText,
    source: 'gemini',
  };
}

/**
 * Main OCR entry point:
 * Checks for Gemini API Key (in localStorage / env); if available, uses Gemini Vision for perfect handwriting recognition.
 * Otherwise uses client-side Tesseract.js with auto-contrast.
 */
export async function scanPurchasePhoto(
  imageSource: string,
  onProgress?: (progressPct: number, statusText: string) => void
): Promise<ScanPurchaseResult> {
  const geminiKey =
    localStorage.getItem('cafe_gemini_api_key') ||
    (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_GEMINI_API_KEY) ||
    '';

  if (geminiKey && geminiKey.trim().length > 10) {
    try {
      return await scanWithGeminiVision(imageSource, geminiKey, onProgress);
    } catch (err) {
      console.warn('Gemini vision failed, falling back to local OCR:', err);
    }
  }

  // Fallback to local Tesseract OCR
  onProgress?.(15, 'Optimizing photo for text recognition...');
  const preparedImage = await preprocessImage(imageSource);

  onProgress?.(30, 'Scanning text lines with OCR engine...');

  const result = await Tesseract.recognize(preparedImage, 'eng', {
    logger: (m) => {
      if (m.status === 'recognizing text') {
        const pct = 30 + Math.round((m.progress || 0) * 60);
        onProgress?.(pct, `Scanning photo (${Math.round((m.progress || 0) * 100)}%)...`);
      }
    },
  });

  onProgress?.(95, 'Extracting purchase items...');
  const rawText = result.data?.text || '';
  const parsed = parseOcrTextToItems(rawText);
  parsed.source = 'tesseract';

  onProgress?.(100, `Finished scanning!`);
  return parsed;
}

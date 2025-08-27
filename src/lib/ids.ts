// src/lib/ids.ts
export function ymToId(ym: string): string {
  // acepta "2025-08" o Date -> "YYYY-MM"
  if (!ym) throw new Error("YM_REQUIRED: El mes (ym) es requerido.");
  
  const clean = ym.toString().trim().replace(/\//g, "-");
  const m = clean.match(/^(\d{4})[-_]?(\d{1,2})$/);
  
  if (!m) throw new Error(`YM_FORMAT: El formato de mes "${ym}" es inválido. Use AAAA-MM.`);
  
  const year = m[1];
  const month = m[2].padStart(2, '0');
  
  return `${year}-${month}`;
}

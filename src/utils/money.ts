// src/utils/money.ts
export function parseMoneyLoose(raw: string): number {
  // Acepta "1500000", "1.500.000", "1,500,000", "1 500 000"
  const digits = (raw || "").toString().replace(/[^0-9]/g, "");
  return digits ? Number(digits) : 0;
}
export function formatMoneyEs(v: number | undefined): string {
  if(v === undefined || v === null || isNaN(v)) return '';
  return new Intl.NumberFormat("es-AR").format(v || 0);
}

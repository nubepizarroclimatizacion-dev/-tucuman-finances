
export function ymToId(input: string | Date): string {
  // Normaliza a YYYY-MM y quita cualquier caracter no permitido
  const s = typeof input === 'string' ? input : new Date(input.getTime());
  const yyyyMm = typeof s === 'string'
    ? s.replace(/\//g, '-').slice(0, 7) // soporta "2025/08" o "2025-08"
    : `${s.getFullYear()}-${String(s.getMonth() + 1).padStart(2, '0')}`;
  // DocID seguro: sin barras ni espacios
  const sanitized = yyyyMm.replace(/\//g, '-').trim();

  if (process.env.NODE_ENV !== 'production' && sanitized.includes('/')) {
    throw new Error(`ymId inválido: "${sanitized}" contiene '/'. Use ymToId()`);
  }
  
  return sanitized;
}

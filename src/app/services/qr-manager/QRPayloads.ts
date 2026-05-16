export type AppQRPayload =
  | { type: 'restaurant_entry' }
  | { type: 'table'; tableId: number };

/**
 * Parsea el texto crudo de un QR generado por la app a un payload tipado.
 * Devuelve null si el texto no es JSON valido, no tiene un type conocido
 * o le faltan campos esperados. No lanza excepciones.
 */
export function parseAppQRPayload(rawText: string | null | undefined): AppQRPayload | null {
  if (!rawText) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== 'object') return null;

  const type = (parsed as { type?: unknown }).type;

  if (type === 'restaurant_entry') {
    return { type: 'restaurant_entry' };
  }

  if (type === 'table') {
    const tableId = (parsed as { tableId?: unknown }).tableId;
    if (typeof tableId === 'number' && Number.isFinite(tableId) && tableId > 0) {
      return { type: 'table', tableId };
    }
  }

  return null;
}

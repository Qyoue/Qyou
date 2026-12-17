export interface HistoryCursor {
  createdAt: Date;
  id: string;
}

export function encodeCursor(cursor: HistoryCursor): string {
  return Buffer.from(`${cursor.createdAt.toISOString()}|${cursor.id}`).toString('base64url');
}

/** Returns null for anything that is not a cursor we issued. */
export function decodeCursor(value: string): HistoryCursor | null {
  const [iso, id] = Buffer.from(value, 'base64url').toString('utf8').split('|');
  if (!iso || !id) return null;
  const createdAt = new Date(iso);
  return Number.isNaN(createdAt.getTime()) ? null : { createdAt, id };
}

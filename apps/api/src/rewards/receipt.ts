import { createHash } from 'node:crypto';

export interface ReceiptV1 {
  v: 1;
  bookingRef: string;
  completedAt: string;
  categoryId: string;
  salt: string;
}

export function canonicalReceipt(receipt: ReceiptV1): string {
  // Pick fields explicitly so extra properties can never reach the hash.
  const { bookingRef, categoryId, completedAt, salt, v } = receipt;
  return JSON.stringify({ bookingRef, categoryId, completedAt, salt, v });
}

export function receiptHash(receipt: ReceiptV1): string {
  return createHash('sha256').update(canonicalReceipt(receipt), 'utf8').digest('hex');
}

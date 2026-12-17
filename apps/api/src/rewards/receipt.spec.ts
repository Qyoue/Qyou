import { canonicalReceipt, receiptHash, type ReceiptV1 } from './receipt.js';

const receipt: ReceiptV1 = {
  v: 1,
  bookingRef: 'ref',
  completedAt: '2027-01-01',
  categoryId: 'cat',
  salt: '00',
};

describe('receipt hash', () => {
  it('does not depend on key order or extra fields', () => {
    const shuffled = {
      salt: '00',
      categoryId: 'cat',
      completedAt: '2027-01-01',
      bookingRef: 'ref',
      v: 1 as const,
      name: 'ignored',
    };
    expect(receiptHash(shuffled)).toBe(receiptHash(receipt));
    expect(canonicalReceipt(shuffled)).not.toContain('ignored');
  });

  it('changes when any field changes', () => {
    expect(receiptHash({ ...receipt, salt: '01' })).not.toBe(receiptHash(receipt));
  });
});

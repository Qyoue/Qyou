import { farmingReason, type Booking } from './farming.js';

const booking = (customerId: string, assistantId: string): Booking => ({
  customerId,
  assistantId,
  customerWallet: null,
  assistantWallet: null,
  completedAt: new Date('2027-01-10T00:00:00Z'),
});

describe('farmingReason', () => {
  it('catches self-dealing and two-account rings', () => {
    expect(farmingReason(booking('a', 'a'), [])).toBe('self_dealing');
    expect(farmingReason(booking('a', 'b'), [booking('b', 'a')])).toBe('reciprocal');
  });

  it('allows an ordinary booking', () => {
    expect(farmingReason(booking('a', 'b'), [booking('a', 'b')])).toBeNull();
  });
});

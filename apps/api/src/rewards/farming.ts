export interface Booking {
  customerId: string;
  assistantId: string;
  customerWallet: string | null;
  assistantWallet: string | null;
  completedAt: Date;
}

const WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

export type FarmingReason = 'self_dealing' | 'shared_wallet' | 'reciprocal';

export function farmingReason(booking: Booking, history: Booking[]): FarmingReason | null {
  if (booking.customerId === booking.assistantId) return 'self_dealing';
  if (booking.customerWallet && booking.customerWallet === booking.assistantWallet) {
    return 'shared_wallet';
  }
  const reciprocal = history.some(
    (past) =>
      past.customerId === booking.assistantId &&
      past.assistantId === booking.customerId &&
      booking.completedAt.getTime() - past.completedAt.getTime() < WINDOW_MS,
  );
  return reciprocal ? 'reciprocal' : null;
}

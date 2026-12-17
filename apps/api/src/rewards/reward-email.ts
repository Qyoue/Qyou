export function rewardEmail(input: {
  kind: 'earned' | 'settled';
  points: bigint;
  publicKey?: string;
}): { subject: string; text: string } {
  const subject = input.kind === 'earned' ? 'You earned a reward' : 'Your reward was sent';
  const lines = [`${subject}: ${input.points} points.`];
  if (input.publicKey) {
    // Never put a full address in an email.
    lines.push(`Wallet ending ${input.publicKey.slice(-4)}.`);
  }
  lines.push('You can turn these emails off in your account settings.');
  return { subject, text: lines.join('\n') };
}

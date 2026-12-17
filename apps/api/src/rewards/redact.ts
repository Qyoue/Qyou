const SECRET_SEED = /S[A-Z2-7]{55}/g;
// Signatures and transaction envelopes are long unbroken base64 runs.
const LONG_BASE64 = /[A-Za-z0-9+/]{80,}={0,2}/g;

export function redactStellarSecrets(line: string): string {
  return line.replace(SECRET_SEED, '[redacted-seed]').replace(LONG_BASE64, '[redacted-xdr]');
}

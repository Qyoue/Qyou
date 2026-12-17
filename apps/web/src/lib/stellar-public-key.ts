const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
// Version byte of an ed25519 public key ("G...").
const PUBLIC_KEY_VERSION = 6 << 3;

export type PublicKeyError = 'secret_key' | 'format' | 'checksum';

function decodeBase32(value: string): Uint8Array {
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const char of value) {
    buffer = ((buffer << 5) | ALPHABET.indexOf(char)) & 0xfff;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 0xff);
    }
  }
  return Uint8Array.from(bytes);
}

// CRC16-XModem, as used by Stellar's strkey encoding.
function crc16(data: Uint8Array): number {
  let crc = 0;
  for (const byte of data) {
    crc ^= byte << 8;
    for (let i = 0; i < 8; i += 1) {
      crc = (crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1) & 0xffff;
    }
  }
  return crc;
}

/** Returns null when `value` is a valid Stellar public key. */
export function publicKeyError(value: string): PublicKeyError | null {
  const key = value.trim();
  if (/^S[A-Z2-7]{55}$/.test(key)) return 'secret_key';
  if (!/^G[A-Z2-7]{55}$/.test(key)) return 'format';
  const bytes = decodeBase32(key);
  const expected = (bytes[33] ?? 0) | ((bytes[34] ?? 0) << 8);
  if (bytes[0] !== PUBLIC_KEY_VERSION || crc16(bytes.subarray(0, 33)) !== expected) {
    return 'checksum';
  }
  return null;
}

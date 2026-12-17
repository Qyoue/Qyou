import { publicKeyError } from './stellar-public-key';

const VALID = 'GBTDIHYJA4OPTDBDRKH5A5PHBSH7QVAEY46V27DCB24SXNRXIQNHSNUM';

describe('publicKeyError', () => {
  it('accepts a valid key, ignoring surrounding spaces', () => {
    expect(publicKeyError(` ${VALID} `)).toBeNull();
  });

  it('catches a single mistyped character', () => {
    expect(publicKeyError(`${VALID.slice(0, -1)}A`)).toBe('checksum');
  });

  it('rejects the wrong shape', () => {
    expect(publicKeyError('GABC')).toBe('format');
  });

  it('flags a secret key so the UI can warn', () => {
    expect(publicKeyError(`S${'A'.repeat(55)}`)).toBe('secret_key');
  });
});

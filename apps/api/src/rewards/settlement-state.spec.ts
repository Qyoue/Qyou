import { transition } from './settlement-state.js';

describe('transition', () => {
  it('follows the happy path', () => {
    expect(transition(transition('pending', 'submitted'), 'confirmed')).toBe('confirmed');
  });

  it('never reopens a finished settlement', () => {
    expect(() => transition('confirmed', 'submitted')).toThrow('Illegal');
    expect(() => transition('failed', 'pending')).toThrow('Illegal');
  });

  it('cannot confirm what was never submitted', () => {
    expect(() => transition('pending', 'confirmed')).toThrow('Illegal');
  });
});

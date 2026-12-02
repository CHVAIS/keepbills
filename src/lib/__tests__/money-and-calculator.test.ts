import { describe, expect, it } from 'vitest';
import {
  createCalculatorState,
  reduceCalculator,
  type CalcKey,
} from '../calculator';
import {
  formatCents,
  formatLocalDate,
  parseDecimalToCents,
  shiftLocalDays,
} from '../money';

function pressKeys(keys: CalcKey[], initialCents?: number) {
  let state = createCalculatorState(initialCents);
  for (const key of keys) {
    state = reduceCalculator(state, key);
  }
  return state;
}

describe('money utilities', () => {
  it('parses valid decimals to exact integer cents without float drift', () => {
    expect(parseDecimalToCents('28.5')).toBe(2850);
    expect(parseDecimalToCents('19.99')).toBe(1999);
    expect(parseDecimalToCents('100')).toBe(10000);
    expect(parseDecimalToCents('0.01')).toBe(1);
    expect(parseDecimalToCents('0')).toBeNull();
    expect(parseDecimalToCents('-12')).toBeNull();
    expect(parseDecimalToCents('12.345')).toBeNull();
    expect(parseDecimalToCents('1000000')).toBeNull();
  });

  it('formats cents with sign and masking options', () => {
    expect(formatCents(248050)).toBe('2,480.50');
    expect(formatCents(-3500, { showSign: true })).toBe('-35.00');
    expect(formatCents(3500, { showSign: true })).toBe('+35.00');
    expect(formatCents(248050, { masked: true })).toBe('****');
  });

  it('uses local clock for YYYY-MM-DD even at 00:30 local time', () => {
    const midnightLocal = new Date(2026, 11, 2, 0, 30, 0); // Dec 2, 2026 00:30 local
    expect(formatLocalDate(midnightLocal)).toBe('2026-12-02');
    expect(shiftLocalDays('2026-12-01', -1)).toBe('2026-11-30');
    expect(shiftLocalDays('2026-03-01', -1)).toBe('2026-02-28');
  });
});

describe('calculator state machine', () => {
  it('evaluates + and - expressions in integer cents', () => {
    const state = pressKeys(['1', '5', '+', '8', '.', '5']);
    expect(state.expression).toBe('15+8.5');
    expect(state.hasOperator).toBe(true);
    expect(state.previewCents).toBe(2350);
  });

  it('supports trailing operator submit without forcing equals', () => {
    const state = pressKeys(['2', '8', '.', '5', '+']);
    expect(state.previewCents).toBe(2850);
  });

  it('replaces consecutive operators and caps decimals at 2 digits', () => {
    const state = pressKeys(['1', '2', '.', '3', '4', '5', '+', '-']);
    expect(state.expression).toBe('12.34-');
    expect(state.previewCents).toBe(1234);
  });

  it('rejects non-positive results', () => {
    const state = pressKeys(['1', '0', '-', '1', '5']);
    expect(state.previewCents).toBeNull();
    expect(state.error).toBe('计算结果需大于 0');

    const zeroState = pressKeys(['0']);
    expect(zeroState.previewCents).toBeNull();
  });

  it('resolves expression on EQUALS and supports CLEAR/BACKSPACE', () => {
    const solved = pressKeys(['2', '5', '+', '1', '3', '.', '5', 'EQUALS']);
    expect(solved.expression).toBe('38.5');
    expect(solved.previewCents).toBe(3850);
    expect(solved.hasOperator).toBe(false);

    const backed = reduceCalculator(solved, 'BACKSPACE');
    expect(backed.expression).toBe('38.');
    expect(backed.previewCents).toBe(3800);

    const cleared = reduceCalculator(backed, 'CLEAR');
    expect(cleared.expression).toBe('');
    expect(cleared.previewCents).toBeNull();
  });
});

import { MAX_AMOUNT_CENTS, centsToInputString } from './money';

export type CalcKey =
  | '0'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '00'
  | '.'
  | '+'
  | '-'
  | 'BACKSPACE'
  | 'CLEAR'
  | 'EQUALS';

export interface CalculatorState {
  expression: string;
  displayValue: string;
  previewCents: number | null;
  hasOperator: boolean;
  error: string | null;
}

function parseTokenToCents(token: string): number | null {
  if (!token || token === '.') return 0;
  const normalized = token.startsWith('.') ? `0${token}` : token;
  const parts = normalized.split('.');
  if (parts.length > 2) return null;
  const whole = Number.parseInt(parts[0] || '0', 10);
  const fracStr = (parts[1] || '').padEnd(2, '0').slice(0, 2);
  const frac = Number.parseInt(fracStr || '0', 10);
  if (!Number.isSafeInteger(whole) || !Number.isSafeInteger(frac)) return null;
  return whole * 100 + frac;
}

/**
 * Evaluate a `+` / `-` expression in integer cents.
 * Trailing dangling operators (e.g. "28.5+") are ignored for preview so user can submit directly.
 */
export function evaluateExpressionCents(expression: string): {
  cents: number | null;
  hasOperator: boolean;
  error: string | null;
} {
  if (!expression) {
    return { cents: null, hasOperator: false, error: null };
  }

  const trimmedTrailing = expression.replace(/[+-]+$/, '');
  const hasOperator = /[+-]/.test(expression.slice(expression.startsWith('-') ? 1 : 0));

  if (!trimmedTrailing) {
    return { cents: null, hasOperator, error: null };
  }

  const tokens = trimmedTrailing.match(/[+-]?[^+-]+/g);
  if (!tokens) {
    return { cents: null, hasOperator, error: null };
  }

  let totalCents = 0;
  for (const rawToken of tokens) {
    const sign = rawToken.startsWith('-') ? -1 : 1;
    const unsigned = rawToken.replace(/^[+-]/, '');
    const valueCents = parseTokenToCents(unsigned);
    if (valueCents === null) {
      return { cents: null, hasOperator, error: '金额格式无效' };
    }
    totalCents += sign * valueCents;
  }

  if (totalCents > MAX_AMOUNT_CENTS) {
    return { cents: null, hasOperator, error: '单笔金额不能超过 ¥999,999.99' };
  }

  if (totalCents <= 0) {
    return {
      cents: null,
      hasOperator,
      error: totalCents < 0 ? '计算结果需大于 0' : null,
    };
  }

  return { cents: totalCents, hasOperator, error: null };
}

function buildState(expression: string): CalculatorState {
  const { cents, hasOperator, error } = evaluateExpressionCents(expression);
  return {
    expression,
    displayValue: expression || '0',
    previewCents: cents,
    hasOperator,
    error,
  };
}

export function createCalculatorState(initialCents?: number): CalculatorState {
  if (!initialCents || initialCents <= 0) {
    return buildState('');
  }
  return buildState(centsToInputString(initialCents));
}

function getLastSegment(expression: string): string {
  const idx = Math.max(expression.lastIndexOf('+'), expression.lastIndexOf('-'));
  return idx === -1 ? expression : expression.slice(idx + 1);
}

export function reduceCalculator(state: CalculatorState, key: CalcKey): CalculatorState {
  const expr = state.expression;

  if (key === 'CLEAR') {
    return buildState('');
  }

  if (key === 'BACKSPACE') {
    if (!expr) return state;
    return buildState(expr.slice(0, -1));
  }

  if (key === 'EQUALS') {
    const { cents, error } = evaluateExpressionCents(expr);
    if (cents !== null) {
      return buildState(centsToInputString(cents));
    }
    return {
      ...state,
      error: error ?? '请输入大于 0 的金额',
    };
  }

  if (key === '+' || key === '-') {
    if (!expr) {
      return state;
    }
    if (expr.endsWith('+') || expr.endsWith('-')) {
      return buildState(expr.slice(0, -1) + key);
    }
    if (expr.endsWith('.')) {
      return buildState(`${expr}0${key}`);
    }
    return buildState(expr + key);
  }

  const lastSegment = getLastSegment(expr);

  if (key === '.') {
    if (lastSegment.includes('.')) return state;
    if (!lastSegment) {
      return buildState(`${expr}0.`);
    }
    return buildState(`${expr}.`);
  }

  // Digit or '00'
  const dotIdx = lastSegment.indexOf('.');
  if (dotIdx !== -1) {
    const decimals = lastSegment.length - dotIdx - 1;
    if (decimals >= 2) return state;
    if (key === '00') {
      const append = decimals === 1 ? '0' : '00';
      return buildState(expr + append);
    }
    return buildState(expr + key);
  }

  // Integer part limits (up to 6 digits = 999,999 max per operand)
  if (lastSegment === '0') {
    if (key === '0' || key === '00') return state;
    return buildState(expr.slice(0, -1) + key);
  }

  if (!lastSegment && key === '00') {
    return buildState(`${expr}0`);
  }

  if (lastSegment.length + key.length > 6) {
    return state;
  }

  const nextExpr = expr + key;
  const check = evaluateExpressionCents(nextExpr);
  if (check.error === '单笔金额不能超过 ¥999,999.99') {
    return state;
  }

  return buildState(nextExpr);
}

// Tiny safe calculator: supports + − × ÷ and decimals with correct precedence.
// Never uses eval().

const OPS = new Set(['+', '-', '*', '/']);

export function normalizeCalcExpression(expr: string): string {
  return expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/\s+/g, '');
}

export function evaluateCalcExpression(rawExpr: string): number | null {
  const expr = normalizeCalcExpression(rawExpr);
  if (!expr) return null;

  // Tokenize into numbers and operators (leading/unary minus allowed)
  const tokens: (number | string)[] = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr[i];
    const prev = tokens[tokens.length - 1];
    const unaryMinus = ch === '-' && (prev === undefined || typeof prev === 'string');
    if (/[0-9.]/.test(ch) || unaryMinus) {
      let j = i + 1;
      while (j < expr.length && /[0-9.]/.test(expr[j])) j++;
      const num = Number(expr.slice(i, j));
      if (!Number.isFinite(num)) return null;
      tokens.push(num);
      i = j;
    } else if (OPS.has(ch)) {
      if (typeof prev !== 'number') return null;
      tokens.push(ch);
      i++;
    } else {
      return null;
    }
  }
  if (typeof tokens[tokens.length - 1] !== 'number') return null;

  // First pass: * and /
  const stack: (number | string)[] = [tokens[0]];
  for (let k = 1; k < tokens.length; k += 2) {
    const op = tokens[k] as string;
    const val = tokens[k + 1] as number;
    if (op === '*' || op === '/') {
      const left = stack.pop() as number;
      if (op === '/' && val === 0) return null;
      stack.push(op === '*' ? left * val : left / val);
    } else {
      stack.push(op, val);
    }
  }

  // Second pass: + and -
  let result = stack[0] as number;
  for (let k = 1; k < stack.length; k += 2) {
    const op = stack[k];
    const val = stack[k + 1] as number;
    result = op === '+' ? result + val : result - val;
  }
  return Math.round(result * 100) / 100;
}

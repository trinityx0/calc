import { OperatorSymbol } from '../types/calculator';

export const OP_SYMBOLS: Record<OperatorSymbol, string> = {
  '/': '÷',
  '*': '×',
  '-': '−',
  '+': '+',
};

export function formatCalculatorNumber(valStr: string, commaGrouping: boolean): string {
  if (valStr === 'Error') return 'Error';
  const str = String(valStr);
  const parts = str.split('.');
  const intPart = parts[0];
  const decPart = parts[1];

  if (!commaGrouping) {
    return decPart !== undefined ? `${intPart}.${decPart}` : intPart;
  }

  const isNegative = intPart.startsWith('-');
  const absInt = isNegative ? intPart.slice(1) : intPart;
  if (absInt === '') {
    return decPart !== undefined ? `${intPart}.${decPart}` : intPart;
  }
  const num = Number(absInt);
  const formattedAbs = Number.isNaN(num) ? absInt : num.toLocaleString('en-US');
  const formattedInt = isNegative ? `-${formattedAbs}` : formattedAbs;
  return decPart !== undefined ? `${formattedInt}.${decPart}` : formattedInt;
}

export function computeOperation(a: string, b: string, op: OperatorSymbol): string {
  const x = parseFloat(a);
  const y = parseFloat(b);
  if (Number.isNaN(x) || Number.isNaN(y)) return 'Error';

  let res: number;
  switch (op) {
    case '+':
      res = x + y;
      break;
    case '-':
      res = x - y;
      break;
    case '*':
      res = x * y;
      break;
    case '/':
      if (y === 0) return 'Error';
      res = x / y;
      break;
  }

  if (!Number.isFinite(res)) return 'Error';
  return String(parseFloat(res.toPrecision(10)));
}

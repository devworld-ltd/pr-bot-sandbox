export function diff(a, b) {
  if (typeof a !== "number" || typeof b !== "number") throw new TypeError("숫자만 뺄 수 있습니다");
  return a - b;
}

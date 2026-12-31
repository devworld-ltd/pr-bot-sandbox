export function sum(a, b) {
  if (typeof a !== "number" || typeof b !== "number") {
    throw new TypeError("sum(a, b) expects two numbers");
  }
  return a + b;
}

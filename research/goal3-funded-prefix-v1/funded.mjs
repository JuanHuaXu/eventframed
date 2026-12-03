import assert from "node:assert/strict";

export const rates = [.20, .65];
export const factor = (lambda, d, x) => 1 + lambda * (d * x - .05);

export function stakes(n) {
  assert(n >= 32 && n % 16 === 0);
  return Float64Array.from({ length: n }, (_, i) => i === 0 ? .25 : i % 16 === 0 ? .75 / (n / 16 - 1) : 0);
}

// Each interval maps entering active wealth v to v * product + started.
export class FundedTree {
  constructor(weights) {
    this.n = weights.length;
    this.size = 2 ** Math.ceil(Math.log2(this.n));
    this.product = new Float64Array(2 * this.size).fill(1);
    this.started = new Float64Array(2 * this.size);
    this.weights = weights;
    this.reserve = new Float64Array(this.n + 1);
    for (let i = this.n - 1; i >= 0; i--) this.reserve[i] = weights[i] + this.reserve[i + 1];
    this.started.set(weights, this.size);
    for (let p = this.size - 1; p > 0; p--) this.started[p] = this.started[p << 1] + this.started[(p << 1) + 1];
  }
  set(i, f) {
    assert(i >= 0 && i < this.n && f > 0 && Number.isFinite(f));
    let p = this.size + i;
    this.product[p] = f;
    this.started[p] = this.weights[i] * f;
    while (p > 1) {
      p >>>= 1;
      const a = p << 1, b = a + 1;
      this.product[p] = this.product[a] * this.product[b];
      this.started[p] = this.started[a] * this.product[b] + this.started[b];
    }
  }
  value(end) {
    assert(Number.isInteger(end) && end >= 0 && end <= this.n);
    if (end === this.size) return this.started[1];
    let started = 0, product = 1;
    // Nodes on the right boundary are visited from right to left.
    for (let r = this.size + end; r > 1; r >>>= 1) {
      if (r & 1) {
        const p = r - 1;
        started += this.started[p] * product;
        product *= this.product[p];
      }
    }
    return started + this.reserve[end];
  }
}

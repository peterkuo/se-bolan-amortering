import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const calc = createRequire(import.meta.url)('../calc.js');

test('loan purpose and April 2026 cutover', () => {
  const input = {propertyOre:350000000, loanOre:280000000, grossIncomeOre:60000000};
  const run = patch => calc.calculateAmortization({...input, startMonth:'2026-04', ...patch});
  assert.equal(run({startMonth:'2026-03'}).totalAmortRatePct,3);
  assert.equal(run({}).totalAmortRatePct,2);
  assert.equal(run({loanOre:310000000}).isOverCap,false);
  assert.equal(run({loanOre:315000001}).isOverCap,true);
  assert.equal(run({loanType:'extension'}).isOverCap,false);
  assert.equal(run({loanType:'extension',loanOre:280000001}).isOverCap,true);
  for (const [loanOre,rate] of [[200000000,0],[200000001,1],[280000000,1],[280000001,2]]) {
    assert.equal(run({propertyOre:400000000,loanOre}).totalAmortRatePct,rate);
  }
});

test('stop after final partial payment', () => {
  for (const principal of [0,500,1000,1001]) {
    const r = calc.calculateAmortization({propertyOre:400000000,loanOre:principal*100,extraMonthlyOre:100000});
    assert.equal(r.annualTotalAmortOre,principal*100);
    assert.equal(r.monthlyTotalAmortOre,Math.min(principal,1000)*100);
    assert.equal(r.rawLtvRatePct,0);
  }
  assert.equal(calc.calculateAmortization({propertyOre:0}).rawLtvRatePct,0);
});

test('reject missing or unsupported origination months', () => {
  for (const startMonth of ['', '2017-11', '2025-77', '2101-01']) {
    assert.deepEqual(calc.calculateAmortization({startMonth}), {invalidMonth:true});
  }
});

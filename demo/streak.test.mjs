// WB-008 自测：仅使用 node:test、node:assert 与被测模块，无依赖、无网络、无文件/进程调用。
import test from 'node:test';
import assert from 'node:assert/strict';
import { longestStreak } from './streak.mjs';

// 独立对照算法：与实现的游标扫描法不同，采用「二值串按 0 切段取最长」的分组法。
// 该算法只作为测试内期望值来源，不参与被测模块。
function referenceStreak(days) {
  const bits = days.map((d) => (d === true ? '1' : '0')).join('');
  const segments = bits.split('0');
  let best = 0;
  for (const segment of segments) {
    if (segment.length > best) {
      best = segment.length;
    }
  }
  return best;
}

test('空数组返回 0', () => {
  assert.equal(longestStreak([]), 0);
});

test('全真数组返回长度', () => {
  assert.equal(longestStreak([true, true, true, true]), 4);
});

test('全假与全 null 返回 0', () => {
  assert.equal(longestStreak([false, false, false]), 0);
  assert.equal(longestStreak([null, null]), 0);
});

test('末段最长：收尾时必须结算当前连续段', () => {
  assert.equal(longestStreak([false, true, true, true]), 3);
});

test('缺失中断：null 与 false 均打断', () => {
  assert.equal(longestStreak([true, null, true, true]), 2); // 任务明文示例
  assert.equal(longestStreak([true, false, true, true]), 2);
  assert.equal(longestStreak([true, true, null, true, true, true]), 3);
});

test('中段最长', () => {
  assert.equal(longestStreak([false, true, true, false, true]), 2);
});

test('冻结输入不被修改', () => {
  const input = Object.freeze([true, true, false, true, true]);
  const before = input.slice();
  assert.equal(longestStreak(input), 2);
  assert.deepEqual(input, before);
});

test('非数组抛 TypeError', () => {
  for (const bad of [null, undefined, 42, 'true', {}, { length: 1 }, new Set([true])]) {
    assert.throws(() => longestStreak(bad), TypeError);
  }
});

test('非法元素抛 TypeError', () => {
  for (const bad of [0, 1, 'true', 'false', undefined, {}, [], NaN, Infinity]) {
    assert.throws(() => longestStreak([true, bad, false]), TypeError);
  }
});

test('显式 undefined 元素抛 TypeError（区别于空洞）', () => {
  const denseWithUndefined = [true, undefined, true];
  assert.equal(Object.hasOwn(denseWithUndefined, 1), true);
  assert.throws(() => longestStreak(denseWithUndefined), TypeError);
});

test('空洞数组抛 TypeError：前导/中间/尾部空洞', () => {
  const leading = new Array(3);
  leading[1] = true;
  leading[2] = true;
  assert.equal(Object.hasOwn(leading, 0), false);
  assert.throws(() => longestStreak(leading), TypeError);

  const middle = [true, true, true];
  delete middle[1];
  assert.equal(Object.hasOwn(middle, 1), false);
  assert.throws(() => longestStreak(middle), TypeError);

  const trailing = new Array(3);
  trailing[0] = true;
  trailing[1] = true;
  assert.equal(Object.hasOwn(trailing, 2), false);
  assert.throws(() => longestStreak(trailing), TypeError);
});

test('三值数组独立穷举：所有长度 0 至 8 的组合', () => {
  const values = [true, false, null];
  let checked = 0;

  function build(prefix, remaining) {
    if (remaining === 0) {
      const expected = referenceStreak(prefix);
      const actual = longestStreak(prefix);
      assert.equal(actual, expected, `input=${JSON.stringify(prefix)}`);
      checked += 1;
      return;
    }
    for (const value of values) {
      build([...prefix, value], remaining - 1);
    }
  }

  for (let length = 0; length <= 8; length += 1) {
    build([], length);
  }

  // 3^0 + 3^1 + ... + 3^8 = 9841
  assert.equal(checked, 9841);
});

// WB-007 · demo/occupancy.mjs 的独立对照测试
// 仅使用 node:test 与 node:assert，无外部依赖、网络、文件操作或外部进程。

import test from 'node:test';
import assert from 'node:assert/strict';
import { occupiedMinutes } from './occupancy.mjs';

// 独立对照实现：按分钟打点，与被测的「排序 + 区间合并」算法思路完全不同，
// 用于穷举交叉验证，避免用同一逻辑自证。
function bruteForceMinutes(ranges) {
  const occupied = new Uint8Array(1440);
  for (const [start, end] of ranges) {
    for (let m = start; m < end; m += 1) {
      occupied[m] = 1;
    }
  }
  let total = 0;
  for (let m = 0; m < 1440; m += 1) {
    total += occupied[m];
  }
  return total;
}

// 固定种子伪随机，保证可复现。
function makeRand() {
  let seed = 20261221;
  return () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed;
  };
}

test('任务明文样例：[[5,15],[0,10],[15,20]] 应为 20', () => {
  assert.equal(occupiedMinutes([[5, 15], [0, 10], [15, 20]]), 20);
});

test('空数组返回 0', () => {
  assert.equal(occupiedMinutes([]), 0);
});

test('乱序区间', () => {
  assert.equal(occupiedMinutes([[100, 130], [0, 10], [50, 60]]), 50);
});

test('部分重叠', () => {
  assert.equal(occupiedMinutes([[0, 10], [5, 15]]), 15);
});

test('嵌套区间（推翻简单累加）', () => {
  assert.equal(occupiedMinutes([[0, 100], [10, 20], [30, 40]]), 100);
});

test('相邻区间（end === start）', () => {
  assert.equal(occupiedMinutes([[0, 10], [10, 20], [20, 25]]), 25);
});

test('完全重复区间', () => {
  assert.equal(occupiedMinutes([[0, 10], [0, 10], [0, 10]]), 10);
});

test('全天与边界', () => {
  assert.equal(occupiedMinutes([[0, 1440]]), 1440);
  assert.equal(occupiedMinutes([[0, 1440], [100, 200]]), 1440);
});

test('越界抛 TypeError', () => {
  assert.throws(() => occupiedMinutes([[-1, 10]]), TypeError);
  assert.throws(() => occupiedMinutes([[0, 1441]]), TypeError);
  assert.throws(() => occupiedMinutes([[0, 10], [1430, 2000]]), TypeError);
});

test('非整数抛 TypeError', () => {
  assert.throws(() => occupiedMinutes([[0.5, 10]]), TypeError);
  assert.throws(() => occupiedMinutes([[0, 10.2]]), TypeError);
  assert.throws(() => occupiedMinutes([[NaN, 10]]), TypeError);
  assert.throws(() => occupiedMinutes([[0, Infinity]]), TypeError);
  assert.throws(() => occupiedMinutes([['0', 10]]), TypeError);
});

test('反向与零长区间抛 TypeError', () => {
  assert.throws(() => occupiedMinutes([[10, 10]]), TypeError);
  assert.throws(() => occupiedMinutes([[15, 5]]), TypeError);
});

test('结构非法抛 TypeError', () => {
  assert.throws(() => occupiedMinutes(null), TypeError);
  assert.throws(() => occupiedMinutes('x'), TypeError);
  assert.throws(() => occupiedMinutes([[0]]), TypeError);
  assert.throws(() => occupiedMinutes([[0, 10, 20]]), TypeError);
  assert.throws(() => occupiedMinutes([42]), TypeError);
});

test('冻结输入不被修改', () => {
  const ranges = Object.freeze([
    Object.freeze([5, 15]),
    Object.freeze([0, 10]),
    Object.freeze([15, 20]),
  ]);
  assert.equal(occupiedMinutes(ranges), 20);
  assert.equal(ranges[0][0], 5);
  assert.equal(ranges[1][0], 0);
  assert.equal(ranges[2][0], 15);
});

test('普通输入不被原地排序/修改', () => {
  const ranges = [[5, 15], [0, 10], [15, 20]];
  const snapshot = JSON.stringify(ranges);
  assert.equal(occupiedMinutes(ranges), 20);
  assert.equal(JSON.stringify(ranges), snapshot);
});

test('独立穷举对照：与按分钟打点法逐例一致', () => {
  const rand = makeRand();
  for (let caseNo = 0; caseNo < 500; caseNo += 1) {
    const n = rand() % 12;
    const ranges = [];
    for (let i = 0; i < n; i += 1) {
      const start = rand() % 100;
      const len = 1 + (rand() % 60);
      ranges.push([start, Math.min(1440, start + len)]);
    }
    assert.equal(
      occupiedMinutes(ranges),
      bruteForceMinutes(ranges),
      `case ${caseNo}: ${JSON.stringify(ranges)}`,
    );
  }
});

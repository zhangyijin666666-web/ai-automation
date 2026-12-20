// WB-007 · 会议室预约计时（离线纯算法）
// 具名导出 occupiedMinutes(ranges)：合并同一天内的 [start, end) 预约区间，
// 返回实际占用分钟数（区间并集长度）。无依赖、无网络、无文件操作、无外部进程。

const DAY_MINUTES = 1440;

/**
 * 合并 [start, end) 预约区间并返回实际占用分钟数。
 *
 * @param {Array<[number, number]>} ranges 若干 [start, end) 分钟对，
 *        整数且满足 0 <= start < end <= 1440；空数组返回 0。
 * @returns {number} 合并后的占用分钟数。
 * @throws {TypeError} 任意非法输入（结构、类型、范围、顺序错误）。
 */
export function occupiedMinutes(ranges) {
  if (!Array.isArray(ranges)) {
    throw new TypeError('ranges 必须是数组');
  }

  // 校验端点并复制到新数组；绝不修改调用方传入的数组或其元素。
  const copy = ranges.map((range) => {
    if (!Array.isArray(range) || range.length !== 2) {
      throw new TypeError('每个区间必须是长度为 2 的 [start, end) 数组');
    }

    const [start, end] = range;

    if (
      typeof start !== 'number' || !Number.isInteger(start) ||
      typeof end !== 'number' || !Number.isInteger(end)
    ) {
      throw new TypeError('区间端点必须是整数');
    }

    if (start < 0 || end > DAY_MINUTES || start >= end) {
      throw new TypeError(`区间必须满足 0 <= start < end <= ${DAY_MINUTES}`);
    }

    return [start, end];
  });

  if (copy.length === 0) {
    return 0;
  }

  // 仅对副本排序，按起点升序、同起点按终点升序。
  copy.sort((a, b) => a[0] - b[0] || a[1] - b[1]);

  let total = 0;
  let curStart = copy[0][0];
  let curEnd = copy[0][1];

  for (let i = 1; i < copy.length; i += 1) {
    const [start, end] = copy[i];

    if (start <= curEnd) {
      // 重叠或相邻 [start,end)：延伸当前区间（合并不影响并集长度）。
      if (end > curEnd) {
        curEnd = end;
      }
    } else {
      // 出现间隙：结算当前区间并开启新区间。
      total += curEnd - curStart;
      curStart = start;
      curEnd = end;
    }
  }

  total += curEnd - curStart;
  return total;
}

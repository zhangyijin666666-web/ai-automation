// WB-008 最长连续达标天数：离线纯函数，无依赖、无网络、无文件/进程调用。
// 输入按日排列的稠密数组，元素仅允许 true / false / null。
// 返回最长连续 true 的数量；false 与 null 均打断；空数组返回 0。
// 非数组、空洞、其他元素一律抛 TypeError；不修改输入。

export function longestStreak(days) {
  if (!Array.isArray(days)) {
    throw new TypeError('days must be an array');
  }

  let best = 0;
  let current = 0;

  for (let i = 0; i < days.length; i += 1) {
    // 逐下标显式检查空洞：map/forEach/for...of 会跳过空洞，不能用于校验稠密性。
    if (!Object.hasOwn(days, i)) {
      throw new TypeError('days must be a dense array without holes');
    }

    const day = days[i];
    if (day === true) {
      current += 1;
      if (current > best) {
        best = current;
      }
    } else if (day === false || day === null) {
      current = 0;
    } else {
      throw new TypeError('days elements must be true, false or null');
    }
  }

  return best;
}

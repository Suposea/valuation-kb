/**
 * 验证台账（按篇汇总）
 * ==================================================================
 * 数据来源：00-估值验证总结-20261117 各验证底稿；逐项手算/一体化输出明细见底稿。
 * 首页“项验证通过”由本数组 items 字段加总生成，请勿在页面写死数字。
 */
const VERIFICATION = [
  { slug: 'curve/bootstrapping', title: '债券曲线拔靴', items: 17, metric: '即期利率误差', maxDiff: '2.49×10⁻⁹', snapshot: '2026-09-22', source: '00-债券拔靴-0928.xlsx' },
  { slug: 'irs/irs-bootstrapping', title: 'IRS 曲线拔靴', items: 12, metric: '弦截法残差', maxDiff: '< 1×10⁻¹²', snapshot: '2026-07-27', source: '00-IRS拔靴SHIBOR3M拔靴- 260727-91006-v2.xlsx' },
  { slug: 'bond/bond-fixed', title: '固息债 250203', items: 19, metric: 'NPV / DV01 / CS01', maxDiff: '2.02×10⁻⁸', snapshot: '2026-07-27', source: '02-债券验证-固息债-250203.xlsx' },
  { slug: 'bond/bond-floating', title: '浮息债 250213', items: 37, metric: 'NPV / DV01 / CS01', maxDiff: '9.37×10⁻⁷', snapshot: '2026-09-16', source: '02-债券验证-浮息债-250213.xlsx' },
  { slug: 'bond/bond-option', title: '含权债 102684351', items: 18, metric: 'NPV / Spread / DV01 / CS01', maxDiff: '8.78×10⁻⁹', snapshot: '2026-11-02', source: '02-债券验证-含权债-102684351.xlsx' },
  { slug: 'irs/irs-valuation', title: 'IRS 估值与 DV01', items: 30, metric: 'NPV / DV01（zero / par）', maxDiff: '4.36×10⁻⁶', snapshot: '2026-07-27', source: '01-IRS验证-SHIBOR3M.xlsx' },
  { slug: 'fwd/bond-forward', title: '债券远期 250203', items: 37, metric: 'NPV / 三条曲线 DV01 / CS01', maxDiff: '9.20×10⁻⁸', snapshot: '2026-09-16', source: '03-债券远期验证-250203.xlsx' },
  { slug: 'hedge/hedge-valuation', title: '套期（FR007 + 250203）', items: 9, metric: '虚拟券 NPV / Spread / DV01', maxDiff: '5.96×10⁻¹¹', snapshot: '2026-10-20', source: '04-套期验证-v1.1.xlsx' }
];
const VERIFICATION_TOTAL = VERIFICATION.reduce((s, x) => s + x.items, 0);

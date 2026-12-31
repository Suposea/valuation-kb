/**
 * 现金流时间轴组件（HTML/CSS 版）
 * ==================================================================
 * 早期用 SVG <text> 渲染，在 Windows Chrome 下中文会发虚/重影
 * （viewBox 缩放 + 字体合成导致），调字重、开 geometricPrecision 均无效。
 * 现改为纯 HTML 结构：文字一律是真实文本节点，任何缩放下都清晰。
 *
 * 用法：md 里写 <div class="cf-timeline" data-slug="fwd/bond-forward"></div>
 */
const TIMELINES = {
  'curve/bootstrapping': {
    title: '拔靴递推顺序：由短及长，每期只解一个未知数',
    nodes: [
      { label: '1M', sub: '存款单利', kind: 'start' },
      { label: '1Y', sub: '口径换算', kind: 'coupon' },
      { label: '2Y', sub: '解第 1 个零息利率', kind: 'value' },
      { label: '3Y', sub: '解第 2 个零息利率', kind: 'value' },
      { label: '5Y', sub: '解第 3 个（含插值）', kind: 'value' },
      { label: '10Y', sub: '逐期推进至 17 个期限点', kind: 'key' }
    ],
    foot: '每个期限点上，前期现金流用已求出的即期利率折现，只剩末期未知 → 一步解一个'
  },

  'bond/bond-fixed': {
    title: '固息债现金流：估值日贴现，四期票息 + 到期本金',
    nodes: [
      { label: '估值日 t₀', sub: '2026-07-27', kind: 'start' },
      { label: '第 1 期', sub: '票息 1.27', kind: 'coupon' },
      { label: '第 2 期', sub: '票息 1.27', kind: 'coupon' },
      { label: '第 3 期', sub: '票息 1.27', kind: 'coupon' },
      { label: '第 4 期', sub: '1.27 + 本金 100', kind: 'key' }
    ],
    foot: 'NPV = Σ CFᵢ · DF(tᵢ)，DF = exp(−r·t)，全部现金流折现回估值日'
  },

  'bond/bond-floating': {
    title: '浮息债现金流：以估值日为界，前段已定盘、后段用远期预估',
    nodes: [
      { label: '起息', sub: '2025-01-03', kind: 'start' },
      { label: '已定盘', sub: '定盘利率', kind: 'coupon' },
      { label: '估值日', sub: '2026-09-16', kind: 'value' },
      { label: '未定盘', sub: '远期预估', kind: 'plain' },
      { label: '未定盘', sub: '远期预估', kind: 'plain' },
      { label: '到期', sub: '2028-01-03　本金 + 票息', kind: 'key' }
    ],
    foot: '3M 重设、全存续 12 个计息期，估值日后剩余 6 期：估值日前的区间用实际定盘利率，之后的区间用远期利率曲线推算'
  },

  'bond/bond-option': {
    title: '含权债现金流：行权日是一次分叉',
    nodes: [
      { label: '估值日', sub: '2026-11-02', kind: 'start' },
      { label: '第 1 期', sub: '2027-10-30　票息 1.74', kind: 'coupon' },
      { label: '第 2 期', sub: '2028-10-30　票息 1.74', kind: 'coupon' },
      { label: '第 3 期 = 行权日', sub: '2029-10-30　1.74 + 本金', kind: 'key' },
      { label: '原始到期', sub: '2096-12-31（不参与）', kind: 'plain' }
    ],
    foot: '本例假设行权，现金流共 3 期、终点为行权日；原始到期日 2096-12-31 不参与计算'
  },

  'irs/irs-valuation': {
    title: 'IRS 现金流：两端同频付息，方向相反',
    dual: true,
    nodes: [
      { label: '起息', sub: 'T₀', kind: 'start' },
      { label: '第 1 期', sub: '固定 3.00% / 浮动 FR007', kind: 'coupon' },
      { label: '第 2 期', sub: '固定 3.00% / 浮动 FR007', kind: 'coupon' },
      { label: '第 3 期', sub: '固定 3.00% / 浮动 FR007', kind: 'coupon' },
      { label: '到期', sub: '末期利息', kind: 'key' }
    ],
    foot: 'NPV = 固定端现值 − 浮动端现值；两端用同一条贴现曲线，否则相减无意义'
  },

  'fwd/bond-forward': {
    title: '债券远期：合约成立、估值、交割三个时点',
    nodes: [
      { label: '成交日 T', sub: '约定交割价 K', kind: 'start' },
      { label: '估值日', sub: '2026-09-16　市值 V₀', kind: 'value' },
      { label: '交割日', sub: '2026-12-15（T+90）', kind: 'key' },
      { label: '付息日', sub: '2027-01-06　利息 C', kind: 'plain' }
    ],
    foot: '本例估值日至交割日 90 天：V₀ 按远期利率复利至交割日得 F_T，与 K 比较后以无风险利率折现回估值日'
  },

  'hedge/hedge-valuation': {
    title: '套期：互换先到期，债券仍在存续 —— 错期场景',
    nodes: [
      { label: '建立关系', sub: 'T₀ 记录信用点差', kind: 'start' },
      { label: '估值日', sub: '2026-10-20', kind: 'value' },
      { label: '互换到期', sub: '2027-03-29', kind: 'key' },
      { label: '债券原始到期', sub: '2030-01-06', kind: 'plain' }
    ],
    foot: '虚拟券到期日调整为互换到期日，贴现改用互换曲线，票面 = 原始票面 − 信用点差'
  }
};

function renderTimeline(host) {
  const cfg = TIMELINES[host.dataset.slug];
  if (!cfg) return;

  const nodes = cfg.nodes.map(n => `
    <div class="cf-node k-${n.kind}">
      <div class="cf-box"><b>${n.label}</b><span>${n.sub}</span></div>
      <div class="cf-stem"></div>
      <div class="cf-dot"></div>
    </div>`).join('');

  const legend = cfg.dual ? `
    <div class="cf-legend">
      <i class="lg-solid"></i><span>固定端</span>
      <i class="lg-dash"></i><span>浮动端</span>
    </div>` : '';

  host.innerHTML = `
    <div class="cf-head">
      <div class="cf-title">${cfg.title}</div>
      ${legend}
    </div>
    <div class="cf-track${cfg.dual ? ' dual' : ''}">${nodes}</div>
    ${cfg.foot ? `<div class="cf-foot">${cfg.foot}</div>` : ''}`;
}

function renderAllTimelines() {
  document.querySelectorAll('.cf-timeline').forEach(renderTimeline);
}

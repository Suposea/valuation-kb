/**
 * 现金流时间轴组件
 * ==================================================================
 * 用法：在 md 里写 <div class="cf-timeline" data-slug="fwd/bond-forward"></div>
 * 本文件按 slug 取出配置，渲染成内联 SVG（配色与站点一致）。
 *
 * 节点类型 kind：
 *   start    期初/成交日       浅蓝底
 *   coupon   付息/现金流       浅橙底
 *   value    估值日            实底主色
 *   key      关键时点(交割/行权) 实底主色
 *   plain    普通标注          白底
 */
const TIMELINES = {
  'curve/bootstrapping': {
    title: '拔靴递推顺序：由短及长，每期只解一个未知数',
    nodes: [
      { pos: 0.04, label: '1M', sub: '存款单利', kind: 'start' },
      { pos: 0.24, label: '1Y', sub: '口径换算', kind: 'coupon' },
      { pos: 0.46, label: '2Y', sub: '解第 1 个零息利率', kind: 'value' },
      { pos: 0.68, label: '5Y', sub: '解第 2 个（含插值）', kind: 'value' },
      { pos: 0.90, label: '10Y', sub: '逐期推进至最长', kind: 'key' },
    ],
    foot: '每个期限点上，前期现金流用已求出的即期利率折现，只剩末期未知 → 一步解一个'
  },

  'bond/bond-fixed': {
    title: '固息债现金流：估值日贴现，四期票息 + 到期本金',
    nodes: [
      { pos: 0.05, label: '估值日 t₀', sub: '2026-07-27', kind: 'start' },
      { pos: 0.31, label: '第 1 期', sub: '票息 1.27', kind: 'coupon' },
      { pos: 0.52, label: '第 2 期', sub: '票息 1.27', kind: 'coupon' },
      { pos: 0.73, label: '第 3 期', sub: '票息 1.27', kind: 'coupon' },
      { pos: 0.94, label: '第 4 期', sub: '1.27 + 本金 100', kind: 'key' },
    ],
    foot: 'NPV = Σ CFᵢ · DF(tᵢ)，DF = exp(−r·t)，全部现金流折现回估值日'
  },

  'bond/bond-floating': {
    title: '浮息债现金流：已定盘用定盘利率，未定盘用远期预估',
    nodes: [
      { pos: 0.05, label: '估值日', sub: '2026-09-16', kind: 'start' },
      { pos: 0.22, label: '已定盘', sub: '定盘利率', kind: 'coupon' },
      { pos: 0.42, label: '已定盘', sub: '定盘利率', kind: 'coupon' },
      { pos: 0.62, label: '未定盘', sub: '远期预估', kind: 'plain' },
      { pos: 0.80, label: '未定盘', sub: '远期预估', kind: 'plain' },
      { pos: 0.95, label: '到期', sub: '本金 + 末期票息', kind: 'key' },
    ],
    foot: '估值日之前已发生的定盘区间用实际定盘利率；之后的重设周期用远期利率曲线推算'
  },

  'bond/bond-option': {
    title: '含权债现金流：行权日是一次分叉',
    nodes: [
      { pos: 0.05, label: '估值日', sub: '2026-11-02', kind: 'start' },
      { pos: 0.28, label: '第 1 期', sub: '票息 1.74', kind: 'coupon' },
      { pos: 0.50, label: '第 2 期', sub: '票息 1.74', kind: 'coupon' },
      { pos: 0.70, label: '行权日', sub: '2029-10-30', kind: 'key' },
      { pos: 0.92, label: '原始到期', sub: '2096-12-31', kind: 'plain' },
    ],
    foot: '判定假设行权 → 现金流只算到行权日，原始到期日不参与计算；判定不行权 → 按原始到期日展开'
  },

  'irs/irs-valuation': {
    title: 'IRS 现金流：两端同频付息，方向相反',
    dual: true,
    nodes: [
      { pos: 0.05, label: '起息', sub: 'T₀', kind: 'start' },
      { pos: 0.30, label: '第 1 期', sub: '固定 3.00% / 浮动 FR007', kind: 'coupon' },
      { pos: 0.55, label: '第 2 期', sub: '固定 3.00% / 浮动 FR007', kind: 'coupon' },
      { pos: 0.78, label: '第 3 期', sub: '固定 3.00% / 浮动 FR007', kind: 'coupon' },
      { pos: 0.95, label: '到期', sub: '末期利息', kind: 'key' },
    ],
    foot: 'NPV = 固定端现值 − 浮动端现值；两端用同一条贴现曲线，否则相减无意义'
  },

  'fwd/bond-forward': {
    title: '债券远期：三个时点决定合约价值',
    nodes: [
      { pos: 0.05, label: '成交日 T', sub: '市值 V₀', kind: 'start' },
      { pos: 0.32, label: '付息日', sub: '期间利息 C', kind: 'coupon' },
      { pos: 0.58, label: '估值日 t', sub: '市值 V₁', kind: 'value' },
      { pos: 0.77, label: '交割日 T+9', sub: '交割价 K', kind: 'key' },
      { pos: 0.96, label: '付息日', sub: '利息 C', kind: 'plain' },
    ],
    foot: 'NPV = L · φ · (F_T − K) · DF(0,T)：把债券复利到交割日，与交割价比较后折现回估值日'
  },

  'hedge/hedge-valuation': {
    title: '套期：互换先到期，债券仍在存续 —— 错期场景',
    nodes: [
      { pos: 0.05, label: '建立关系', sub: 'T₀ 记录信用点差', kind: 'start' },
      { pos: 0.30, label: '估值日', sub: '2026-10-20', kind: 'value' },
      { pos: 0.58, label: '互换到期', sub: '2027-03-29', kind: 'key' },
      { pos: 0.90, label: '债券原始到期', sub: '2030-01-06', kind: 'plain' },
    ],
    foot: '虚拟券到期日调整为互换到期日，贴现改用互换曲线，票面 = 原始票面 − 信用点差'
  }
};

const CF_COLORS = {
  start:  { fill: 'var(--brand-soft)', stroke: 'var(--brand-line)', text: 'var(--ink)' },
  coupon: { fill: 'rgba(180,118,60,.10)', stroke: 'rgba(180,118,60,.45)', text: 'var(--ink)' },
  value:  { fill: 'var(--brand)', stroke: 'var(--brand)', text: '#fff' },
  key:    { fill: 'var(--brand)', stroke: 'var(--brand)', text: '#fff' },
  plain:  { fill: 'var(--surface)', stroke: 'var(--line)', text: 'var(--ink-2)' }
};

function renderTimeline(host) {
  const slug = host.dataset.slug;
  const cfg = TIMELINES[slug];
  if (!cfg) return;

  const W = 960, PAD = 62, AXIS_Y = 152;
  const inner = W - PAD * 2;
  const X = p => PAD + p * inner;
  const n = cfg.nodes.length;
  const BW = n >= 6 ? 112 : (n === 5 ? 130 : 140);
  const BH = 62, BY = 56;   // 方块宽高与顶部位置

  let svg = `<svg viewBox="0 0 ${W} 232" class="cf-svg" role="img" aria-label="${cfg.title}">`;

  // 主轴
  svg += `<line x1="${PAD - 14}" y1="${AXIS_Y}" x2="${W - PAD + 14}" y2="${AXIS_Y}"
           stroke="var(--brand)" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>`;
  // 时间箭头
  svg += `<path d="M${W - PAD + 14} ${AXIS_Y} l-9 -4.5 v9 z" fill="var(--brand)" opacity=".55"/>`;

  // 双轨（IRS）：实线固定端、虚线浮动端，并在左上角给图例
  if (cfg.dual) {
    svg += `<line x1="${PAD - 14}" y1="${AXIS_Y + 22}" x2="${W - PAD + 14}" y2="${AXIS_Y + 22}"
             stroke="rgba(180,118,60,.55)" stroke-width="1.4" stroke-dasharray="5 4"/>`;
    svg += `<g transform="translate(${PAD - 12}, 16)">
      <line x1="0" y1="0" x2="24" y2="0" stroke="var(--brand)" stroke-width="1.6" opacity=".7"/>
      <text x="30" y="3.5" font-size="11.5" fill="var(--ink-3)">固定端</text>
      <line x1="92" y1="0" x2="116" y2="0" stroke="rgba(180,118,60,.7)" stroke-width="1.4" stroke-dasharray="5 4"/>
      <text x="122" y="3.5" font-size="11.5" fill="var(--ink-3)">浮动端</text>
    </g>`;
  }

  cfg.nodes.forEach(n => {
    const cx = X(n.pos);
    const c = CF_COLORS[n.kind] || CF_COLORS.plain;
    const x0 = cx - BW / 2;

    // 竖向连接线 + 箭头
    svg += `<line x1="${cx}" y1="${BY + BH}" x2="${cx}" y2="${AXIS_Y - 7}"
             stroke="${c.stroke}" stroke-width="1.3"/>`;
    svg += `<path d="M${cx} ${AXIS_Y - 1} l-4.5 -8 h9 z" fill="${c.stroke}"/>`;

    // 节点方块
    svg += `<rect x="${x0}" y="${BY}" width="${BW}" height="${BH}" rx="7"
             fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.2"/>`;

    // 文字
    svg += `<text x="${cx}" y="${BY + 25}" text-anchor="middle"
             font-size="${n >= 6 ? 12.6 : 14}" font-weight="650" fill="${c.text}">${n.label}</text>`;
    svg += `<text x="${cx}" y="${BY + 46}" text-anchor="middle"
             font-size="${n >= 6 ? 10.8 : 11.8}" fill="${c.text}" opacity="${n.kind === 'value' || n.kind === 'key' ? '.92' : '.72'}">${n.sub}</text>`;

    // 轴下方的时点说明（仅关键节点）
    if (n.kind === 'key' || n.kind === 'value') {
      svg += `<text x="${cx}" y="${AXIS_Y + 24}" text-anchor="middle"
               font-size="11.5" fill="var(--brand)" opacity=".85">${n.label}</text>`;
    }
  });

  // 底部说明
  if (cfg.foot) {
    svg += `<text x="${PAD - 14}" y="216" font-size="12.5" fill="var(--ink-3)">${cfg.foot}</text>`;
  }

  svg += '</svg>';

  host.innerHTML = `<div class="cf-title">${cfg.title}</div>${svg}`;
}

function renderAllTimelines() {
  document.querySelectorAll('.cf-timeline').forEach(renderTimeline);
}

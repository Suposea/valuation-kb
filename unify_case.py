# -*- coding: utf-8 -*-
"""
统一「案例要素」卡片 + 补齐符号表「本例取值」
=================================================================
目标：7 篇结构完全一致 —— 案例要素 → 导语 → 框架图 → 正文
数据全部来自原文，不新增未记载的信息。
"""
import os
import re
import glob
import io

BASE = os.path.dirname(os.path.abspath(__file__)) + '/content'

# 每篇的案例要素（标签, 值）
CASES = {
    'curve/bootstrapping': [
        ('输入曲线', '债券到期收益率曲线'),
        ('输出曲线', '即期（零息）利率曲线'),
        ('计息基准', 'ACT/365'),
        ('复利方式', '连续复利'),
        ('付息方式', '年付息 1 次'),
        ('示例期限', '1M / 2Y / 5Y'),
    ],
    'bond/bond-fixed': [
        ('标的品种', '国开债 250203（附息固息）'),
        ('票面利率', '1.27%'),
        ('起息日', '2025-01-06'),
        ('到期日', '2030-01-06'),
        ('估值日', '2026-07-27'),
        ('计息基准', 'ACT/ACT'),
        ('付息频率', '每年一次'),
        ('价格来源', '中债估值（市场价格校正）'),
    ],
    'bond/bond-floating': [
        ('标的品种', '国开债 250213（LPR 1Y 浮息）'),
        ('重设频率', '3M'),
        ('起息日', '2025-01-03'),
        ('到期日', '2028-01-03'),
        ('估值日', '2026-09-16'),
        ('计息基准', 'ACT/ACT'),
        ('付息频率', '每年 4 次'),
        ('票面构成', 'LPR 1Y + 基本利差'),
    ],
    'bond/bond-option': [
        ('标的品种', '含权债 102684351（发行人可赎回）'),
        ('行权日', '2029-10-30'),
        ('原始到期日', '2096-12-31'),
        ('估值日', '2026-11-02'),
        ('行权设定', '推荐价（假设行权）'),
        ('计息基准', 'ACT/ACT'),
        ('付息调整', '下一营业日顺延'),
        ('折现方式', '连续复利'),
    ],
    'irs/irs-valuation': [
        ('品种', '利率互换（IRS）'),
        ('参考利率', 'FR007 / SHIBOR3M'),
        ('名义本金', '1,000,000'),
        ('固定端利率', '3.00%'),
        ('付息频率', '3M'),
        ('计息基准', 'ACT/365'),
        ('估值口径', '固定端现值 − 浮动端现值'),
        ('风险计量', '中心差分（±1bp）'),
    ],
    'fwd/bond-forward': [
        ('标的品种', '国开债 250203'),
        ('名义本金', '1,000,000'),
        ('远期交割价', '102'),
        ('固定端利率', '1.27%'),
        ('估值日', '2026-09-16'),
        ('远期交割日', '2026-12-15'),
        ('计息基准', 'ACT/365'),
        ('交割方式', '现金交割'),
    ],
    'hedge/hedge-valuation': [
        ('套期工具', 'FR007 利率互换'),
        ('被套期项目', '国开债 250203'),
        ('估值日', '2026-10-20'),
        ('互换到期日', '2027-03-29'),
        ('债券原始到期日', '2030-01-06'),
        ('套期场景', '错期套期（到期日不一致）'),
        ('核心处理', '信用点差剥离，构造虚拟券'),
        ('贴现曲线', '与互换一致（FR007）'),
    ],
}

# 符号表「本例取值」补充（只填原文可确认的值）
SYM_VALUES = {
    'irs/irs-valuation': {
        'y': '1bp = 0.0001',
        'tᵢ': '见现金流表',
        'τᵢ': '天数/365',
        'N': '1,000,000',
        'r\\_fix': '3.00%',
        'DF(tᵢ)': '见现金流表',
        'fᵢ': '已定盘取定盘价，未定盘取远期',
        'C': 'FR007',
        'r′ⱼ': '见远期表',
        'Zⱼ₋₁ / Zⱼ': '见远期表',
        'aⱼ': '天数/365',
    },
    'bond/bond-fixed': {
        't₀': '2026-07-27',
        'tᵢ': '2027/2028/2029/2030-01-06',
        'cᵢ': '1.27（前三期）/ 101.27（末期）',
        'r\\_d(t)': '见曲线表',
        'S\\_d': '≈ −17.35 bp',
        'P\\_market': '见案例',
        'τᵢ': '天数 / 实际年天数',
        'DF(t) = exp(−r\\_d·t)': '按公式计算',
        '1bp': '0.0001',
    },
}


def case_html(rows):
    items = ''.join(
        '<div><dt>%s</dt><dd>%s</dd></div>' % (a, b) for a, b in rows)
    return ('<div class="case-box">\n'
            '<div class="case-title">案例要素</div>\n'
            '<dl class="case-grid">%s</dl>\n'
            '</div>' % items)


def replace_case(md, html):
    # 去掉旧的 doc-meta
    md = re.sub(r'<div class="doc-meta">[\s\S]*?</div>\s*', '', md)
    # 去掉旧的 case-box
    md = re.sub(r'<div class="case-box">[\s\S]*?</div>\s*(?=<div class="lead-block">|$)', '', md)
    # 插到 lead-block 之前（没有则插到第一个 ## 之前）
    i = md.find('<div class="lead-block">')
    if i < 0:
        i = md.find('\n## ')
        if i < 0:
            return html + '\n\n' + md
    return md[:i] + html + '\n\n' + md[i:]


def fill_sym(md, mapping):
    lines = md.split('\n')
    out = []
    for ln in lines:
        m = re.match(r'^\|\s*([^|]+?)\s*\|\s*([^|]*?)\s*\|\s*—\s*\|\s*$', ln)
        if m:
            sym = m.group(1).strip()
            if sym in mapping:
                out.append('| %s | %s | %s |' % (sym, m.group(2).strip(), mapping[sym]))
                continue
        out.append(ln)
    return '\n'.join(out)


def main():
    for p in sorted(glob.glob(BASE + '/*/*.md')):
        rel = os.path.relpath(p, BASE).replace('\\', '/')
        rel = rel[:-3] if rel.endswith('.md') else rel
        md = io.open(p, encoding='utf-8').read()

        if rel in CASES:
            md = replace_case(md, case_html(CASES[rel]))
        if rel in SYM_VALUES:
            md = fill_sym(md, SYM_VALUES[rel])

        md = re.sub(r'\n{3,}', '\n\n', md).strip() + '\n'
        io.open(p, 'w', encoding='utf-8').write(md)
        filled = sum(1 for v in (SYM_VALUES.get(rel) or {}).values())
        print('%-26s 案例要素:%d 项  符号取值补:%d' % (rel, len(CASES.get(rel, [])), filled))


if __name__ == '__main__':
    main()

# -*- coding: utf-8 -*-
"""
符号表三线表化 + 常见误区注入
=================================================================
1. 「符号约定」章节里的「符号 ：说明」段落 → 「符号 | 含义 | 本例取值」三线表
2. 每篇末尾追加「常见误区」，覆盖最容易被追问的反直觉点
"""
import os
import re
import glob

BASE = os.path.dirname(os.path.abspath(__file__)) + '/content'
CN = '一二三四五六七八九十'

SYM_RE = re.compile(r'^(?:[-•]\s*)?([^：:\u4e00-\u9fff]{1,26}?)\s*[：:]\s*(.+)$')

PITFALLS = {
    'curve/bootstrapping': [
        ('拔靴本质上就是插值',
         '插值只用在「非标准期限」这一小步；主体工作是逐期解方程——令按已知即期利率贴现的债券现值等于面值，反解当期唯一未知的即期利率。'),
        ('短端也用拔靴公式求解',
         '1 年以内的短端通常直接取存款利率，只需做单利到连续复利的口径换算，不涉及解方程。拔靴从第一个附息期限才真正开始。'),
        ('曲线报价点加密，精度就会提高',
         '市场能提供的就是有限几个期限点，中间靠插值。加密报价点不会增加真实信息，只会让曲线看起来更光滑。'),
    ],
    'bond/bond-fixed': [
        ('DV01-zero 与 DV01-PAR 可以互相替代',
         '两者测的不是同一件事。DV01-zero 是整条曲线平行移动；DV01-PAR 是单点移动后重新拔靴，其余期限随插值联动，数值必然不同。'),
        ('CS01 反映的是信用违约风险',
         '这里度量的 CS01 是校正利差变动对价格的影响，属于定价口径，与发行人的违约概率无关。'),
        ('校正利差算一次就永久有效',
         '利差是「理论价与市场价的差」，市场价每天更新，利差需要随之重算。'),
    ],
    'bond/bond-floating': [
        ('浮息债的久期接近零，可以不做风险计量',
         '浮息债久期确实短，但不为零。它同时受参考利率曲线与贴现曲线影响，必须按两条曲线分别计量。'),
        ('已定盘和未定盘的区间可以统一处理',
         '已定盘区间利率已确定，必须用定盘利率；只有未定盘区间才用远期利率预估。混用会直接算错现金流。'),
        ('浮息债不需要市场校正',
         '同样需要。只要存在市场价与理论价的差异，就要解校正利差。'),
    ],
    'bond/bond-option': [
        ('一张 70 年期债券只生成 3 期现金流，肯定是程序有问题',
         '这是假设行权的正常结果。判定行权后，到期日被替换为行权日，原始到期日不再参与计算，现金流自然只到行权日为止。'),
        ('行权设定只影响取价，不影响现金流',
         '它同时决定现金流终点。选到期价按原始到期日算；选行权价、或推荐价且对应行权价，则按行权日算。'),
        ('推荐价就等于行权价',
         '两者是不同概念。只有当推荐价恰好对应行权价时，系统才判定为假设行权。'),
    ],
    'irs/irs-valuation': [
        ('DV01 可以直接对公式解析求导',
         '现金流时点、计息天数会随曲线变动，解析式容易写错。数值中心差分（平移 ±1bp 重算）更稳，也是系统实际采用的做法。'),
        ('固定端与浮动端用各自的曲线贴现',
         '同一笔 IRS 的两端使用同一条贴现曲线，否则现值相减没有意义。'),
        ('浮动端每期现金流就是本金 × 浮动利率 × 天数',
         '还要考虑复利方式与计息区间生成规则（区间频率、残端处理、定息日偏移），这些都会影响最终金额。'),
    ],
    'fwd/bond-forward': [
        ('远期价格等于当前的现货价格',
         '两者之间差一个资金成本。远期价格是把现货全价按资金成本复利到交割日的结果，期限越长差距越明显。'),
        ('三条曲线可以合并成一条',
         '债券曲线算当前全价、远期利率曲线算复利因子、无风险曲线负责折现，口径不同，合并会直接算错。'),
        ('φ 只是表示方向的符号，不影响数值',
         '它代表交易方向（买入/卖出），决定现金流进入 NPV 时的正负号，方向搞反会让 NPV 符号整体翻转。'),
    ],
    'hedge/hedge-valuation': [
        ('虚拟券票面利率就是原始票面利率',
         '必须先扣掉信用点差。虚拟券票面等于原始票面减去信用点差，这样才能使虚拟券现值与互换浮动端现值相等。'),
        ('虚拟券仍然用中债曲线贴现',
         '虚拟券使用与套期互换相同的曲线（本例 FR007），而不是中债估值曲线。这是「剔除信用风险」的关键一步。'),
        ('错期套期和非错期套期处理方式相同',
         '错期场景要先把被套期债券的到期日调整为互换到期日，再剥离信用点差；非错期则保持原始到期日不变。'),
    ],
}


def _section_range(lines, keyword):
    st = None
    for i, ln in enumerate(lines):
        if ln.startswith('## '):
            if st is not None:
                return st, i
            if keyword in ln:
                st = i + 1
    return (st, len(lines)) if st is not None else None


def symbol_section_to_table(md):
    lines = md.split('\n')
    rng = _section_range(lines, '符号')
    if not rng:
        return md
    start, end = rng
    head, mid, tail = lines[:start], lines[start:end], lines[end:]

    # 一次性扫描整章，收集全部符号行
    hits = []
    for idx, raw in enumerate(mid):
        t = raw.strip()
        if not t or t.startswith('|'):
            continue
        m = SYM_RE.match(t)
        if not m:
            continue
        sym = m.group(1).strip()
        desc = m.group(2).strip()
        val = '—'
        mv = re.search(r'[，,]\s*本例\s*(.+)$', desc)
        if mv:
            val = mv.group(1).strip()
            desc = desc[:mv.start()].strip()
        hits.append((idx, sym, desc, val))

    if len(hits) < 3:
        return md

    first = hits[0][0]
    hit_idx = {h[0] for h in hits}
    table = ['| 符号 | 含义 | 本例取值 |', '| --- | --- | --- |']
    for _, sym, desc, val in hits:
        def esc(x):
            # 转义 markdown 敏感字符：竖线与下划线（CF_i 会被当成斜体）
            return x.replace('|', '\\|').replace('_', '\\_')
        v = val[1:] if val.startswith('为') and len(val) > 1 else val
        table.append('| %s | %s | %s |' % (esc(sym), esc(desc), esc(v)))
    table.append('')

    out = []
    for idx, raw in enumerate(mid):
        if idx == first:
            out.extend(table)
        if idx in hit_idx:
            continue
        out.append(raw)
    return '\n'.join(head + out + tail)


def add_pitfalls(md, rows):
    if '常见误区' in md:
        return md
    block = ['', '## 常见误区', '',
             '| 容易误解的地方 | 实际口径 |', '| --- | --- |']
    for a, b in rows:
        block.append('| %s | %s |' % (a, b.replace('|', '\\|')))
    block.append('')
    return md.rstrip() + '\n' + '\n'.join(block)


def renumber(md):
    n = 0
    out = []
    for ln in md.split('\n'):
        m = re.match(r'^(##)\s+[%s]+、(.*)$' % CN, ln)
        if m:
            n += 1
            out.append('## %s、%s' % (CN[n - 1] if n <= 10 else n, m.group(2)))
        else:
            out.append(ln)
    return '\n'.join(out)


def main():
    for p in sorted(glob.glob(BASE + '/*/*.md')):
        rel = os.path.relpath(p, BASE).replace('\\', '/')
        rel = rel[:-3] if rel.endswith('.md') else rel
        md = open(p, encoding='utf-8').read()
        md = symbol_section_to_table(md)
        if rel in PITFALLS:
            md = add_pitfalls(md, PITFALLS[rel])
        md = renumber(md)
        md = re.sub(r'\n{3,}', '\n\n', md).strip() + '\n'
        open(p, 'w', encoding='utf-8').write(md)
        print('%-26s 符号表:%d  误区:%s  %5d 字符'
              % (rel, md.count('| 符号 | 含义 |'),
                 'Y' if '常见误区' in md else '-', len(md)))


if __name__ == '__main__':
    main()

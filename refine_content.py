# -*- coding: utf-8 -*-
"""
导语改写 + 框架图注入
=================================================================
1. 导语去掉「一句话 / 为什么需要它 / 怎么做的」这类标签式表达，
   改为连贯的专业叙述（像人写的，不像模板填的）
2. 每篇注入一张逻辑链路图（纯 HTML + CSS），放在导语之后
"""
import os
import re
import glob

BASE = os.path.dirname(os.path.abspath(__file__)) + '/content'
CN = '一二三四五六七八九十'

# ── 导语：连贯叙述，不用小标题 ──
INTRO = {
    'curve/bootstrapping': (
        '拔靴要解决的是「看得见的收益率」与「用得上的贴现率」之间的缺口。'
        '市场上直接报出来的是附息债券的到期收益率，它把各期现金流混在一起，'
        '不能直接拿来贴现；估值真正需要的是零息利率。'
        '办法是从最短期限起步，假定前面各期的即期利率都已知，'
        '令按这些利率贴现出的债券现值等于面值，解出这一期唯一的未知数，'
        '再往前推一期。逐期递推下去，就还原出完整的即期利率曲线。'
    ),
    'bond/bond-fixed': (
        '固息债估值本身并不复杂：把未来每笔票息和本金按对应的零息利率贴现回来、加总即可。'
        '真正需要处理的是「用哪条曲线贴现」——中债给出的是市场价格，模型算出的是理论价格，'
        '两者的差需要一个校正量来消化，这就是市场校正利差。'
        '先把这个利差解出来，后续的估值与风险指标都建立在同一条校正后的曲线上。'
        '风险指标分三个口径：整条无风险曲线平移、单点平移市场报价后重新拔靴、'
        '以及只平移利差本身，三者度量的风险来源完全不同，不能相互替代。'
    ),
    'bond/bond-floating': (
        '浮息债与固息债共用同一套定价框架，差异只有两处：票息怎么确定，风险有几个维度。'
        '已定盘的计息区间直接采用定盘利率，未定盘的区间则需要用远期利率曲线预估，'
        '两者不能混用。风险维度之所以从一个变成两个，是因为浮息债同时受参考利率曲线'
        '与贴现曲线的影响，因此基点价值要按两条曲线分别计量，不能简单相加。'
    ),
    'bond/bond-option': (
        '含权债比普通债券多出来的工作，是确定这张券「究竟按哪一天到期」。'
        '发行人可赎回的债券可能被提前赎回，也可能一直持有到期，'
        '系统依据行权设定（推荐价、到期价、行权价）取用对应的中债估值，'
        '一旦判定为假设行权，就把行权日当作到期日，现金流只计算到那一天。'
        '这一步确定之后，后续估值与普通债券完全一致。'
        '需要留意的是，原始到期日在假设行权的场景下并不参与计算，'
        '看到一张长期限债券只生成几期现金流，并不是计算有误。'
    ),
    'irs/irs-valuation': (
        '利率互换的估值就是固定端现值与浮动端现值之差，'
        '两端的区别只在于现金流如何确定：固定端每期票息已知，直接贴现求和；'
        '浮动端已定盘的区间用定盘利率，未定盘区间用远期利率推算后再贴现。'
        '风险计量采用中心差分——把曲线平移正负一个基点，各自重算一次现值，取差值的一半。'
        '之所以不用解析求导，是因为现金流时点、计息天数都会随曲线变动，'
        '解析式容易写错，数值差分更稳妥。'
    ),
    'fwd/bond-forward': (
        '债券远期是先约定价格、到期再交割的交易，它的价值不来自标的债券本身，'
        '而来自从今天到交割日这段时间里标的债券的价格变化与约定交割价之间的差额。'
        'Murex 采用现金持有法定价：把标的债券的当前全价按资金成本复利至交割日，'
        '得到届时的债券价值，与约定交割价比较后，再把差额折现回估值日，即为合约净现值。'
        '这条链路上三条曲线各司其职——债券曲线计算当前全价、'
        '远期利率曲线计算复利因子、无风险曲线负责折现，不能相互替代。'
    ),
    'hedge/hedge-valuation': (
        '套期估值要做的是把被套期债券中的信用风险剥离掉，'
        '得到一张只含利率风险的虚拟券，这样它才能与纯利率工具放在同一个尺度上比较。'
        '具体做法是先算出利率互换浮动端的现值，再反解「虚拟券票面利率取多少，'
        '才能使它的现值正好等于这个金额」，解出的差额即为信用点差。'
        '此后被套期项目以虚拟券的身份参与估值：票面等于原始票面减去信用点差，'
        '到期日调整为与互换一致，贴现使用互换的曲线而非中债曲线。'
    ),
}

# ── 框架图：链路式（3-5 步） ──
FLOW = {
    'curve/bootstrapping': [
        ('市场报价', '附息债券到期收益率'),
        ('逐期递推', '每期只解一个未知数'),
        ('即期曲线', '用于现金流贴现'),
    ],
    'bond/bond-fixed': [
        ('中债市场价', '外部给定的价格'),
        ('反解校正利差', '令理论价 = 市场价'),
        ('校正后曲线', '用于全部后续计量'),
        ('NPV / DV01 / CS01', '三个口径分别度量'),
    ],
    'bond/bond-floating': [
        ('票息确定', '已定盘用定盘价，未定盘用远期'),
        ('现金流生成', '按计息区间逐期展开'),
        ('两条曲线贴现', '参考利率曲线 + 贴现曲线'),
        ('二维风险', '基点价值按曲线分别计量'),
    ],
    'bond/bond-option': [
        ('行权设定', '推荐价 / 到期价 / 行权价'),
        ('取对应估值', '中债对应价格类型'),
        ('假设行权？', '是则到期日改为行权日'),
        ('按普通债券计量', 'NPV / DV01 / CS01'),
    ],
    'irs/irs-valuation': [
        ('两端现金流', '固定端已知、浮动端按远期推算'),
        ('分别贴现', '同一套曲线'),
        ('相减得 NPV', '固定端 − 浮动端'),
        ('中心差分求 DV01', '曲线平移 ±1bp 重算'),
    ],
    'fwd/bond-forward': [
        ('债券全价 B₀', '估值日标的债券价格'),
        ('复利至交割日', '按远期利率曲线'),
        ('与交割价比较', 'F_T − K'),
        ('折现回估值日', '无风险曲线，得合约 NPV'),
    ],
    'hedge/hedge-valuation': [
        ('互换浮动端现值', '按互换曲线折现'),
        ('反解虚拟券票面', '令两者现值相等'),
        ('剥离信用点差', '原始票面 − 虚拟券票面'),
        ('按虚拟券估值', '沿用互换曲线，非中债曲线'),
    ],
}


def flow_html(steps):
    """生成横向链路图 HTML"""
    parts = []
    for i, (t, d) in enumerate(steps):
        cls = 'node' + (' accent' if i == len(steps) - 1 else '')
        parts.append('<div class="%s"><b>%s</b><span>%s</span></div>' % (cls, t, d))
        if i < len(steps) - 1:
            parts.append('<div class="link"></div>')
    return '<div class="flow">' + ''.join(parts) + '</div>\n'


def renumber(md):
    lines = md.split('\n')
    n = 0
    out = []
    for ln in lines:
        m = re.match(r'^(##)\s+[%s]+、(.*)$' % CN, ln)
        if m:
            n += 1
            out.append('## %s、%s' % (CN[n - 1] if n <= 10 else n, m.group(2)))
        else:
            out.append(ln)
    return '\n'.join(out)


def inject(md, intro, steps):
    """在第一个 ## 之前插入「导语 + 框架图」"""
    i = md.find('\n## ')
    if i < 0:
        return md
    head, tail = md[:i].strip(), md[i:]

    # 已有导语则先剥离（重复运行保持幂等）
    head = re.sub(r'<blockquote>[\s\S]*?</blockquote>', '', head)
    head = re.sub(r'<div class="flow">[\s\S]*?</div>\s*$', '', head)
    head = head.strip()

    block = ''
    if intro:
        block += '<div class="lead-block">%s</div>\n' % intro
    if steps:
        block += flow_html(steps)

    if head:
        return head + '\n\n' + block + '\n' + tail
    return block + '\n' + tail


def main():
    for p in sorted(glob.glob(BASE + '/*/*.md')):
        rel = os.path.relpath(p, BASE).replace('\\', '/')
        rel = rel[:-3] if rel.endswith('.md') else rel
        src = open(p, encoding='utf-8').read()
        md = renumber(src)

        # 去掉旧导语（> 开头的引用块）
        lines = md.split('\n')
        kept, dropping = [], False
        for ln in lines:
            if ln.strip() == '' or ln.lstrip().startswith('>'):
                if ln.lstrip().startswith('>'):
                    dropping = True
                    continue
                if dropping:
                    dropping = False
                    continue
            kept.append(ln)
        md = '\n'.join(kept)

        md = inject(md, INTRO.get(rel), FLOW.get(rel))
        md = re.sub(r'\n{3,}', '\n\n', md).strip() + '\n'
        open(p, 'w', encoding='utf-8').write(md)
        print('%-28s %5d 字符  图:%s' % (rel, len(md), 'Y' if rel in FLOW else '-'))


if __name__ == '__main__':
    main()

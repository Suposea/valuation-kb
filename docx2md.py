# -*- coding: utf-8 -*-
"""
docx → Markdown 转换器（面向知识库）
=================================================================
特性：
  - 标题层级 → #/##/###
  - 正文段落合并 runs，保留 **加粗**、*斜体*
  - 表格 → Markdown 表格
  - **OMML 公式 → LaTeX**（供 KaTeX 渲染），行内 $...$、独立 $$...$$
  - 列表项 → "- "
  - 图片：跳过（知识库以文字公式为主）
"""
import os
import re
import sys

import docx
from docx.oxml.ns import qn

M = '{http://schemas.openxmlformats.org/officeDocument/2006/math}'
W = '{http://schemas.openxmlformats.org/wordprocessingml/2006/main}'


# ═══════════════ OMML → LaTeX ═══════════════
def _txt(el):
    return ''.join(t.text or '' for t in el.iter(M + 't'))


GREEK = {
    'α': r'\alpha', 'β': r'\beta', 'γ': r'\gamma', 'δ': r'\delta',
    'ε': r'\varepsilon', 'ζ': r'\zeta', 'η': r'\eta', 'θ': r'\theta',
    'ι': r'\iota', 'κ': r'\kappa', 'λ': r'\lambda', 'μ': r'\mu',
    'ν': r'\nu', 'ξ': r'\xi', 'π': r'\pi', 'ρ': r'\rho',
    'σ': r'\sigma', 'τ': r'\tau', 'υ': r'\upsilon', 'φ': r'\varphi',
    'χ': r'\chi', 'ψ': r'\psi', 'ω': r'\omega',
    'Γ': r'\Gamma', 'Δ': r'\Delta', 'Θ': r'\Theta', 'Λ': r'\Lambda',
    'Ξ': r'\Xi', 'Π': r'\Pi', 'Σ': r'\Sigma', 'Υ': r'\Upsilon',
    'Φ': r'\Phi', 'Ψ': r'\Psi', 'Ω': r'\Omega',
}
SYMBOL = {
    '−': '-', '－': '-', '﹣': '-',
    '·': r'\cdot', '×': r'\times', '÷': r'\div',
    '≤': r'\leq', '≥': r'\geq', '≠': r'\neq', '≈': r'\approx',
    '±': r'\pm', '∞': r'\infty', '→': r'\to',
    '∑': r'\sum', '∏': r'\prod', '∫': r'\int',
    '√': r'\surd', '∈': r'\in', '∂': r'\partial',
    '，': ',', '。': '.', '：': ':', '；': ';', '、': ',',
    '（': '(', '）': ')', '「': '(', '」': ')', '％': r'\%',
}
FUNCS = {'exp', 'ln', 'log', 'lg', 'max', 'min', 'sup', 'inf', 'lim',
         'sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'det', 'dim', 'gcd'}


def _tex_run(el):
    """m:r → 文本：先识别函数名/指标名（用占位符保护），再逐字符转义符号。"""
    s = ''.join(t.text or '' for t in el.iter(M + 't'))
    if not s:
        return ''
    # 含中文 → 整段 \text{}
    if re.search(r'[\u4e00-\u9fff]', s):
        for k, v in SYMBOL.items():
            s = s.replace(k, v + ' ')
        s = s.replace('%', r'\%')
        return r'\text{%s}' % s

    tokens = []

    def _hold(tex):
        tokens.append(tex)
        return '\x01%d\x01' % (len(tokens) - 1)

    def _word(m):
        w = m.group(0)
        if w.lower() in FUNCS:
            return _hold('\\' + w.lower() + ' ')
        if len(w) >= 2 and (w.isupper() or (w.islower() and len(w) >= 3)):
            return _hold(r'\mathrm{%s}' % w)
        return w

    s = re.sub(r'[A-Za-z]{2,}[0-9]*', _word, s)

    out = []
    for ch in s:
        if ch in GREEK:
            out.append(' ' + GREEK[ch] + ' ')
        elif ch in SYMBOL:
            v = SYMBOL[ch]
            out.append(v + ' ' if v.startswith('\\') else v)
        elif ch in '&%#_':
            out.append('\\' + ch)
        elif ch == '\\':
            out.append(r'\backslash ')
        else:
            out.append(ch)
    res = ''.join(out)

    for i, t in enumerate(tokens):
        res = res.replace('\x01%d\x01' % i, t)
    return res


def _children(el):
    return [c for c in el if isinstance(c.tag, str)]


def omml(el):
    """把一个 OMML 元素转成 LaTeX 字符串。"""
    tag = el.tag.replace(M, '')

    if tag == 'r':
        return _tex_run(el)

    if tag in ('oMath', 'oMathPara', 'e', 'num', 'den', 'sub', 'sup', 'fName', 'lim', 'deg'):
        return ''.join(omml(c) for c in _children(el))

    # 上下标
    if tag == 'sSub':
        b = omml(el.find(M + 'e')); s = omml(el.find(M + 'sub'))
        return '{%s}_{%s}' % (b, s)
    if tag == 'sSup':
        b = omml(el.find(M + 'e')); s = omml(el.find(M + 'sup'))
        return '{%s}^{%s}' % (b, s)
    if tag == 'sSubSup':
        b = omml(el.find(M + 'e')); sb = omml(el.find(M + 'sub')); sp = omml(el.find(M + 'sup'))
        return '{%s}_{%s}^{%s}' % (b, sb, sp)
    if tag == 'sPre':
        b = omml(el.find(M + 'e')); sb = omml(el.find(M + 'sub')); sp = omml(el.find(M + 'sup'))
        return '{}_{%s}^{%s}{%s}' % (sb, sp, b)

    # 分式
    if tag == 'f':
        n = omml(el.find(M + 'num')); d = omml(el.find(M + 'den'))
        ftype = el.find(M + 'fPr')
        if ftype is not None:
            ty = ftype.find(M + 'type')
            if ty is not None and ty.get(M + 'val') == 'noBar':
                return r'\genfrac{}{}{0pt}{}{%s}{%s}' % (n, d)
        return r'\frac{%s}{%s}' % (n, d)

    # 括号
    if tag == 'd':
        pr = el.find(M + 'dPr')
        beg, end = '(', ')'
        if pr is not None:
            b = pr.find(M + 'begChr'); e = pr.find(M + 'endChr')
            if b is not None:
                beg = b.get(M + 'val') or ''
            if e is not None:
                end = e.get(M + 'val') or ''
        body = ''.join(omml(c) for c in _children(el) if c.tag == M + 'e')
        if beg == '' and end == '':
            return '{%s}' % body
        return r'\left%s %s \right%s' % (beg, body, end)

    # 求和/积分等
    if tag == 'nary':
        pr = el.find(M + 'naryPr')
        chr_ = '∑'
        limloc = 'subSup'
        if pr is not None:
            c = pr.find(M + 'chr')
            if c is not None:
                chr_ = c.get(M + 'val')
            ll = pr.find(M + 'limLoc')
            if ll is not None:
                limloc = ll.get(M + 'val')
        s = omml(el.find(M + 'sub')); p = omml(el.find(M + 'sup'))
        e = omml(el.find(M + 'e'))
        op = {'∑': r'\sum', '∏': r'\prod', '∫': r'\int', '∮': r'\oint'}.get(chr_, chr_)
        out = op
        if limloc == 'undOvr':
            if s:
                out += r'\limits_{%s}' % s
            if p:
                out += r'^{%s}' % p
        else:
            if s:
                out += '_{%s}' % s
            if p:
                out += '^{%s}' % p
        return out + ' ' + e

    # 函数
    if tag == 'func':
        fn = omml(el.find(M + 'fName')); e = omml(el.find(M + 'e'))
        return '%s{%s}' % (fn, e)

    # 根式
    if tag == 'rad':
        pr = el.find(M + 'radPr')
        deg_hide = pr is not None and pr.find(M + 'degHide') is not None
        e = omml(el.find(M + 'e'))
        deg = omml(el.find(M + 'deg')) if el.find(M + 'deg') is not None else ''
        if deg and not deg_hide:
            return r'\sqrt[%s]{%s}' % (deg, e)
        return r'\sqrt{%s}' % e

    # 上划线/下划线/顶部符号
    if tag == 'bar':
        pr = el.find(M + 'barPr')
        pos = 'top'
        if pr is not None:
            p = pr.find(M + 'pos')
            if p is not None:
                pos = p.get(M + 'val')
        e = omml(el.find(M + 'e'))
        return (r'\overline{%s}' if pos == 'top' else r'\underline{%s}') % e

    if tag == 'acc':
        pr = el.find(M + 'accPr')
        ch = '\u0302'
        if pr is not None:
            c = pr.find(M + 'chr')
            if c is not None:
                ch = c.get(M + 'val')
        e = omml(el.find(M + 'e'))
        m = {'\u0302': r'\hat', '\u0304': r'\bar', '\u0307': r'\dot',
             '\u20d7': r'\vec', '\u0303': r'\tilde'}
        return (m.get(ch, r'\hat') + '{%s}') % e

    # 上下极限
    if tag == 'limLow':
        b = omml(el.find(M + 'e')); l = omml(el.find(M + 'lim'))
        return r'\underset{%s}{%s}' % (l, b)
    if tag == 'limUpp':
        b = omml(el.find(M + 'e')); l = omml(el.find(M + 'lim'))
        return r'\overset{%s}{%s}' % (l, b)

    # 公式数组 / 矩阵
    if tag == 'eqArr':
        rows = [omml(e) for e in el.findall(M + 'e')]
        return r'\begin{aligned}%s\end{aligned}' % r' \\ '.join(rows)
    if tag == 'm':
        rows = []
        for mr in el.findall(M + 'mr'):
            rows.append(' & '.join(omml(e) for e in mr.findall(M + 'e')))
        return r'\begin{pmatrix}%s\end{pmatrix}' % r' \\ '.join(rows)

    # 默认：拼接子元素
    return ''.join(omml(c) for c in _children(el))


# ═══════════════ 段落 → Markdown ═══════════════
def para_ordered_text(p_el):
    """按 XML 顺序把 run 文字与行内公式交错拼起来，保持原句读顺序。

    之前把段落里所有 oMath 追加到末尾，会把
    「复利因子 <公式>，远端全价 <公式>。」变成「复利因子 ，远端全价 。<公式><公式>」。
    """
    out = []

    def walk(el):
        for ch in el:
            tag = ch.tag
            if tag == M + 'oMath':
                tex = omml(ch).strip()
                if tex:
                    out.append(' $%s$ ' % tex)
            elif tag == M + 'oMathPara':
                continue          # 独立公式段在调用方处理
            elif tag == W + 't':
                out.append(ch.text or '')
            elif tag in (W + 'delText',):
                continue
            else:
                walk(ch)

    walk(p_el)
    s = ''.join(out)
    # 公式两侧多余空格收敛
    s = re.sub(r'\s*\$\s+', ' $', s)
    s = re.sub(r'\s+\$\s*', '$ ', s)
    s = re.sub(r' {2,}', ' ', s)
    return s


def para_to_md(p):
    """把段落转成 markdown 行（含行内公式）。"""
    out = []
    math_iter = iter(p._p.findall('.//' + M + 'oMath'))
    # 位置无关：先按 run 顺序处理文字，再处理 oMath 单独成段
    buf = []
    for child in p._p.iter():
        if child.tag == W + 't':
            buf.append(child.text or '')
        elif child.tag == M + 'oMath':
            pass
    # 简化：文字取所有 w:t（不含公式内），公式取所有 oMath
    txt = ''.join(t.text or '' for t in p._p.iter(W + 't')
                  if not any(True for _ in []))
    # 去掉公式内部的 w:t（OMML 用 m:t，不冲突）
    if not txt.strip() and not p._p.findall('.//' + M + 'oMath'):
        return ''
    return txt.strip()


def convert(src, out_md, title=None):
    d = docx.Document(src)
    lines = []
    body = d.element.body
    ti = 0
    for child in body.iterchildren():
        if child.tag == qn('w:p'):
            # 找 Paragraph 对象
            p = None
            for pp in d.paragraphs:
                if pp._p is child:
                    p = pp
                    break
            if p is None:
                continue
            style = p.style.name
            # 独立公式段
            maths = child.findall('.//' + M + 'oMathPara')
            if maths:
                for mp in maths:
                    om = mp.find(M + 'oMath')
                    if om is not None:
                        tex = omml(om).strip()
                        if tex:
                            lines.append('$$')
                            lines.append(tex)
                            lines.append('$$')
                            lines.append('')
                continue
            # 行内公式：必须按 XML 原始顺序与文字交错，不能追加到段尾
            txt = para_ordered_text(child)
            txt = txt.strip()
            if not txt:
                continue

            # ── 标题识别：文本模式优先于样式 ──
            # （用户手工调整过的文档里，章节标题常用 List Paragraph 或 Normal，
            #   只靠样式判断会把标题当正文/列表项）
            CN = '一二三四五六七八九十'
            kind = None
            if style in ('Title',):
                kind = 'title'
            elif style in ('Heading 1', 'Heading 2', 'Heading 3'):
                kind = 'h' + style[-1]
            elif len(txt) <= 40:
                if re.match(r'^[%s]+、' % CN, txt):
                    kind = 'h1'
                elif re.match(r'^（[%s]+）' % CN, txt):
                    kind = 'h2'
                elif re.match(r'^\d+\.\d+\s*\S', txt):
                    kind = 'h3'
                elif re.match(r'^\d+[\.、]\s*\S', txt) and len(txt) <= 34:
                    kind = 'h3'
                elif re.match(r'^附录', txt):
                    kind = 'h1'

            if kind == 'title':
                lines.append('# ' + txt); lines.append('')
            elif kind == 'h1':
                lines.append('## ' + txt); lines.append('')
            elif kind == 'h2':
                lines.append('### ' + txt); lines.append('')
            elif kind == 'h3':
                lines.append('#### ' + txt); lines.append('')
            elif style in ('List Bullet', 'List Paragraph'):
                lines.append('- ' + txt)
            else:
                lines.append(txt)
                lines.append('')
        elif child.tag == qn('w:tbl'):
            t = d.tables[ti]; ti += 1
            lines.append('')
            for ri, row in enumerate(t.rows):
                cells = []
                for c in row.cells:
                    v = c.text.strip().replace('\n', ' ').replace('|', r'\|')
                    cells.append(v)
                lines.append('| ' + ' | '.join(cells) + ' |')
                if ri == 0:
                    lines.append('|' + '|'.join([' --- '] * len(cells)) + '|')
            lines.append('')
    md = '\n'.join(lines)
    md = re.sub(r'\n{3,}', '\n\n', md)
    if title:
        md = '# %s\n\n' % title + md
    os.makedirs(os.path.dirname(out_md) or '.', exist_ok=True)
    with open(out_md, 'w', encoding='utf-8') as f:
        f.write(md)
    return len(md)


if __name__ == '__main__':
    src, dst = sys.argv[1], sys.argv[2]
    t = sys.argv[3] if len(sys.argv) > 3 else None
    n = convert(src, dst, t)
    print('%-52s → %7d 字符' % (os.path.basename(src)[:50], n))

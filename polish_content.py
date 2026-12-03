# -*- coding: utf-8 -*-
"""
知识库内容整修
=================================================================
1. 修 6 个渲染报错的公式（\text{} 里塞了 \cdot / \varphi / _ 等数学命令）
2. 删除/精简「验证结果」类大表（知识库不是验收报告，读者要的是逻辑）
3. 全文小数统一到最多 4 位（极小值用科学计数）
"""
import os
import re
import glob

BASE = os.path.dirname(os.path.abspath(__file__)) + '/content'

# ── 1) 定点修复报错公式 ──
FIXES = [
    # 债券远期 NPV 三段
    (r'\text{现券复利远}\text{端 = L\cdot φ\cdot }\left( {F}_{T} \right)\cdot {\mathrm{DF}}_{3}\left( 0,T \right)',
     r'\text{现券复利远端} = L \cdot \varphi \cdot F_{T} \cdot \mathrm{DF}_{3}(0,T)'),
    (r'\text{债券远期}\text{固定端 = L\cdot φ\cdot }\left( -K \right)\cdot {\mathrm{DF}}_{3}\left( 0,T \right)',
     r'\text{债券远期固定端} = L \cdot \varphi \cdot (-K) \cdot \mathrm{DF}_{3}(0,T)'),
    (r'\mathrm{NPV} = \text{现券复利远}\text{端 + }\text{债券远期}\text{固定端 = L\cdot φ\cdot }\left( {F}_{T} - K \right)\cdot {\mathrm{DF}}_{3}\left( 0,T \right)',
     r'\mathrm{NPV} = L \cdot \varphi \cdot (F_{T} - K) \cdot \mathrm{DF}_{3}(0,T)'),
    # 套期现金流
    (r'\mathrm{CF} = L\text{\cdot 定盘利率\cdot }\frac{ \tau }{365},  \mathrm{DF} = \exp \left( -r\cdot \frac{ \Delta }{365} \right)',
     r'\mathrm{CF} = L \cdot \text{定盘利率} \cdot \frac{\tau}{365} \qquad \mathrm{DF} = \exp\left(-r \cdot \frac{\Delta}{365}\right)'),
    (r'\text{PV_虚拟券 = 6181.769035 + 1384.325611 = 7566.094646}',
     r'\mathrm{PV}_{\text{虚拟券}} = 6181.7690 + 1384.3256 = 7566.0946'),
    (r'\text{PV_IRS浮动端 = 3789.796071 + 3776.298575 = 7566.094646}',
     r'\mathrm{PV}_{\text{IRS浮动端}} = 3789.7961 + 3776.2986 = 7566.0946'),
]

# ── 2) 要整节删除的标题（验收报告口吻，知识库不需要）──
DROP_SECTIONS = [
    '校验结论速览', '验证结果明细', '关键中间结果', '验证结果',
    '后续建议', '说明与边界', '依据文件与底稿清单', '依据文件清单',
    '校验结论', '分段 DV01-zero（按现金流日）', '拔靴结果与验算',
]
# 需要保留但只保留一句话的
KEEP_ONE_LINE = True


def fmt4(v):
    a = abs(v)
    if a == 0:
        return '0'
    if a < 1e-4:
        s = '%.4e' % v
        m, e = s.split('e')
        m = m.rstrip('0').rstrip('.')
        return '%se%d' % (m, int(e))
    s = '%.4f' % v
    if '.' in s:
        s = s.rstrip('0').rstrip('.')
    return s if s not in ('', '-') else '0'


FLOAT_RE = re.compile(r'(?<![\d.])(-?\d+\.\d{5,})(?![\d.])')


def round4(text):
    return FLOAT_RE.sub(lambda m: fmt4(float(m.group(1))), text)


def drop_sections(md):
    """按二级标题整节删除。"""
    lines = md.split('\n')
    out, skipping = [], False
    for ln in lines:
        m = re.match(r'^##\s+(.+?)\s*$', ln)
        if m:
            title = m.group(1)
            skipping = any(k in title for k in DROP_SECTIONS)
            if skipping:
                continue
        if skipping:
            # 遇到下一个同级标题才恢复
            continue
        out.append(ln)
    return '\n'.join(out)


def compact_tables(md):
    """删掉含「✅」的验收型表格（连同其标题行前一句）。"""
    lines = md.split('\n')
    out = []
    i = 0
    while i < len(lines):
        ln = lines[i]
        # 识别表格开始
        if ln.strip().startswith('|') and i + 1 < len(lines) and set(lines[i + 1].replace('|', '').replace(' ', '')) <= set('-: '):
            j = i
            tbl = []
            while j < len(lines) and lines[j].strip().startswith('|'):
                tbl.append(lines[j])
                j += 1
            body = '\n'.join(tbl)
            if '✅' in body:
                i = j
                continue
            out.extend(tbl)
            i = j
            continue
        out.append(ln)
        i += 1
    return '\n'.join(out)


def clean_md(md):
    for a, b in FIXES:
        md = md.replace(a, b)
    md = drop_sections(md)
    md = compact_tables(md)
    md = round4(md)
    # 压缩多余空行
    md = re.sub(r'\n{3,}', '\n\n', md)
    # 清理空的“本例：，”这类残留
    md = re.sub(r'本例：，', '本例：', md)
    md = re.sub(r'([，。、])\s*([，。、])', r'\1', md)
    return md.strip() + '\n'


def main():
    for p in sorted(glob.glob(BASE + '/*/*.md')):
        src = open(p, encoding='utf-8').read()
        new = clean_md(src)
        open(p, 'w', encoding='utf-8').write(new)
        print('%-32s %5d → %5d 字符' % (os.path.relpath(p, BASE), len(src), len(new)))


if __name__ == '__main__':
    main()

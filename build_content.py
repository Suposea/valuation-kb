# -*- coding: utf-8 -*-
"""
按知识库架构批量转换 docx → md
=================================================================
架构（用户定义，可扩展）：
  曲线构建 ├ 债券曲线 / IRS 曲线
  债券     ├ 固息债 / 浮息债 / 含权债
  利率互换
  债券远期
  套期
"""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from docx2md import convert

DEL = r'E:\Comstar\06-项目\46-兴业银行-C102\08-一体化项目\05-估值验证\00-交付文档'
HED = r'E:\Comstar\06-项目\46-兴业银行-C102\08-一体化项目\05-估值验证\04-套期估值验证'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'content')

# (源文件, 目录路径, slug)
JOBS = [
    (os.path.join(DEL, '00-拔靴计算说明-v1.1.docx'), 'curve', 'bootstrapping'),
    (os.path.join(DEL, '01-IRS估值与DV01验证_公式与结论_v3.2.docx'), 'irs', 'irs-valuation'),
    (os.path.join(DEL, '03-债券远期估值验证说明与结论-v1.4.docx'), 'fwd', 'bond-forward'),
    (os.path.join(DEL, '02-债券含权债估值验证说明与结论-v3.2.docx'), 'bond', 'bond-option'),
    (os.path.join(HED, '04-套期估值验证说明与结论-v1.1.docx'), 'hedge', 'hedge-valuation'),
]


def clean(md, drop_titles=()):
    """去掉文档自带的大标题行（知识库有独立标题）"""
    lines = md.split('\n')
    out = []
    removed = 0
    for ln in lines:
        s = ln.strip()
        if s.startswith('# ') and removed < 3 and (
                not out or all(x.strip() == '' for x in out)) or \
                (s.startswith('# ') and s.lstrip('# ').strip() in drop_titles):
            removed += 1
            continue
        out.append(ln)
    return '\n'.join(out)


def split_fixed_float(md):
    """把固息债文档拆成 固息债 / 浮息债 两篇"""
    # 找 "## 六、浮息债..." 或 "## 六、" 开头且含"浮息"
    lines = md.split('\n')
    idx = None
    for i, ln in enumerate(lines):
        if re.match(r'^##\s*六、', ln) and '浮息' in ln:
            idx = i
            break
    if idx is None:
        return md, None
    fixed = '\n'.join(lines[:idx])
    floating = '\n'.join(lines[idx:])
    # 浮息页把"六、"提升为一级
    floating = re.sub(r'^##\s*六、', '## ', floating, count=1)
    return fixed, floating


def main():
    for src, cat, slug in JOBS:
        if not os.path.exists(src):
            print('缺失:', src)
            continue
        d = os.path.join(OUT, cat)
        os.makedirs(d, exist_ok=True)
        dst = os.path.join(d, slug + '.md')
        convert(src, dst, title=None)
        md = open(dst, encoding='utf-8').read()
        md = clean(md, drop_titles=('债券估值验证说明与结论', '债券远期与含权债估值验证说明与结论'))
        open(dst, 'w', encoding='utf-8').write(md)
        print('%-14s %-18s %6d 字符' % (cat, slug, len(md)))

    # 固息债 → 拆两篇
    src = os.path.join(DEL, '02-债券估值与DV01验证_公式与结论_v1.6.docx')
    if os.path.exists(src):
        d = os.path.join(OUT, 'bond')
        os.makedirs(d, exist_ok=True)
        tmp = os.path.join(d, '_fixed_raw.md')
        convert(src, tmp, title=None)
        md = open(tmp, encoding='utf-8').read()
        md = clean(md, drop_titles=('债券估值验证说明与结论',))
        fixed, floating = split_fixed_float(md)
        open(os.path.join(d, 'bond-fixed.md'), 'w', encoding='utf-8').write(fixed)
        print('bond           bond-fixed        %6d 字符' % len(fixed))
        if floating:
            open(os.path.join(d, 'bond-floating.md'), 'w', encoding='utf-8').write(floating)
            print('bond           bond-floating     %6d 字符' % len(floating))
        os.remove(tmp)


if __name__ == '__main__':
    main()

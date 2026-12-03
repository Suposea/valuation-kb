# -*- coding: utf-8 -*-
"""
全局一致性优化
=================================================================
1. 清理重复的 lead-block / flow（bond-floating 残留）
2. 删除验收口吻章节（校验结论 / 验证结论 / 验证范围 / Excel 回顾）
3. 章节名去数量词、去冒号长标题
4. 「符号约定」统一为第一章
5. 章节重新编号
"""
import os
import re
import glob
import io

BASE = os.path.dirname(os.path.abspath(__file__)) + '/content'
CN = '一二三四五六七八九十'

DROP = {
    'bond/bond-option': ['验证结论', '验证范围与说明'],
    'bond/bond-floating': ['校验结论', '案例要素'],
    'irs/irs-valuation': ['Excel 计算方法回顾'],
}

RENAME = {
    '与固息债的同构关系：Spread 反算逻辑完全一致': '与固息债的关系',
    '核心公式：三步定价': '核心公式：三步定价',
    '核心公式：风险计量的二维拆分': '风险计量：二维拆分',
    '六个理论公式': '核心公式',
    '分段 DV01（Key Rate DV01，按曲线期限点平移）': '分段 DV01',
    '风险指标验证方法': '风险计量',
    '小结': '方法要点',
}


def drop_dup_blocks(md):
    """删除第二个及以后出现的 lead-block / flow"""
    for cls in ('lead-block', 'flow'):
        pat = r'<div class="%s">[\s\S]*?</div>' % cls
        found = list(re.finditer(pat, md))
        if len(found) > 1:
            # 保留第一个，删掉其余
            for m in reversed(found[1:]):
                md = md[:m.start()] + md[m.end():]
    return md


def drop_sections(md, keys):
    lines = md.split('\n')
    out, skip = [], False
    for ln in lines:
        m = re.match(r'^##\s+(.+?)\s*$', ln)
        if m:
            title = m.group(1)
            skip = any(k in title for k in keys)
            if skip:
                continue
        if skip:
            continue
        out.append(ln)
    return '\n'.join(out)


def rename_sections(md):
    for a, b in RENAME.items():
        md = re.sub('^(##\\s+[' + CN + ']+、)' + re.escape(a) + '\\s*$',
                    lambda m: m.group(1) + b, md, flags=re.M)
    return md


def move_symbol_first(md):
    """把「符号约定」整节移到第一个章节位置"""
    m = re.search(r'(##\s+[%s]+、符号[^\n]*\n[\s\S]*?)(?=\n##\s|$)' % CN, md)
    if not m:
        return md
    sec = m.group(1).rstrip() + '\n'
    md = md[:m.start()] + md[m.end():]
    # 找第一个 ## 章节
    i = md.find('\n## ')
    if i < 0:
        return md
    return md[:i + 1] + sec + '\n' + md[i + 1:]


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
        md = io.open(p, encoding='utf-8').read()
        before = len(re.findall(r'^## ', md, re.M))

        md = drop_dup_blocks(md)
        if rel in DROP:
            md = drop_sections(md, DROP[rel])
        md = rename_sections(md)
        # 符号约定提前（仅对非第一章的情况）
        first = re.search(r'##\s+[%s]+、(.+)' % CN, md)
        if first and '符号' not in first.group(1):
            md = move_symbol_first(md)
        md = renumber(md)
        md = re.sub(r'\n{3,}', '\n\n', md).strip() + '\n'

        io.open(p, 'w', encoding='utf-8').write(md)
        after = len(re.findall(r'^## ', md, re.M))
        print('%-26s 章节 %d→%d' % (rel, before, after))


if __name__ == '__main__':
    main()

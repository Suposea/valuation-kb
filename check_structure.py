# -*- coding: utf-8 -*-
"""内容结构校验：任何块级 div 嵌套错误 / 表格列数不一致 / 标题缺空行，一律报错。
   教训：用非贪婪正则 <div class="x">[\s\S]*?</div> 抓块，遇到内部嵌套 div 会截断，
   导致后续内容被吞进该块，渲染时布局崩坏。必须用标签配平法定位块边界。"""
import glob, re, sys

def balance_end(s, start):
    depth = 0; j = start
    while j < len(s):
        if s.startswith('<div', j):
            depth += 1; j += 4
        elif s.startswith('</div>', j):
            depth -= 1; j += 6
            if depth == 0:
                return j
        else:
            j += 1
    return -1

bad = 0
for p in sorted(glob.glob('content/*/*.md')):
    s = open(p, encoding='utf-8').read()
    name = p.split('/')[-1]

    # ① div 总数配平
    if s.count('<div') != s.count('</div>'):
        print('✗ %s: div 不配平 %d/%d' % (name, s.count('<div'), s.count('</div>'))); bad += 1

    # ② flow 必须配平且节点 >= 3
    i = s.find('<div class="flow">')
    if i >= 0:
        end = balance_end(s, i)
        if end < 0:
            print('✗ %s: flow 未闭合' % name); bad += 1
        elif s[i:end].count('class="node') < 3:
            print('✗ %s: flow 节点不足' % name); bad += 1
        else:
            # ③ 时间轴不得落在 flow 内部
            cf = s.find('class="cf-timeline"')
            if 0 < cf < end:
                print('✗ %s: 时间轴嵌在 flow 内部' % name); bad += 1

    # ④ 标题前必须有空行
    lines = s.split('\n')
    for k, ln in enumerate(lines):
        if re.match(r'^#{2,5}\s', ln) and k > 0 and lines[k-1].strip():
            print('✗ %s: 第 %d 行标题前缺空行' % (name, k + 1)); bad += 1

    # ⑤ 表格列数一致
    for block in re.findall(r'(?:^\|[^\n]*\|[ \t]*$(?:\n|$))+', s, re.M):
        rows = [l for l in block.strip().split('\n') if l.strip()]
        cols = {len(r.split('|')) - 2 for r in rows}
        if len(cols) > 1:
            print('✗ %s: 表格列数不一致 %s' % (name, cols)); bad += 1

    # ⑥ 单一 lead / case / flow / timeline
    for cls in ('lead-block', 'case-box', 'flow', 'cf-timeline'):
        c = s.count('class="%s"' % cls)
        if c != 1:
            print('✗ %s: %s 出现 %d 次' % (name, cls, c)); bad += 1

print('---')
print('✅ 结构校验全部通过' if bad == 0 else '发现 %d 处问题' % bad)
sys.exit(1 if bad else 0)

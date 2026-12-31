/* ==================================================================
   估值知识库 · 前端逻辑
   - hash 路由：#/ 首页，#/<group>/<slug> 文章
   - 目录由 catalog.js 驱动，新增品种无需改这里
   - 公式：markdown 中的 $$...$$ / $...$ 交给 KaTeX
   - AI：直连 DashScope 或自建代理，配置存 localStorage
   ================================================================== */

const $  = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

const ICONS = {
  trend: '<svg viewBox="0 0 24 24"><path d="M3 17l5-5 4 3 6-7"/><path d="M14 8h5v5"/></svg>',
  bond:  '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M8 15h5"/></svg>',
  swap:  '<svg viewBox="0 0 24 24"><path d="M4 8h13l-3-3M20 16H7l3 3"/></svg>',
  forward: '<svg viewBox="0 0 24 24"><path d="M4 16l6-6 4 3 6-7"/><circle cx="20" cy="6" r="1.6"/></svg>',
  hedge: '<svg viewBox="0 0 24 24"><path d="M12 3v18M5 8h14M7 8v9M17 8v9"/></svg>'
};

/* ───────── 目录索引 ───────── */
const INDEX = [];
CATALOG.forEach(g => g.items.forEach(it => INDEX.push({
  ...it, group: g.id, groupTitle: g.title, icon: g.icon
})));
const TOTAL = INDEX.length;

/* ───────── KaTeX 按需加载（首页无公式，不必付 271KB 代价） ───────── */
let katexReady = null;
function ensureKatex() {
  if (window.katex) return Promise.resolve();
  if (katexReady) return katexReady;
  const q = window.__SC || '';
  katexReady = new Promise((resolve) => {
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = 'assets/vendor/katex/katex.min.css' + q;
    document.head.appendChild(l);
    const sc = document.createElement('script');
    sc.src = 'assets/vendor/katex/katex.min.js' + q;
    sc.onload = sc.onerror = () => resolve();
    document.body.appendChild(sc);
  });
  return katexReady;
}

/* ───────── KaTeX 公式渲染 ───────── */
function renderMarkdown(md) {
  const blocks = [];
  const inlines = [];

  // ① 先抽出独立公式
  md = md.replace(/\$\$([\s\S]+?)\$\$/g, (_, tex) => {
    blocks.push(tex.trim());
    return `\n\n@@MATHBLOCK${blocks.length - 1}@@\n\n`;
  });
  // ② 再抽出行内公式
  md = md.replace(/\$([^$\n]+?)\$/g, (_, tex) => {
    inlines.push(tex.trim());
    return `@@MATHINL${inlines.length - 1}@@`;
  });

  let html = marked.parse(md, { breaks: false, gfm: true });

  // ③ 还原
  html = html.replace(/@@MATHBLOCK(\d+)@@/g, (_, i) => {
    try {
      return katex.renderToString(blocks[+i], { displayMode: true, throwOnError: false, strict: false });
    } catch (e) { return `<pre class="tex-fallback">${escapeHtml(blocks[+i])}</pre>`; }
  });
  html = html.replace(/@@MATHINL(\d+)@@/g, (_, i) => {
    try {
      return katex.renderToString(inlines[+i], { displayMode: false, throwOnError: false, strict: false });
    } catch (e) { return `<code>${escapeHtml(inlines[+i])}</code>`; }
  });
  return html;
}

const escapeHtml = s => String(s).replace(/[&<>"]/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ───────── 侧栏 ───────── */
function buildNav() {
  const nav = $('#nav');
  nav.innerHTML = '';
  CATALOG.forEach(g => {
    const wrap = document.createElement('div');
    wrap.className = 'nav-group';
    wrap.dataset.group = g.id;
    wrap.innerHTML = `
      <button class="nav-group-head">
        <span class="g-ico">${ICONS[g.icon] || ICONS.bond}</span>
        <span>${g.title}</span>
        <span class="cnt">${g.items.length}</span>
        <svg class="caret" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>
      </button>
      <div class="nav-items"></div>`;
    const items = $('.nav-items', wrap);
    g.items.forEach(it => {
      const a = document.createElement('a');
      a.className = 'nav-item';
      a.href = `#/${it.slug}`;
      a.dataset.slug = it.slug;
      a.innerHTML = `${it.title}<span class="sub">${it.sub || ''}</span>`;
      items.appendChild(a);
    });
    $('.nav-group-head', wrap).addEventListener('click', () =>
      wrap.classList.toggle('collapsed'));
    nav.appendChild(wrap);
  });
  $('#docCount').textContent = `${TOTAL} 篇文档 · ${CATALOG.length} 个分类`;
}

function markActive(slug) {
  $$('.nav-item').forEach(a => a.classList.toggle('active', a.dataset.slug === slug));
  if (!slug) return;
  const active = $(`.nav-item[data-slug="${slug}"]`);
  if (active) {
    const grp = active.closest('.nav-group');
    grp.classList.remove('collapsed');
    active.scrollIntoView({ block: 'nearest' });
  }
}

/* ───────── 首页 ───────── */
function renderHome() {
  markActive(null);
  const toc = $('#docToc');
  if (toc) toc.style.display = 'none';
  const cards = CATALOG.map(g => `
    <a class="card" href="#/${g.items[0].slug}">
      <span class="ico">${ICONS[g.icon] || ICONS.bond}</span>
      <h3>${g.title}</h3>
      <p>${g.items.length} 篇 · ${g.en || ''}</p>
      <div class="tags">${g.items.map(i => `<i>${i.title}</i>`).join('')}</div>
    </a>`).join('');

  $('#doc').innerHTML = `
    <div class="hero">
      <span class="hero-kicker">VALUATION KNOWLEDGE BASE</span>
      <h1>${SITE.title}</h1>
      <p class="lead">${SITE.subtitle}。系统梳理曲线构建、债券、利率互换、债券远期与套期的估值方法与风险计量口径，
      每一篇都以「方法论 → 核心公式 → 案例复算 → 验证结论」的顺序展开，便于查阅与教学。</p>
      <div class="stats">
        <div class="stat"><b>${TOTAL}</b><span>篇方法学文档</span></div>
        <div class="stat"><b>${CATALOG.length}</b><span>个品种分类</span></div>
        <div class="stat"><b>${typeof VERIFICATION_TOTAL === 'number' ? VERIFICATION_TOTAL : '逐篇'}</b><span>${typeof VERIFICATION_TOTAL === 'number' ? '项验证通过' : '案例复算 · 对照系统输出'}</span></div>
      </div>
    </div>
    <h2>按分类浏览</h2>
    <div class="cards">${cards}</div>`;

  $('#docFoot').innerHTML = '';
  document.title = `${SITE.title} · ${SITE.subtitle}`;
}

/* ───────── 文章 ───────── */
async function renderDoc(slug) {
  const meta = INDEX.find(i => i.slug === slug);
  if (!meta) { location.hash = '#/'; return; }

  markActive(slug);
  $('#doc').innerHTML = `<p style="color:var(--ink-3)">加载中…</p>`;

  try {
    const q = (window.__SC || '') + (window.__SC ? '&' : '?');
    const res = await fetch(`content/${slug}.md${q}t=${Date.now()}`);
    if (!res.ok) throw new Error(res.status);
    let md = await res.text();

    // 去掉首个 H1（用统一标题替代表达）
    md = md.replace(/^#\s+.*\n+/, '');

    // 公式库按需加载：等它就绪再渲染，避免公式退化
    await ensureKatex();

    // 元信息块（.doc-meta）现在由内容侧直接控制，这里只做渲染
    const body = renderMarkdown(md);

    $('#doc').innerHTML = `
      <div class="hero" style="margin-bottom:18px">
        <span class="hero-kicker">${meta.groupTitle}</span>
        <h1>${meta.title}</h1>
        ${meta.desc ? `<p class="lead" style="font-size:14px;margin:0">${meta.desc}</p>` : ''}
      </div>
      <div class="doc-body">${body}</div>`;

    // 现金流时间轴
    if (typeof renderAllTimelines === 'function') renderAllTimelines();

    // 目录内锚点 + 右侧文内大纲
    const heads = $$('.doc-body h2, .doc-body h3');
    heads.forEach((h, i) => { h.id = 'sec' + i; });
    buildTOC(heads);

    // 笔记 / 备注
    mountNotes(slug);

    // 上下篇
    const idx = INDEX.findIndex(i => i.slug === slug);
    const prev = INDEX[idx - 1], next = INDEX[idx + 1];
    $('#docFoot').innerHTML = `
      ${prev ? `<a class="foot-link" href="#/${prev.slug}">
        <span class="lbl">← 上一篇</span><span class="ttl">${prev.title}</span></a>` : '<span style="flex:1"></span>'}
      ${next ? `<a class="foot-link next" href="#/${next.slug}">
        <span class="lbl">下一篇 →</span><span class="ttl">${next.title}</span></a>` : '<span style="flex:1"></span>'}`;

    document.title = `${meta.title} · ${SITE.title}`;
    window.__currentDoc = { meta, md };
    window.__aiHistory = [];          // 换文档清空对话上下文
    resetAIEmpty();
    window.scrollTo({ top: 0, behavior: 'instant' });
    $('.main').scrollTop = 0;

    // 从搜索结果进入：定位到命中内容所在小节
    if (window.__pendingSec != null) {
      const secEl = document.getElementById('sec' + window.__pendingSec);
      window.__pendingSec = null;
      if (secEl) {
        const y = secEl.getBoundingClientRect().top + window.scrollY - 80;
        window.scrollTo({ top: y, behavior: 'smooth' });
      }
    }
  } catch (e) {
    $('#doc').innerHTML = `<p style="color:var(--accent)">内容加载失败：${e.message}</p>`;
  }
}

/* ───────── 文内大纲 ───────── */
function buildTOC(heads) {
  let el = $('#docToc');
  if (!el) {
    el = document.createElement('nav');
    el.className = 'doc-toc';
    el.id = 'docToc';
    el.innerHTML = '<div class="toc-title">On this page</div>';
    document.body.appendChild(el);
  }
  el.querySelectorAll('a').forEach(a => a.remove());
  if (!heads.length) { el.style.display = 'none'; return; }
  el.style.display = '';

  heads.forEach(h => {
    const a = document.createElement('a');
    a.href = '#' + h.id;
    a.textContent = h.textContent;
    if (h.tagName === 'H3') a.className = 'lv3';
    a.addEventListener('click', e => {
      e.preventDefault();
      const y = h.getBoundingClientRect().top + window.scrollY - 80;
      window.scrollTo({ top: y, behavior: 'smooth' });
    });
    el.appendChild(a);
  });

  // 滚动高亮
  if (window.__tocScroll) window.removeEventListener('scroll', window.__tocScroll);
  window.__tocScroll = () => {
    let cur = null;
    heads.forEach(h => {
      if (h.getBoundingClientRect().top < 140) cur = h.id;
    });
    el.querySelectorAll('a').forEach(a => {
      a.classList.toggle('active', a.getAttribute('href') === '#' + cur);
    });
  };
  window.addEventListener('scroll', window.__tocScroll, { passive: true });
  window.__tocScroll();
}

/* ───────── 路由 ───────── */
function route() {
  const hash = location.hash.replace(/^#\/?/, '');
  if (!hash) { renderHome(); closeSidebar(); return; }
  renderDoc(decodeURIComponent(hash));
  closeSidebar();
}

/* ───────── 全文索引（启动后异步构建，用于搜索） ───────── */
let FULLTEXT = [];

function mdToPlain(md) {
  return md
    .replace(/<[^>]+>/g, ' ')                     // HTML 标签（框架图 / 案例要素）
    .replace(/\$\$([\s\S]*?)\$\$/g, ' $1 ')       // 独立公式：保留公式内容
    .replace(/\$([^$\n]+?)\$/g, ' $1 ')           // 行内公式：保留公式内容
    .replace(/^#{1,6}\s*/gm, ' ')                // 标题符号
    .replace(/[>*`|]/g, ' ')
    .replace(/\\_/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
}

/* 按 h2/h3 切分正文：headingIndex 与渲染后 h2/h3 的 sec 序号一一对应，用于搜索命中后定位小节 */
function splitSections(md) {
  const sections = [];
  let buf = [], idx = -1;
  const flush = () => {
    if (!buf.length) return;
    const plain = mdToPlain(buf.join('\n'));
    if (plain) sections.push({ plain, headingIndex: idx });
    buf = [];
  };
  md.split(/\r?\n/).forEach(line => {
    if (/^#{2,3}\s+/.test(line)) {
      flush();
      idx += 1;
    }
    buf.push(line);
  });
  flush();
  return sections;
}

async function buildFulltext() {
  const qs = window.__SC || '';
  const sep = qs ? '&' : '?';
  const out = [];
  for (const it of INDEX) {
    try {
      const r = await fetch(`content/${it.slug}.md${qs}${sep}t=${Date.now()}`);
      const md = await r.text();
      out.push({ ...it, plain: mdToPlain(md), sections: splitSections(md) });
    } catch (e) {
      out.push({ ...it, plain: '', sections: [] });
    }
  }
  FULLTEXT = out;
}

/* ───────── 搜索 ───────── */
function doSearch(raw) {
  const q = raw.trim();
  if (!q) { route(); return; }
  const lower = q.toLowerCase();

  const pool = FULLTEXT.length ? FULLTEXT : INDEX;
  const hits = [];
  for (const it of pool) {
    const meta = [it.title, it.sub, it.desc, (it.tags || []).join(' ')]
      .filter(Boolean).join(' ').toLowerCase();
    const body = (it.plain || '').toLowerCase();
    const inMeta = meta.includes(lower);
    const pos = body.indexOf(lower);
    if (!inMeta && pos < 0) continue;

    let snippet = it.desc || '';
    let sec = -1;
    if (pos >= 0) {
      const s = Math.max(0, pos - 36);
      snippet = (s > 0 ? '…' : '') +
        (it.plain || '').slice(s, pos + 90).trim() + '…';
      const hitSec = (it.sections || []).find(x => x.plain.toLowerCase().includes(lower));
      if (hitSec) sec = hitSec.headingIndex;
    }
    hits.push({ ...it, snippet, score: inMeta ? 2 : 1, pos, sec });
  }
  hits.sort((a, b) => b.score - a.score || (a.pos - b.pos));

  markActive(null);
  const hl = s => escapeHtml(s || '').replace(
    new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi'),
    '<mark>$1</mark>');

  if (!hits.length) {
    $('#doc').innerHTML = `
      <div class="hero"><span class="hero-kicker">搜索</span><h1>${escapeHtml(q)}</h1>
      <p class="lead">未找到相关内容。可尝试更短的关键词，例如「DV01」「信用点差」「行权」。</p></div>
      <p style="color:var(--ink-3);font-size:13px">当前索引：${pool.length} 篇文档${FULLTEXT.length ? '（含正文）' : '（仅标题，正文索引仍在加载）'}</p>`;
    $('#docFoot').innerHTML = '';
    return;
  }

  $('#doc').innerHTML = `
    <div class="hero" style="margin-bottom:6px">
      <span class="hero-kicker">搜索结果</span>
      <h1>${escapeHtml(q)}</h1>
      <p class="lead" style="font-size:13.5px;margin:0">共 ${hits.length} 篇文档命中${
        FULLTEXT.length ? '' : '　<span style="color:var(--accent)">（正文索引加载中，当前仅匹配标题）</span>'}</p>
    </div>
    <div class="sr-list">
      ${hits.map(i => `
        <a class="sr-item" href="#/${i.slug}" data-slug="${i.slug}" data-sec="${i.sec}">
          <div class="sr-crumb">${i.groupTitle}</div>
          <div class="t">${hl(i.title)}</div>
          <div class="d">${hl(i.snippet)}</div>
        </a>`).join('')}
    </div>`;
  $('#docFoot').innerHTML = '';
}

/* ───────── 主题 ───────── */
function initTheme() {
  const saved = localStorage.getItem('kb-theme') || 'light';
  document.documentElement.dataset.theme = saved;
  $('#themeBtn').addEventListener('click', () => {
    const cur = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = cur;
    localStorage.setItem('kb-theme', cur);
  });
}

/* ───────── 移动端侧栏 ───────── */
const openSidebar = () => { $('#sidebar').classList.add('open'); $('#scrim').classList.add('show'); };
const closeSidebar = () => { $('#sidebar').classList.remove('open'); $('#scrim').classList.remove('show'); };

/* ═════════ AI 面板 ═════════ */
const AI = {
  mode: 'cloud',
  key: '',
  url: '',
  model: 'qwen-plus',
  system: `你是一体化系统估值方法学的专家助手。回答要准确、简洁，优先使用当前文档中的口径与术语。
涉及公式时用 $$...$$（独立）或 $...$（行内）的 LaTeX 写法。不确定的内容要明确说明，不要编造。`
};

function loadAIConfig() {
  try {
    const c = JSON.parse(localStorage.getItem('kb-ai') || '{}');
    Object.assign(AI, c);
  } catch (e) {}
  $('#cfgMode').value = AI.mode;
  $('#cfgKey').value = AI.key || '';
  $('#cfgUrl').value = AI.url || '';
  $('#cfgModel').value = AI.model || 'qwen-plus';
  syncCfgRows();
}

function syncCfgRows() {
  const m = $('#cfgMode').value;
  $('#rowKey').hidden = m !== 'direct';
  $('#rowUrl').hidden = m !== 'proxy';
}

function toggleAI(force) {
  const panel = $('#aiPanel');
  const open = force !== undefined ? force : !panel.classList.contains('open');
  panel.classList.toggle('open', open);
  document.body.classList.toggle('ai-open', open);
  $('#aiToggle').classList.toggle('on', open);
  if (open) setTimeout(() => $('#aiInput').focus(), 260);
}

function resetAIEmpty() {
  $('#aiBody').innerHTML = `
    <div class="ai-empty" id="aiEmpty">
      <div class="ai-empty-ico">
        <svg viewBox="0 0 24 24" fill="none"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"
          stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>
      </div>
      <p>关于当前文档的任何问题，可以问我</p>
      <div class="ai-suggests">
        <button class="chip">这篇的核心公式是什么？</button>
        <button class="chip">DV01 的算法口径是怎样的？</button>
        <button class="chip">用一句话解释市场校正 Spread</button>
      </div>
    </div>`;
  bindChips();

  // 空闲时构建全文索引（不阻塞首屏）
  if ('requestIdleCallback' in window) {
    requestIdleCallback(buildFulltext, { timeout: 2500 });
  } else {
    setTimeout(buildFulltext, 800);
  }
}

function bindChips() {
  $$('.chip').forEach(c => c.addEventListener('click', () => {
    $('#aiInput').value = c.textContent;
    $('#aiForm').dispatchEvent(new Event('submit', { cancelable: true }));
  }));
}

function addMsg(role, text, typing = false) {
  const empty = $('#aiEmpty');
  if (empty) empty.remove();
  const wrap = document.createElement('div');
  wrap.className = `msg ${role}${typing ? ' typing' : ''}`;
  wrap.innerHTML = `<span class="who">${role === 'user' ? '我' : 'AI'}</span>
    <div class="bubble">${role === 'bot' ? renderMarkdown(text || '') : escapeHtml(text)}</div>`;
  $('#aiBody').appendChild(wrap);
  $('#aiBody').scrollTop = $('#aiBody').scrollHeight;
  return wrap;
}

/* 云函数代理端点：API Key 存在服务端，前端不接触任何密钥 */
const KB_AI_ENDPOINT = 'https://supoman-d9g2fbeci8965fd08-1457021100.ap-shanghai.app.tcloudbase.com/kbai';

async function askAI(q) {
  if (!q.trim()) return;

  addMsg('user', q);
  const typing = addMsg('bot', '', true);
  $('#aiSend').disabled = true;

  const doc = window.__currentDoc;
  const ctx = doc
    ? `以下是知识库当前文档，请仅依据其中内容回答；文档未覆盖的部分请明确说明。\n\n【${doc.meta.title}】\n${mdToPlain(doc.md)}`
    : '';
  window.__aiHistory = window.__aiHistory || [];
  window.__aiHistory.push({ role: 'user', content: q });

  const messages = [
    ...window.__aiHistory.slice(-6)
  ];

  try {
    let answer = '';

    // 默认走云函数代理：只有用户显式填了自定义代理 URL 才绕过
    if (!AI.url) {
      // 模型偶尔超过 15s 被网关切断，这里自动重试一次，用户基本无感
      let j = null, lastErr = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const r = await fetch(KB_AI_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messages, context: ctx })
          });
          j = await r.json();
          if (j && !j.error) break;
          lastErr = new Error((j && j.error) || '请求失败');
          if (j && j.code) lastErr.code = j.code;
        } catch (err) {
          lastErr = err;
        }
        if (attempt === 0) {
          typing.classList.add('typing');
          await new Promise((res) => setTimeout(res, 600));
        }
      }
      if (!j || j.error) throw lastErr || new Error('请求失败');
      answer = j.reply || '（空回复）';

      // 推理模型可能把输出预算耗在思考上，正文被截断
      const trimmed = String(answer).trim();
      const looksCut = trimmed.length < 60 ||
        !/[。！？；.!?;：:）)\]】」』"”]$/.test(trimmed);
      if (looksCut) {
        answer = trimmed + '\n\n（回答似乎未完整结束，可点上方问题重试一次）';
      }
      typing.classList.remove('typing');
      $('.bubble', typing).innerHTML = renderMarkdown(answer);
      window.__aiHistory.push({ role: 'assistant', content: answer });
      $('#aiSend').disabled = false;
      $('#aiBody').scrollTop = $('#aiBody').scrollHeight;
      return;
    }

    if (AI.key) {
      const r = await fetch('https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${AI.key}` },
        body: JSON.stringify({ model: AI.model, messages, temperature: 0.3 })
      });
      const j = await r.json();
      if (j.error) throw new Error(j.error.message || '接口返回错误');
      answer = j.choices?.[0]?.message?.content || '（空回复）';
    } else {
      const r = await fetch(AI.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: AI.model, messages })
      });
      const j = await r.json();
      answer = j.choices?.[0]?.message?.content || j.answer || j.content || '（空回复）';
    }
    typing.classList.remove('typing');
    $('.bubble', typing).innerHTML = renderMarkdown(answer);
    window.__aiHistory.push({ role: 'assistant', content: answer });
  } catch (e) {
    typing.classList.remove('typing');
    const msg = String(e.message || '');
    const notReady = e.code === 'AI_NOT_READY'
      || /未配置|额度|quota|exceeded|limit/i.test(msg);
    $('.bubble', typing).innerHTML = notReady
      ? `<div class="ai-fallback">
           <b>AI 答疑正在配置中</b>
           <p>问答服务暂未开通，知识库内容不受影响。你可以先：</p>
           <ul>
             <li>用顶部<b>搜索框</b>按关键词检索（如「DV01」「信用点差」「行权」）</li>
             <li>直接阅读左侧各品种文档，每篇都有<b>案例要素</b>与<b>现金流时间轴</b></li>
           </ul>
         </div>`
      : `请求失败：${escapeHtml(msg)}<br><br>请稍后重试；若持续失败，可联系管理员检查 AI 服务状态。`;
  } finally {
    $('#aiSend').disabled = false;
    $('#aiBody').scrollTop = $('#aiBody').scrollHeight;
  }
}

/* ───────── 笔记 / 备注 ───────── */
const KB_NOTE_ENDPOINT = 'https://supoman-d9g2fbeci8965fd08-1457021100.ap-shanghai.app.tcloudbase.com/kbnote';

async function noteApi(payload) {
  const r = await fetch(KB_NOTE_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const j = await r.json();
  if (!j.ok) throw new Error(j.error || '接口错误');
  return j.data;
}

function noteName() {
  return localStorage.getItem('kb-note-name') || '';
}

function fmtTime(ts) {
  const d = new Date(ts || Date.now());
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function mountNotes(slug) {
  const host = document.createElement('div');
  host.className = 'note-box';
  host.dataset.slug = slug;
  host.innerHTML = `
    <div class="note-head">
      <span class="note-title">笔记与备注</span>
      <span class="note-count"></span>
    </div>
    <div class="note-list"><div class="note-empty">加载中…</div></div>
    <div class="note-editor">
      <textarea class="note-input" rows="3"
        placeholder="记下你的理解、待确认的问题、和客户的问答要点…（Ctrl+Enter 保存）"></textarea>
      <div class="note-actions">
        <input class="note-name" maxlength="24" placeholder="署名（可留空）" value="${escapeHtml(noteName())}" />
        <button class="note-save" type="button">保存笔记</button>
      </div>
    </div>`;
  $('#doc').appendChild(host);

  const ta = $('.note-input', host);
  ta.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); saveNote(host); }
  });
  $('.note-save', host).addEventListener('click', () => saveNote(host));
  $('.note-list', host).addEventListener('click', async (e) => {
    const btn = e.target.closest('.note-del');
    if (!btn) return;
    if (!confirm('确定删除这条笔记？')) return;
    try {
      await noteApi({ action: 'remove', id: btn.dataset.id });
      loadNotes(host);
    } catch (err) { alert('删除失败：' + err.message); }
  });

  loadNotes(host);
}

async function loadNotes(host) {
  const list = $('.note-list', host);
  const cnt = $('.note-count', host);
  try {
    const rows = await noteApi({ action: 'list', slug: host.dataset.slug });
    if (!rows.length) {
      list.innerHTML = '<div class="note-empty">还没有笔记。任何疑问、结论、待确认项都可以记在这里。</div>';
      cnt.textContent = '';
      return;
    }
    cnt.textContent = rows.length + ' 条';
    list.innerHTML = rows.map((n) => `
      <div class="note-item">
        <div class="note-meta">
          <b>${escapeHtml(n.author || '匿名')}</b>
          <span>${fmtTime(n.createdAt)}</span>
          <button class="note-del" data-id="${n._id}" title="删除">×</button>
        </div>
        <div class="note-text">${escapeHtml(n.content).replace(/\n/g, '<br>')}</div>
      </div>`).join('');
  } catch (e) {
    list.innerHTML = `<div class="note-empty">笔记服务暂不可用：${escapeHtml(e.message)}</div>`;
  }
}

async function saveNote(host) {
  const ta = $('.note-input', host);
  const nameEl = $('.note-name', host);
  const btn = $('.note-save', host);
  const content = ta.value.trim();
  if (!content) { ta.focus(); return; }

  const author = nameEl.value.trim() || '匿名';
  localStorage.setItem('kb-note-name', nameEl.value.trim());

  btn.disabled = true;
  btn.textContent = '保存中…';
  try {
    await noteApi({ action: 'add', slug: host.dataset.slug, content, author });
    ta.value = '';
    await loadNotes(host);
  } catch (e) {
    alert('保存失败：' + e.message);
  } finally {
    btn.disabled = false;
    btn.textContent = '保存笔记';
  }
}

/* 搜索结果点击：hash 相同时 hashchange 不触发，需手动渲染 */
document.addEventListener('click', (e) => {
  const a = e.target.closest('.sr-item');
  if (!a) return;
  const slug = a.dataset.slug;
  if (!slug) return;
  e.preventDefault();
  const sec = a.dataset.sec;
  window.__pendingSec = (sec !== undefined && sec !== '') ? parseInt(sec, 10) : null;
  const target = '#/' + slug;
  if (location.hash === target) {
    renderDoc(slug);           // 已在同一 hash，直接渲染
  } else {
    location.hash = target;    // 触发 hashchange → route()
  }
  const inp = $('#searchInput');
  if (inp) inp.value = '';
});

/* ───────── 弹窗 ───────── */
const openModal = () => $('#modal').classList.add('open');
const closeModal = () => $('#modal').classList.remove('open');

/* ───────── 初始化 ───────── */
function init() {
  buildNav();
  initTheme();
  loadAIConfig();

  window.addEventListener('hashchange', route);
  route();

  const params = new URLSearchParams(location.search);
  // 支持 ?ai=1 直接打开 AI 面板（便于演示与分享）
  if (params.get('ai') === '1') toggleAI(true);
  // 支持 ?q=关键词 直接展示搜索结果
  const q0 = params.get('q');
  if (q0 && q0.trim()) {
    $('#searchInput').value = q0;
    const run = () => doSearch(q0);
    FULLTEXT.length ? run() : setTimeout(run, 1200);
  }

  $('#menuBtn').addEventListener('click', () => {
    if (window.innerWidth > 900) {
      const collapsed = document.body.classList.toggle('sidebar-collapsed');
      try { localStorage.setItem('kb-sidebar-collapsed', collapsed ? '1' : '0'); } catch (e) {}
    } else {
      openSidebar();
    }
  });

  // 字号缩放
  let scale = parseFloat(localStorage.getItem('kb-reading-scale') || '1');
  const applyScale = (v) => {
    scale = Math.min(1.5, Math.max(0.85, Math.round(v * 100) / 100));
    document.documentElement.style.setProperty('--reading-scale', scale);
    localStorage.setItem('kb-reading-scale', String(scale));
  };
  applyScale(scale);
  if ($('#fontPlus')) $('#fontPlus').addEventListener('click', () => applyScale(scale + 0.1));
  if ($('#fontMinus')) $('#fontMinus').addEventListener('click', () => applyScale(scale - 0.1));

  // 恢复上次的侧栏折叠状态
  try {
    if (localStorage.getItem('kb-sidebar-collapsed') === '1' && window.innerWidth > 900) {
      document.body.classList.add('sidebar-collapsed');
    }
  } catch (e) {}
  $('#scrim').addEventListener('click', closeSidebar);
  $('#aiToggle').addEventListener('click', () => toggleAI());
  $('#aiCloseBtn').addEventListener('click', () => toggleAI(false));
  $('#aiSettingsBtn').addEventListener('click', openModal);
  $('#modalClose').addEventListener('click', closeModal);
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });

  $('#cfgMode').addEventListener('change', syncCfgRows);
  $('#cfgSave').addEventListener('click', () => {
    AI.mode = $('#cfgMode').value;
    AI.key = $('#cfgKey').value.trim();
    AI.url = $('#cfgUrl').value.trim();
    AI.model = $('#cfgModel').value.trim() || 'qwen-plus';
    localStorage.setItem('kb-ai', JSON.stringify({
      mode: AI.mode, key: AI.key, url: AI.url, model: AI.model
    }));
    closeModal();
    addMsg('bot', '配置已保存。现在可以提问了。');
  });
  $('#cfgClear').addEventListener('click', () => {
    localStorage.removeItem('kb-ai');
    AI.key = ''; AI.url = '';
    $('#cfgKey').value = ''; $('#cfgUrl').value = '';
    closeModal();
  });

  // 搜索
  let timer;
  $('#searchInput').addEventListener('input', e => {
    clearTimeout(timer);
    timer = setTimeout(() => doSearch(e.target.value), 220);
  });
  $('#searchInput').addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.target.value = ''; route(); e.target.blur(); }
  });

  // AI 输入
  $('#aiForm').addEventListener('submit', e => {
    e.preventDefault();
    const q = $('#aiInput').value;
    $('#aiInput').value = '';
    $('#aiInput').style.height = 'auto';
    askAI(q);
  });
  $('#aiInput').addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      $('#aiForm').dispatchEvent(new Event('submit', { cancelable: true }));
    }
  });
  $('#aiInput').addEventListener('input', e => {
    e.target.style.height = 'auto';
    e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
  });

  bindChips();

  // 空闲时构建全文索引（不阻塞首屏）
  if ('requestIdleCallback' in window) {
    requestIdleCallback(buildFulltext, { timeout: 2500 });
  } else {
    setTimeout(buildFulltext, 800);
  }

  // ⌘K / Ctrl+K
  document.addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      $('#searchInput').focus();
    }
  });

  // 阅读进度
  const bar = document.createElement('div');
  bar.className = 'progress';
  document.body.appendChild(bar);
  window.addEventListener('scroll', () => {
    const h = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.width = h > 0 ? (window.scrollY / h * 100) + '%' : '0';
  }, { passive: true });
}

/* 依赖是动态加载的，可能晚于 DOMContentLoaded，故两种时机都要兜住 */
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

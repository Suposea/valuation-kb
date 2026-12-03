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
        <div class="stat"><b>180</b><span>项验证通过</span></div>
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

    let body = renderMarkdown(md);
    // 首个 h2 之前的散段落 → 文档来源元信息（弱化显示，避免与正文标题抢视觉）
    const h2i = body.indexOf('<h2');
    if (h2i > 0) {
      const head = body.slice(0, h2i);
      const tail = body.slice(h2i);
      const paras = head.match(/<p>[\s\S]*?<\/p>/g) || [];
      if (paras.length) {
        body = `<div class="doc-meta">${paras.join('')}</div>` + tail;
      }
    }

    $('#doc').innerHTML = `
      <div class="hero" style="margin-bottom:18px">
        <span class="hero-kicker">${meta.groupTitle}</span>
        <h1>${meta.title}</h1>
        ${meta.desc ? `<p class="lead" style="font-size:14px;margin:0">${meta.desc}</p>` : ''}
      </div>
      <div class="doc-body">${body}</div>`;

    // 目录内锚点 + 右侧文内大纲
    const heads = $$('.doc-body h2, .doc-body h3');
    heads.forEach((h, i) => { h.id = 'sec' + i; });
    buildTOC(heads);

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

/* ───────── 搜索 ───────── */
function doSearch(q) {
  q = q.trim().toLowerCase();
  if (!q) { route(); return; }
  const hits = INDEX.filter(i =>
    (i.title + i.sub + i.desc + (i.tags || []).join('')).toLowerCase().includes(q));

  markActive(null);
  if (!hits.length) {
    $('#doc').innerHTML = `<h1>搜索</h1><p style="color:var(--ink-3)">没有找到与「${escapeHtml(q)}」相关的内容</p>`;
    $('#docFoot').innerHTML = '';
    return;
  }
  $('#doc').innerHTML = `
    <h1>搜索「${escapeHtml(q)}」</h1>
    <p style="color:var(--ink-3);margin-top:-4px">共 ${hits.length} 条结果</p>
    <div style="margin-top:16px">
      ${hits.map(i => `
        <a class="sr-item" href="#/${i.group}/${i.slug}">
          <div class="t">${i.groupTitle} / ${i.title}</div>
          <div class="d">${i.desc || i.sub || ''}</div>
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
  mode: 'direct',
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

async function askAI(q) {
  if (!q.trim()) return;
  const cfgOk = AI.mode === 'direct' ? !!AI.key : !!AI.url;
  if (!cfgOk) {
    addMsg('user', q);
    addMsg('bot', '还没有配置 AI 接入方式。点击右上角齿轮，填入千问 API Key 或代理地址后即可使用。');
    openModal();
    return;
  }

  addMsg('user', q);
  const typing = addMsg('bot', '', true);
  $('#aiSend').disabled = true;

  const doc = window.__currentDoc;
  const ctx = doc ? `【当前文档：${doc.meta.title}】\n${doc.md.slice(0, 6000)}` : '（未选择文档）';
  window.__aiHistory = window.__aiHistory || [];
  window.__aiHistory.push({ role: 'user', content: q });

  const messages = [
    { role: 'system', content: AI.system + '\n\n' + ctx },
    ...window.__aiHistory.slice(-6)
  ];

  try {
    let answer = '';
    if (AI.mode === 'direct') {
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
    $('.bubble', typing).innerHTML =
      `请求失败：${escapeHtml(e.message)}<br><br>常见原因：<br>· 直连模式下浏览器可能被 CORS 拦截，建议改用「代理地址」<br>· API Key 无效或额度用尽`;
  } finally {
    $('#aiSend').disabled = false;
    $('#aiBody').scrollTop = $('#aiBody').scrollHeight;
  }
}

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

  // 支持 ?ai=1 直接打开 AI 面板（便于演示与分享）
  if (new URLSearchParams(location.search).get('ai') === '1') toggleAI(true);

  $('#menuBtn').addEventListener('click', openSidebar);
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

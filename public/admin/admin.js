/**
 * StarrySkyehk /admin/ 可视化管理中心
 * -------------------------------------------------------------------
 * - 零服务器、零硬编码密钥：WebCrypto (PBKDF2 210,000 次 + AES-256-GCM)
 * - 零 eval：内置安全的 JS/TS 字面量解析器，直接读写 Mizuki 的 .ts 数据与配置
 * - 全程可视化表单：概览首页、分屏写作台、日记、项目、友链、技能、时间轴、外观与主题色
 */
(() => {
  'use strict';

  const VAULT_KEY = 'mizuki_admin_vault_v1';
  const THEME_KEY = 'starry_theme';
  const PBKDF2_ITER = 210000;
  const DEFAULT_REPO = 'StarrySkyehk/starryskyehk.github.io';
  const DEFAULT_BRANCH = 'main';
  const POSTS_DIR = 'src/content/posts';
  const MEDIA_DIR = 'public/images/uploads';

  const FEATURE_LABELS = [
    { key: 'anime', name: '追番页面', desc: '/anime/' },
    { key: 'diary', name: '日记动态', desc: '/diary/' },
    { key: 'friends', name: '友情链接', desc: '/friends/' },
    { key: 'projects', name: '项目作品', desc: '/projects/' },
    { key: 'skills', name: '技能展示', desc: '/skills/' },
    { key: 'timeline', name: '开发时间轴', desc: '/timeline/' },
    { key: 'albums', name: '个人相册', desc: '/albums/' },
    { key: 'devices', name: '我的设备', desc: '/devices/' },
    { key: 'aiTools', name: 'AI 工具箱', desc: '/ai-tools/' },
  ];

  // 内存运行时状态（刷新页面即锁定清空）
  let session = null;
  const files = {}; // path -> { sha, content }
  let postsMeta = []; // [{ path, sha, name, title, date, category, desc, draft, pinned }]
  let activePost = null; // { path, sha, isNew, extraFm }
  let activeCareerTab = 'skills';

  const $ = (id) => document.getElementById(id);

  // ======================== 基础工具 ========================

  function toast(msg, type = '') {
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    $('toast-wrap').appendChild(el);
    setTimeout(() => el.remove(), 3400);
  }

  function setError(id, msg) {
    const el = $(id);
    if (!el) return;
    el.textContent = msg || '';
    el.classList.toggle('hidden', !msg);
  }

  function bytesToB64(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) {
      bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    }
    return btoa(bin);
  }
  function b64ToBytes(b64) {
    const bin = atob(b64.replace(/\s+/g, ''));
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
    return out;
  }
  const utf8ToB64 = (s) => bytesToB64(new TextEncoder().encode(s));
  const b64ToUtf8 = (b) => new TextDecoder('utf-8').decode(b64ToBytes(b));

  const today = () => {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  };

  const escapeHtml = (s) => String(s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const safeUrl = (u) => (/^(https?:\/\/|\/|mailto:)/i.test(String(u || '').trim()) ? String(u).trim() : '#');

  function makeEl(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
      else if (v != null && v !== false) node.setAttribute(k, v === true ? '' : String(v));
    });
    children.forEach((c) => {
      if (c != null) node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return node;
  }

  // ======================== 安全 TS 字面量解析器（无 eval） ========================

  function parseTsLiteral(src, startIndex = 0) {
    let i = startIndex;
    const len = src.length;

    function skipWS() {
      while (i < len) {
        const ch = src[i];
        if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') { i += 1; continue; }
        if (ch === '/' && src[i + 1] === '/') {
          i += 2;
          while (i < len && src[i] !== '\n') i += 1;
          continue;
        }
        if (ch === '/' && src[i + 1] === '*') {
          i += 2;
          while (i < len && !(src[i] === '*' && src[i + 1] === '/')) i += 1;
          i += 2;
          continue;
        }
        break;
      }
    }

    function readString(quote) {
      i += 1; // skip opening quote
      let out = '';
      while (i < len) {
        const ch = src[i];
        if (ch === '\\') {
          const next = src[i + 1];
          i += 2;
          if (next === 'n') out += '\n';
          else if (next === 'r') out += '\r';
          else if (next === 't') out += '\t';
          else if (next === 'u') {
            const hex = src.slice(i, i + 4);
            out += String.fromCharCode(parseInt(hex, 16));
            i += 4;
          } else out += next;
          continue;
        }
        if (ch === quote) { i += 1; return out; }
        out += ch;
        i += 1;
      }
      throw new Error('Unterminated string literal');
    }

    function readIdent() {
      const s = i;
      while (i < len && /[A-Za-z0-9_$-]/.test(src[i])) i += 1;
      return src.slice(s, i);
    }

    function readValue() {
      skipWS();
      const ch = src[i];
      if (ch === '[') {
        i += 1;
        const arr = [];
        skipWS();
        while (i < len && src[i] !== ']') {
          arr.push(readValue());
          skipWS();
          if (src[i] === ',') { i += 1; skipWS(); }
        }
        if (src[i] !== ']') throw new Error('Expected ]');
        i += 1;
        return arr;
      }
      if (ch === '{') {
        i += 1;
        const obj = {};
        skipWS();
        while (i < len && src[i] !== '}') {
          let key;
          if (src[i] === '"' || src[i] === "'" || src[i] === '`') key = readString(src[i]);
          else key = readIdent();
          skipWS();
          if (src[i] !== ':') throw new Error(`Expected : after key "${key}"`);
          i += 1;
          obj[key] = readValue();
          skipWS();
          if (src[i] === ',') { i += 1; skipWS(); }
        }
        if (src[i] !== '}') throw new Error('Expected }');
        i += 1;
        return obj;
      }
      if (ch === '"' || ch === "'" || ch === '`') return readString(ch);
      if (ch === '-' || (ch >= '0' && ch <= '9')) {
        const m = src.slice(i).match(/^-?\d+(?:\.\d+)?/);
        if (m) { i += m[0].length; return Number(m[0]); }
      }
      const id = readIdent();
      if (id === 'true') return true;
      if (id === 'false') return false;
      if (id === 'null') return null;
      if (id === 'undefined') return undefined;
      return id; // fallback for identifier like SITE_LANG
    }

    skipWS();
    const start = i;
    const value = readValue();
    return { value, start, end: i };
  }

  function extractAssignedLiteral(src, varName) {
    const re = new RegExp(`\\b(?:export\\s+)?(?:const|let)\\s+${varName}\\b[^=]*=\\s*`);
    const m = re.exec(src);
    if (!m) throw new Error(`找不到变量 ${varName}`);
    const parsed = parseTsLiteral(src, m.index + m[0].length);
    return parsed;
  }

  function replaceAssignedLiteral(src, varName, newValue) {
    const { start, end } = extractAssignedLiteral(src, varName);
    const formatted = JSON.stringify(newValue, null, '\t');
    return src.slice(0, start) + formatted + src.slice(end);
  }

  // 安全地局部更新 siteConfig.ts 等文件中的字段（保留其余注释和结构）
  function replacePropValue(src, key, valueLiteral) {
    const re = new RegExp(`(\\b${key}\\s*:\\s*)("(?:\\\\.|[^"\\\\])*"|'(?:\\\\.|[^'\\\\])*'|true|false|-?\\d+(?:\\.\\d+)?)`);
    if (!re.test(src)) return src;
    return src.replace(re, `$1${valueLiteral}`);
  }

  function extractSection(src, key) {
    const re = new RegExp(`\\b${key}\\s*:\\s*\\{`);
    const m = re.exec(src);
    if (!m) return null;
    const braceStart = m.index + m[0].length - 1;
    let depth = 0;
    for (let i = braceStart; i < src.length; i += 1) {
      if (src[i] === '{') depth += 1;
      else if (src[i] === '}') {
        depth -= 1;
        if (depth === 0) return { start: braceStart, end: i + 1, text: src.slice(braceStart, i + 1) };
      }
    }
    return null;
  }

  function replaceInSection(src, sectionKey, propKey, valueLiteral) {
    const sec = extractSection(src, sectionKey);
    if (!sec) return src;
    const updated = replacePropValue(sec.text, propKey, valueLiteral);
    return src.slice(0, sec.start) + updated + src.slice(sec.end);
  }

  // ======================== Frontmatter 解析与生成 ========================

  function parsePostFile(raw) {
    const m = String(raw || '').match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
    if (!m) return { fm: {}, extraFm: [], body: raw || '' };

    const fm = {};
    const extraFm = [];
    const lines = m[1].split(/\r?\n/);
    lines.forEach((line) => {
      const kv = line.match(/^([A-Za-z0-9_]+)\s*:\s*(.*)$/);
      if (!kv) return;
      const k = kv[1];
      let v = kv[2].trim();
      if (k === 'tags') {
        const arr = v.replace(/^\[|\]$/g, '').split(',').map((s) => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
        fm.tags = arr;
      } else if (['draft', 'pinned', 'comment'].includes(k)) {
        fm[k] = v === 'true';
      } else if (['title', 'published', 'description', 'image', 'category'].includes(k)) {
        fm[k] = v.replace(/^["']|["']$/g, '');
      } else {
        extraFm.push(line);
      }
    });
    return { fm, extraFm, body: raw.slice(m[0].length) };
  }

  function buildPostFile(fm, extraFm, body) {
    const q = (s) => JSON.stringify(String(s || ''));
    const tagsStr = (fm.tags || []).map((t) => q(t)).join(', ');
    const lines = [
      '---',
      `title: ${q(fm.title || '未命名文章')}`,
      `published: ${fm.published || today()}`,
      `description: ${q(fm.description || '')}`,
    ];
    if (fm.image) lines.push(`image: ${q(fm.image)}`);
    lines.push(`tags: [${tagsStr}]`);
    lines.push(`category: ${q(fm.category || '')}`);
    lines.push(`draft: ${Boolean(fm.draft)}`);
    if (fm.pinned) lines.push('pinned: true');
    extraFm.forEach((l) => lines.push(l));
    lines.push('---', '', body.replace(/^\n+/, ''));
    return `${lines.join('\n').trimEnd()}\n`;
  }

  // 安全极简 Markdown 实时预览
  function renderPreview(targetEl, rawBody) {
    const codeBlocks = [];
    let src = String(rawBody || '').replace(/```([\w-]*)\r?\n([\s\S]*?)```/g, (_, __, code) => {
      const idx = codeBlocks.length;
      codeBlocks.push(`<pre><code>${escapeHtml(code.replace(/\n$/, ''))}</code></pre>`);
      return `\u0000CB${idx}\u0000`;
    });
    let html = escapeHtml(src);
    html = html.replace(/`([^`\n]+)`/g, '<code>$1</code>');
    html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
    html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
    html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');
    html = html.replace(/^&gt; (.+)$/gm, '<blockquote>$1</blockquote>');
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
    html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, a, u) => `<img src="${escapeHtml(safeUrl(u))}" alt="${a}" />`);
    html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, t, u) => `<a href="${escapeHtml(safeUrl(u))}" target="_blank" rel="noopener noreferrer">${t}</a>`);
    html = html.replace(/::github\{repo=&quot;([^&]+)&quot;\}/g, (_, r) => `<blockquote>📦 GitHub 仓库卡片：<strong>${r}</strong></blockquote>`);
    html = html.replace(/(?:^- .+(?:\n|$))+/gm, (b) => `<ul>${b.trim().split('\n').map((l) => `<li>${l.slice(2)}</li>`).join('')}</ul>`);
    html = html.replace(/\n{2,}/g, '</p><p>');
    html = `<p>${html}</p>`.replace(/<p>\s*<(h[1-3]|ul|blockquote)/g, '<$1').replace(/<\/(h[1-3]|ul|blockquote)>\s*<\/p>/g, '</$1>');
    html = html.replace(/\u0000CB(\d+)\u0000/g, (_, i) => codeBlocks[Number(i)] || '');
    targetEl.innerHTML = html;
  }

  // ======================== WebCrypto 金库 ========================

  async function deriveKey(password, salt, iterations = PBKDF2_ITER) {
    const mat = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
      mat,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt'],
    );
  }

  async function encryptVault(payload, password) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(password, salt, PBKDF2_ITER);
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(payload))));
    return { v: 1, iter: PBKDF2_ITER, salt: bytesToB64(salt), iv: bytesToB64(iv), ct: bytesToB64(ct) };
  }

  async function decryptVault(vault, password) {
    const key = await deriveKey(password, b64ToBytes(vault.salt), vault.iter || PBKDF2_ITER);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64ToBytes(vault.iv) }, key, b64ToBytes(vault.ct));
    return JSON.parse(new TextDecoder('utf-8').decode(plain));
  }

  const loadVault = () => {
    try {
      const o = JSON.parse(localStorage.getItem(VAULT_KEY) || 'null');
      return o && o.salt && o.iv && o.ct ? o : null;
    } catch { return null; }
  };
  const saveVault = (v) => localStorage.setItem(VAULT_KEY, JSON.stringify(v));
  const clearVault = () => localStorage.removeItem(VAULT_KEY);

  // ======================== GitHub REST API ========================

  const encPath = (p) => p.split('/').map(encodeURIComponent).join('/');

  async function gh(endpoint, opts = {}, overrideToken = null, overrideRepo = null) {
    const token = overrideToken || session.token;
    const repo = overrideRepo || `${session.owner}/${session.repo}`;
    const method = (opts.method || 'GET').toUpperCase();
    let finalEndpoint = endpoint;
    if (method === 'GET') {
      const sep = endpoint.includes('?') ? '&' : '?';
      finalEndpoint = `${endpoint}${sep}_t=${Date.now()}`;
    }
    const res = await fetch(`https://api.github.com/repos/${repo}${finalEndpoint}`, {
      cache: 'no-store',
      ...opts,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(opts.body ? { 'Content-Type': 'application/json' } : {}),
        ...(opts.headers || {}),
      },
    });
    if (res.status === 204) return null;
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error((data && data.message) || `HTTP ${res.status}`);
    return data;
  }

  // 防并发串行锁：避免连续快速点击同一文件时发生 SHA 冲突
  let writeQueue = Promise.resolve();
  function runQueued(task) {
    const p = writeQueue.then(task, task);
    writeQueue = p.catch(() => {});
    return p;
  }

  async function readRepoFile(path, force = false) {
    if (!force && files[path]) return files[path];
    const data = await gh(`/contents/${encPath(path)}?ref=${encodeURIComponent(session.branch)}`);
    files[path] = { sha: data.sha, content: b64ToUtf8(data.content || ''), updatedAt: Date.now() };
    return files[path];
  }

  async function writeRepoFile(path, content, message, isBinaryB64 = false) {
    const sha = files[path] ? files[path].sha : undefined;
    const body = { message, content: isBinaryB64 ? content : utf8ToB64(content), branch: session.branch };
    if (sha) body.sha = sha;
    const res = await gh(`/contents/${encPath(path)}`, { method: 'PUT', body: JSON.stringify(body) });
    if (!isBinaryB64) files[path] = { sha: res.content.sha, content, updatedAt: Date.now() };
    return res;
  }

  async function deleteRepoFile(path, sha, message) {
    await gh(`/contents/${encPath(path)}`, {
      method: 'DELETE',
      body: JSON.stringify({ message, sha, branch: session.branch }),
    });
    delete files[path];
  }

  // ======================== 弹窗助手 ========================

  function openModal(title, builder) {
    $('modal-title').textContent = title;
    const body = $('modal-body');
    body.textContent = '';
    builder(body, () => $('modal-backdrop').classList.add('hidden'));
    $('modal-backdrop').classList.remove('hidden');
  }

  function closeModal() {
    $('modal-backdrop').classList.add('hidden');
  }

  function openRawFileModal(path) {
    openModal(`高级源码编辑 · ${path}`, async (body, close) => {
      const loading = makeEl('div', { class: 'empty-state', text: '正在读取文件…' });
      body.appendChild(loading);
      try {
        const f = await readRepoFile(path, true);
        body.textContent = '';
        const ta = makeEl('textarea', { class: 'textarea code-editor', style: 'min-height:360px;' });
        ta.value = f.content;
        const msgInput = makeEl('input', { class: 'input', type: 'text', placeholder: '提交说明（可选）' });
        const saveBtn = makeEl('button', {
          class: 'btn btn-primary btn-sm',
          type: 'button',
          text: '保存并发布',
          onclick: async () => {
            saveBtn.disabled = true;
            saveBtn.textContent = '保存中…';
            try {
              await writeRepoFile(path, ta.value, msgInput.value.trim() || `Update ${path}`);
              toast('已保存并触发重新部署！', 'ok');
              close();
            } catch (e) {
              toast(`保存失败：${e.message}`, 'err');
            } finally {
              saveBtn.disabled = false;
              saveBtn.textContent = '保存并发布';
            }
          },
        });
        body.append(
          ta,
          makeEl('div', { class: 'editor-bar' }, [
            msgInput,
            makeEl('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: '取消', onclick: close }),
            saveBtn,
          ]),
        );
      } catch (e) {
        loading.textContent = `读取失败：${e.message}`;
      }
    });
  }

  // ======================== 页面切换 ========================

  const SECTION_TITLES = {
    overview: '概览首页',
    posts: '文章管理',
    diary: '日记动态',
    projects: '项目作品',
    friends: '友情链接',
    career: '技能与历程',
    appearance: '外观与资料',
    media: '图片库',
    deploys: '发布状态',
    settings: '安全设置',
  };

  function showView(id) {
    ['setup-view', 'login-view', 'app-view'].forEach((v) => $(v).classList.toggle('hidden', v !== id));
  }

  function switchSection(sec) {
    document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('is-active', b.dataset.section === sec));
    Object.keys(SECTION_TITLES).forEach((k) => $(`sec-${k}`).classList.toggle('hidden', k !== sec));
    $('topbar-title').textContent = SECTION_TITLES[sec] || '管理中心';

    if (sec === 'overview') loadOverview();
    if (sec === 'posts') {
      $('posts-list-view').classList.remove('hidden');
      $('posts-editor-view').classList.add('hidden');
      loadPosts();
    }
    if (sec === 'diary') loadDiary();
    if (sec === 'projects') loadProjects();
    if (sec === 'friends') loadFriends();
    if (sec === 'career') loadCareer();
    if (sec === 'appearance') loadAppearance();
    if (sec === 'media') loadMedia();
    if (sec === 'deploys') loadDeploys('deploys-list', 10);
  }

  function enterApp() {
    $('repo-indicator').textContent = `${session.owner}/${session.repo} (${session.branch})`;
    showView('app-view');
    switchSection('overview');
  }

  // ======================== 1. 概览首页 ========================

  async function loadOverview() {
    loadDeploys('ov-deploys', 4);
    try {
      const [tree, diaryF, projF, frF, profF] = await Promise.all([
        gh(`/git/trees/${encodeURIComponent(session.branch)}?recursive=1`),
        readRepoFile('src/data/diary.ts'),
        readRepoFile('src/data/projects.ts'),
        readRepoFile('src/data/friends.ts'),
        readRepoFile('src/config/profileConfig.ts'),
      ]);
      const postCount = (tree.tree || []).filter((i) => i.type === 'blob' && i.path.startsWith(`${POSTS_DIR}/`) && /\.(md|mdx)$/.test(i.path)).length;
      $('stat-posts').textContent = String(postCount);
      $('stat-diary').textContent = String(extractAssignedLiteral(diaryF.content, 'diaryData').value.length);
      $('stat-projects').textContent = String(extractAssignedLiteral(projF.content, 'projectsData').value.length);
      $('stat-friends').textContent = String(extractAssignedLiteral(frF.content, 'friendsData').value.length);

      const prof = extractAssignedLiteral(profF.content, 'profileConfig').value;
      if (prof.name) $('ov-site-title').textContent = prof.name;
      if (prof.bio) $('ov-site-bio').textContent = prof.bio;
    } catch (e) {
      toast(`加载概览失败：${e.message}`, 'err');
    }
  }

  // ======================== 2. 文章管理（卡片 + 分屏写作台） ========================

  async function loadPosts() {
    const grid = $('posts-card-grid');
    grid.textContent = '';
    grid.appendChild(makeEl('div', { class: 'empty-state', style: 'grid-column:1/-1;', text: '正在加载文章…' }));
    try {
      const tree = await gh(`/git/trees/${encodeURIComponent(session.branch)}?recursive=1`);
      const blobs = (tree.tree || []).filter((i) => i.type === 'blob' && i.path.startsWith(`${POSTS_DIR}/`) && /\.(md|mdx)$/i.test(i.path));
      const items = await Promise.all(blobs.map(async (b) => {
        const f = await readRepoFile(b.path);
        const { fm } = parsePostFile(f.content);
        return {
          path: b.path,
          sha: f.sha,
          name: b.path.split('/').pop(),
          title: fm.title || b.path.split('/').pop(),
          date: fm.published || '',
          category: fm.category || '',
          desc: fm.description || '',
          draft: Boolean(fm.draft),
          pinned: Boolean(fm.pinned),
        };
      }));
      postsMeta = items.sort((a, b) => String(b.date).localeCompare(String(a.date)));
      renderPostCards($('post-search').value);
    } catch (e) {
      grid.textContent = '';
      grid.appendChild(makeEl('div', { class: 'empty-state', style: 'grid-column:1/-1;', text: `加载失败：${e.message}` }));
    }
  }

  function syncPostHideBtn() {
    const btn = $('post-hide-btn');
    if (!btn) return;
    btn.classList.toggle('hidden', !activePost || activePost.isNew);
    btn.textContent = $('pf-draft').checked ? '取消隐藏（发布）' : '隐藏文章';
  }

  async function togglePostHidden(path, nextDraft) {
    return runQueued(async () => {
      try {
        let f = await readRepoFile(path, false);
        const { fm, extraFm, body } = parsePostFile(f.content);
        fm.draft = nextDraft;
        const updated = buildPostFile(fm, extraFm, body);
        try {
          await writeRepoFile(path, updated, `${nextDraft ? 'Hide' : 'Show'} post ${path.split('/').pop()}`);
        } catch (err) {
          if (!/does not match|409/i.test(err.message)) throw err;
          f = await readRepoFile(path, true);
          const fresh = parsePostFile(f.content);
          fresh.fm.draft = nextDraft;
          await writeRepoFile(path, buildPostFile(fresh.fm, fresh.extraFm, fresh.body), `${nextDraft ? 'Hide' : 'Show'} post ${path.split('/').pop()}`);
        }
        toast(nextDraft ? '文章已隐藏（转为草稿，前台不可见）' : '文章已恢复显示！', 'ok');
        const idx = postsMeta.findIndex((p) => p.path === path);
        if (idx >= 0) {
          postsMeta[idx].draft = nextDraft;
          postsMeta[idx].sha = files[path].sha;
        }
        renderPostCards($('post-search').value);
      } catch (e) {
        toast(`操作失败：${e.message}`, 'err');
      }
    });
  }

  async function toggleDataHidden(filePath, varName, matcher, nextHidden, label, reloadFn) {
    return runQueued(async () => {
      try {
        const applyChange = (content) => {
          const list = extractAssignedLiteral(content, varName).value;
          const target = list.find(matcher);
          if (!target) return null;
          if (nextHidden) target.hidden = true;
          else delete target.hidden;
          return replaceAssignedLiteral(content, varName, list);
        };

        let f = await readRepoFile(filePath, false);
        let updated = applyChange(f.content);
        if (!updated) return;

        try {
          await writeRepoFile(filePath, updated, `${nextHidden ? 'Hide' : 'Show'} ${label}`);
        } catch (err) {
          if (!/does not match|409/i.test(err.message)) throw err;
          f = await readRepoFile(filePath, true);
          updated = applyChange(f.content);
          if (!updated) return;
          await writeRepoFile(filePath, updated, `${nextHidden ? 'Hide' : 'Show'} ${label}`);
        }

        toast(nextHidden ? `已隐藏「${label}」，前台不再显示` : `已恢复显示「${label}」`, 'ok');
        await reloadFn(true);
      } catch (e) {
        toast(`操作失败：${e.message}`, 'err');
      }
    });
  }

  function renderPostCards(filter = '') {
    const grid = $('posts-card-grid');
    grid.textContent = '';
    const q = filter.trim().toLowerCase();
    const list = q ? postsMeta.filter((p) => (p.title + p.path + p.category + p.desc).toLowerCase().includes(q)) : postsMeta;
    if (!list.length) {
      grid.appendChild(makeEl('div', { class: 'empty-state', style: 'grid-column:1/-1;', text: '没有找到文章，点击“+ 写新文章”开始创作吧~' }));
      return;
    }
    list.forEach((p) => {
      const badges = makeEl('div', { class: 'tag-row' });
      if (p.pinned) badges.appendChild(makeEl('span', { class: 'badge pink', text: '置顶' }));
      if (p.draft) badges.appendChild(makeEl('span', { class: 'badge warn', text: '已隐藏' }));
      if (p.category) badges.appendChild(makeEl('span', { class: 'badge blue', text: p.category }));

      const card = makeEl('article', { class: `post-card${p.draft ? ' is-hidden-item' : ''}` }, [
        makeEl('button', { class: 'post-card-main', type: 'button', onclick: () => openPostEditor(p.path) }, [
          badges,
          makeEl('h3', { text: p.title }),
          makeEl('p', { text: p.desc || '点击编辑文章内容…' }),
          makeEl('div', { class: 'post-card-meta' }, [
            makeEl('span', { text: p.date || '无日期' }),
            makeEl('span', { text: p.name }),
          ]),
        ]),
        makeEl('div', { class: 'post-card-foot' }, [
          makeEl('button', { class: 'btn btn-ghost btn-xs', type: 'button', text: '编辑', onclick: () => openPostEditor(p.path) }),
          makeEl('div', { style: 'display:flex;gap:6px;' }, [
            makeEl('button', {
              class: 'btn btn-ghost btn-xs',
              type: 'button',
              text: p.draft ? '显示' : '隐藏',
              onclick: () => togglePostHidden(p.path, !p.draft),
            }),
            makeEl('button', {
              class: 'btn btn-danger btn-xs',
              type: 'button',
              text: '删除',
              onclick: async () => {
                if (!confirm(`确定删除文章「${p.title}」吗？`)) return;
                await deleteRepoFile(p.path, p.sha, `Delete post ${p.path}`);
                toast('已删除文章', 'ok');
                loadPosts();
              },
            }),
          ]),
        ]),
      ]);
      grid.appendChild(card);
    });
  }

  async function openPostEditor(path) {
    const f = await readRepoFile(path, true);
    const { fm, extraFm, body } = parsePostFile(f.content);
    activePost = { path, sha: f.sha, isNew: false, extraFm };
    fillPostEditor(fm, body);
  }

  function openNewPostModal() {
    openModal('写新文章', (body, close) => {
      const titleIn = makeEl('input', { class: 'input', type: 'text', placeholder: '例如：周末随记', required: true });
      const slugIn = makeEl('input', { class: 'input', type: 'text', placeholder: 'weekend-note', required: true, pattern: '[a-zA-Z0-9_-]+' });
      const catIn = makeEl('input', { class: 'input', type: 'text', placeholder: '随笔 / 教程' });
      const form = makeEl('form', {
        onsubmit: (e) => {
          e.preventDefault();
          const slug = slugIn.value.trim();
          if (!/^[a-zA-Z0-9_-]+$/.test(slug)) return toast('文件名只能包含英文、数字、- 和 _', 'err');
          activePost = { path: `${POSTS_DIR}/${slug}.md`, sha: null, isNew: true, extraFm: [] };
          fillPostEditor({
            title: titleIn.value.trim(),
            published: today(),
            category: catIn.value.trim(),
            tags: [],
            description: '',
            image: '',
            draft: false,
            pinned: false,
          }, '在这里开始写下你的故事…\n');
          close();
        },
      }, [
        makeEl('div', { class: 'field' }, [makeEl('label', { text: '文章标题' }), titleIn]),
        makeEl('div', { class: 'field' }, [makeEl('label', { text: '英文文件名（URL 路径）' }), slugIn]),
        makeEl('div', { class: 'field' }, [makeEl('label', { text: '分类（可选）' }), catIn]),
        makeEl('div', { style: 'display:flex;justify-content:flex-end;gap:8px;margin-top:16px;' }, [
          makeEl('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: '取消', onclick: close }),
          makeEl('button', { class: 'btn btn-primary btn-sm', type: 'submit', text: '进入写作台' }),
        ]),
      ]);
      body.appendChild(form);
    });
  }

  function fillPostEditor(fm, bodyText) {
    switchSection('posts');
    $('posts-list-view').classList.add('hidden');
    $('posts-editor-view').classList.remove('hidden');
    $('post-editor-path').textContent = activePost.path + (activePost.isNew ? '（新建）' : '');
    $('post-delete-btn').classList.toggle('hidden', activePost.isNew);

    $('pf-title').value = fm.title || '';
    $('pf-date').value = fm.published || today();
    $('pf-category').value = fm.category || '';
    $('pf-tags').value = (fm.tags || []).join(', ');
    $('pf-image').value = fm.image || '';
    $('pf-desc').value = fm.description || '';
    $('pf-pinned').checked = Boolean(fm.pinned);
    $('pf-draft').checked = Boolean(fm.draft);
    $('post-body-editor').value = bodyText || '';
    $('post-commit-msg').value = '';
    syncPostHideBtn();
    renderPreview($('post-live-preview'), bodyText || '');
  }

  function insertMdSnippet(kind) {
    const ta = $('post-body-editor');
    const s = ta.selectionStart;
    const e = ta.selectionEnd;
    const sel = ta.value.slice(s, e) || '文本';
    const map = {
      h2: `\n## ${sel}\n`,
      h3: `\n### ${sel}\n`,
      bold: `**${sel}**`,
      italic: `*${sel}*`,
      quote: `\n> ${sel}\n`,
      code: `\n\`\`\`js\n${sel}\n\`\`\`\n`,
      link: `[${sel}](https://example.com)`,
      img: `![图片描述](/images/uploads/你的图片.webp)`,
      tip: `\n:::tip[小提示]\n${sel}\n:::\n`,
      github: `\n::github{repo="StarrySkyehk/compression_ios"}\n`,
    };
    const snippet = map[kind] || '';
    ta.setRangeText(snippet, s, e, 'end');
    ta.focus();
    renderPreview($('post-live-preview'), ta.value);
  }

  async function savePost() {
    if (!activePost) return;
    const fm = {
      title: $('pf-title').value.trim(),
      published: $('pf-date').value || today(),
      category: $('pf-category').value.trim(),
      tags: $('pf-tags').value.split(/[,，]/).map((s) => s.trim()).filter(Boolean),
      image: $('pf-image').value.trim(),
      description: $('pf-desc').value.trim(),
      pinned: $('pf-pinned').checked,
      draft: $('pf-draft').checked,
    };
    if (!fm.title) return toast('请填写文章标题', 'err');
    const full = buildPostFile(fm, activePost.extraFm || [], $('post-body-editor').value);
    const btn = $('post-save-btn');
    btn.disabled = true;
    btn.textContent = '发布中…';
    try {
      const msg = $('post-commit-msg').value.trim() || `${activePost.isNew ? 'New' : 'Update'} post: ${fm.title}`;
      const res = await writeRepoFile(activePost.path, full, msg);
      activePost.sha = res.content.sha;
      activePost.isNew = false;
      $('post-editor-path').textContent = activePost.path;
      $('post-delete-btn').classList.remove('hidden');
      syncPostHideBtn();
      toast(fm.draft ? '已保存为隐藏草稿，前台不可见' : '文章已发布！约 1 分钟后更新上线', 'ok');
    } catch (err) {
      toast(`发布失败：${err.message}`, 'err');
    } finally {
      btn.disabled = false;
      btn.textContent = '保存并发布';
    }
  }

  async function removePost() {
    if (!activePost || activePost.isNew) return;
    if (!confirm(`确定删除文章 ${activePost.path} 吗？`)) return;
    try {
      await deleteRepoFile(activePost.path, activePost.sha, `Delete post ${activePost.path}`);
      toast('已删除文章', 'ok');
      $('posts-list-view').classList.remove('hidden');
      $('posts-editor-view').classList.add('hidden');
      activePost = null;
      await loadPosts();
    } catch (e) {
      toast(`删除失败：${e.message}`, 'err');
    }
  }

  // ======================== 3. 日记动态 ========================

  async function loadDiary(useMemory = false) {
    const feed = $('diary-feed');
    feed.textContent = '';
    try {
      const f = await readRepoFile('src/data/diary.ts', !useMemory);
      const list = extractAssignedLiteral(f.content, 'diaryData').value.slice().sort((a, b) => new Date(b.date) - new Date(a.date));
      if (!list.length) {
        feed.appendChild(makeEl('div', { class: 'empty-state', text: '还没有日记，在上面写第一条吧~' }));
        return;
      }
      list.forEach((d) => {
        const meta = [new Date(d.date).toLocaleString('zh-CN'), d.mood, d.location].filter(Boolean).join(' · ');
        const imgs = Array.isArray(d.images) && d.images.length
          ? makeEl('div', { class: 'diary-imgs' }, d.images.map((src) => makeEl('img', { src, alt: '日记配图', loading: 'lazy' })))
          : null;
        const tags = Array.isArray(d.tags) && d.tags.length
          ? makeEl('div', { class: 'tag-row' }, d.tags.map((t) => makeEl('span', { class: 'tag', text: `#${t}` })))
          : null;
        feed.appendChild(makeEl('article', { class: `diary-item${d.hidden ? ' is-hidden-item' : ''}` }, [
          makeEl('div', { class: 'diary-head' }, [
            makeEl('div', { style: 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;' }, [
              d.hidden ? makeEl('span', { class: 'badge warn', text: '已隐藏' }) : null,
              makeEl('span', { text: meta }),
            ]),
            makeEl('div', { style: 'display:flex;gap:6px;' }, [
              makeEl('button', {
                class: 'btn btn-ghost btn-xs', type: 'button', text: d.hidden ? '显示' : '隐藏',
                onclick: () => toggleDataHidden('src/data/diary.ts', 'diaryData', (x) => x.id === d.id, !d.hidden, `日记 #${d.id}`, loadDiary),
              }),
              makeEl('button', {
                class: 'btn btn-danger btn-xs', type: 'button', text: '删除',
                onclick: async () => {
                  if (!confirm('删除这条日记？')) return;
                  const next = extractAssignedLiteral(files['src/data/diary.ts'].content, 'diaryData').value.filter((x) => x.id !== d.id);
                  const updated = replaceAssignedLiteral(files['src/data/diary.ts'].content, 'diaryData', next);
                  await writeRepoFile('src/data/diary.ts', updated, `Delete diary #${d.id}`);
                  toast('已删除动态', 'ok');
                  loadDiary(true);
                },
              }),
            ]),
          ]),
          makeEl('p', { class: 'diary-content', text: d.content }),
          imgs,
          tags,
        ]));
      });
    } catch (e) {
      feed.appendChild(makeEl('div', { class: 'empty-state', text: `读取失败：${e.message}` }));
    }
  }

  async function publishDiary(e) {
    e.preventDefault();
    const content = $('df-content').value.trim();
    if (!content) return;
    const btn = $('diary-post-btn');
    btn.disabled = true;
    btn.textContent = '发布中…';
    try {
      const f = await readRepoFile('src/data/diary.ts', true);
      const list = extractAssignedLiteral(f.content, 'diaryData').value;
      const nextId = list.reduce((m, x) => Math.max(m, Number(x.id) || 0), 0) + 1;
      const item = { id: nextId, content, date: new Date().toISOString() };
      const mood = $('df-mood').value.trim();
      const loc = $('df-location').value.trim();
      const tags = $('df-tags').value.split(/[,，]/).map((s) => s.trim()).filter(Boolean);
      const images = $('df-images').value.split(/[\n,，]/).map((s) => s.trim()).filter(Boolean);
      if (mood) item.mood = mood;
      if (loc) item.location = loc;
      if (tags.length) item.tags = tags;
      if (images.length) item.images = images;

      list.unshift(item);
      await writeRepoFile('src/data/diary.ts', replaceAssignedLiteral(f.content, 'diaryData', list), `Add diary #${nextId}`);
      $('diary-form').reset();
      toast('动态已发布！约 1 分钟后显示在 /diary/', 'ok');
      loadDiary(true);
    } catch (err) {
      toast(`发布失败：${err.message}`, 'err');
    } finally {
      btn.disabled = false;
      btn.textContent = '发布动态';
    }
  }

  // ======================== 4. 项目作品 ========================

  async function loadProjects(useMemory = false) {
    const grid = $('projects-grid');
    grid.textContent = '';
    try {
      const f = await readRepoFile('src/data/projects.ts', !useMemory);
      const list = extractAssignedLiteral(f.content, 'projectsData').value;
      list.forEach((p, idx) => {
        const statusLabel = p.status === 'completed' ? '已完成' : p.status === 'in-progress' ? '进行中' : '计划中';
        const statusCls = p.status === 'completed' ? 'ok' : p.status === 'in-progress' ? 'blue' : 'warn';
        grid.appendChild(makeEl('article', { class: `item-card${p.hidden ? ' is-hidden-item' : ''}` }, [
          makeEl('div', { style: 'display:flex;justify-content:space-between;gap:8px;align-items:flex-start;' }, [
            makeEl('h3', { text: p.title }),
            makeEl('span', { class: `badge ${p.hidden ? 'warn' : statusCls}`, text: p.hidden ? '已隐藏' : statusLabel }),
          ]),
          makeEl('p', { text: p.description }),
          makeEl('div', { class: 'tag-row' }, (p.techStack || []).map((t) => makeEl('span', { class: 'tag', text: t }))),
          makeEl('div', { class: 'item-card-foot' }, [
            makeEl('span', { class: 'badge pink', text: p.featured ? '精选' : p.category }),
            makeEl('div', { style: 'display:flex;gap:6px;' }, [
              makeEl('button', { class: 'btn btn-ghost btn-xs', type: 'button', text: '编辑', onclick: () => openProjectModal(list, idx) }),
              makeEl('button', {
                class: 'btn btn-ghost btn-xs', type: 'button', text: p.hidden ? '显示' : '隐藏',
                onclick: () => toggleDataHidden('src/data/projects.ts', 'projectsData', (x) => x.id === p.id, !p.hidden, p.title, loadProjects),
              }),
              makeEl('button', {
                class: 'btn btn-danger btn-xs', type: 'button', text: '删',
                onclick: async () => {
                  if (!confirm(`删除项目「${p.title}」？`)) return;
                  list.splice(idx, 1);
                  await writeRepoFile('src/data/projects.ts', replaceAssignedLiteral(files['src/data/projects.ts'].content, 'projectsData', list), `Delete project ${p.title}`);
                  toast('已删除项目', 'ok');
                  loadProjects(true);
                },
              }),
            ]),
          ]),
        ]));
      });
    } catch (e) {
      grid.appendChild(makeEl('div', { class: 'empty-state', style: 'grid-column:1/-1;', text: `读取失败：${e.message}` }));
    }
  }

  function openProjectModal(list, idx = -1) {
    const isNew = idx < 0;
    const p = isNew ? { id: `proj-${Date.now()}`, title: '', description: '', image: '', category: 'mobile', techStack: [], status: 'completed', sourceCode: '', visitUrl: '', startDate: today(), featured: false, tags: [], showImage: false } : { ...list[idx] };
    openModal(isNew ? '添加项目' : `编辑项目 · ${p.title}`, (body, close) => {
      const title = makeEl('input', { class: 'input', value: p.title || '', required: true });
      const desc = makeEl('textarea', { class: 'textarea', rows: '3', required: true }); desc.value = p.description || '';
      const cat = makeEl('select', { class: 'select' }, [
        makeEl('option', { value: 'mobile', text: '移动应用 (mobile)' }),
        makeEl('option', { value: 'web', text: '网页应用 (web)' }),
        makeEl('option', { value: 'desktop', text: '桌面应用 (desktop)' }),
        makeEl('option', { value: 'other', text: '其他工具 (other)' }),
      ]); cat.value = p.category || 'mobile';
      const status = makeEl('select', { class: 'select' }, [
        makeEl('option', { value: 'completed', text: '已完成' }),
        makeEl('option', { value: 'in-progress', text: '进行中' }),
        makeEl('option', { value: 'planned', text: '计划中' }),
      ]); status.value = p.status || 'completed';
      const tech = makeEl('input', { class: 'input', value: (p.techStack || []).join(', '), placeholder: 'Swift, SwiftUI, Metal' });
      const srcUrl = makeEl('input', { class: 'input', value: p.sourceCode || '', placeholder: 'https://github.com/...' });
      const visitUrl = makeEl('input', { class: 'input', value: p.visitUrl || '', placeholder: '可选演示网址' });
      const feat = makeEl('input', { type: 'checkbox' }); feat.checked = Boolean(p.featured);

      const form = makeEl('form', {
        onsubmit: async (e) => {
          e.preventDefault();
          const updated = {
            ...p,
            title: title.value.trim(),
            description: desc.value.trim(),
            category: cat.value,
            status: status.value,
            techStack: tech.value.split(/[,，]/).map((s) => s.trim()).filter(Boolean),
            sourceCode: srcUrl.value.trim() || undefined,
            visitUrl: visitUrl.value.trim() || undefined,
            featured: feat.checked,
          };
          if (!updated.sourceCode) delete updated.sourceCode;
          if (!updated.visitUrl) delete updated.visitUrl;
          if (isNew) list.unshift(updated); else list[idx] = updated;
          await writeRepoFile('src/data/projects.ts', replaceAssignedLiteral(files['src/data/projects.ts'].content, 'projectsData', list), `${isNew ? 'Add' : 'Update'} project ${updated.title}`);
          toast('项目已保存！', 'ok');
          close();
          loadProjects(true);
        },
      }, [
        makeEl('div', { class: 'field' }, [makeEl('label', { text: '项目名称' }), title]),
        makeEl('div', { class: 'field' }, [makeEl('label', { text: '简介' }), desc]),
        makeEl('div', { class: 'field-row-2' }, [
          makeEl('div', { class: 'field' }, [makeEl('label', { text: '分类' }), cat]),
          makeEl('div', { class: 'field' }, [makeEl('label', { text: '状态' }), status]),
        ]),
        makeEl('div', { class: 'field' }, [makeEl('label', { text: '技术栈（逗号分隔）' }), tech]),
        makeEl('div', { class: 'field' }, [makeEl('label', { text: 'GitHub 源码链接' }), srcUrl]),
        makeEl('div', { class: 'field' }, [makeEl('label', { text: '访问 / 演示链接（可选）' }), visitUrl]),
        makeEl('label', { class: 'switch-row' }, [
          makeEl('span', { text: '设为精选项目' }),
          makeEl('span', { class: 'switch' }, [feat, makeEl('span', { class: 'switch-track' })]),
        ]),
        makeEl('div', { style: 'display:flex;justify-content:flex-end;gap:8px;margin-top:16px;' }, [
          makeEl('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: '取消', onclick: close }),
          makeEl('button', { class: 'btn btn-primary btn-sm', type: 'submit', text: '保存并发布' }),
        ]),
      ]);
      body.appendChild(form);
    });
  }

  // ======================== 5. 友情链接 ========================

  async function loadFriends(useMemory = false) {
    const grid = $('friends-grid');
    grid.textContent = '';
    try {
      const f = await readRepoFile('src/data/friends.ts', !useMemory);
      const list = extractAssignedLiteral(f.content, 'friendsData').value;
      list.forEach((fr, idx) => {
        grid.appendChild(makeEl('article', { class: `item-card${fr.hidden ? ' is-hidden-item' : ''}` }, [
          makeEl('div', { class: 'friend-head' }, [
            makeEl('img', { src: fr.imgurl || '', alt: fr.title, loading: 'lazy' }),
            makeEl('div', {}, [
              makeEl('div', { style: 'display:flex;align-items:center;gap:6px;flex-wrap:wrap;' }, [
                makeEl('h3', { text: fr.title }),
                fr.hidden ? makeEl('span', { class: 'badge warn', text: '已隐藏' }) : null,
              ]),
              makeEl('div', { style: 'font-size:11.5px;color:var(--muted);font-family:var(--mono);word-break:break-all;', text: fr.siteurl }),
            ]),
          ]),
          makeEl('p', { text: fr.desc || '' }),
          makeEl('div', { class: 'item-card-foot' }, [
            makeEl('div', { class: 'tag-row' }, (fr.tags || []).map((t) => makeEl('span', { class: 'tag', text: t }))),
            makeEl('div', { style: 'display:flex;gap:6px;' }, [
              makeEl('button', { class: 'btn btn-ghost btn-xs', type: 'button', text: '编辑', onclick: () => openFriendModal(list, idx) }),
              makeEl('button', {
                class: 'btn btn-ghost btn-xs', type: 'button', text: fr.hidden ? '显示' : '隐藏',
                onclick: () => toggleDataHidden('src/data/friends.ts', 'friendsData', (x) => x.id === fr.id, !fr.hidden, fr.title, loadFriends),
              }),
              makeEl('button', {
                class: 'btn btn-danger btn-xs', type: 'button', text: '删',
                onclick: async () => {
                  if (!confirm(`删除友链「${fr.title}」？`)) return;
                  list.splice(idx, 1);
                  await writeRepoFile('src/data/friends.ts', replaceAssignedLiteral(files['src/data/friends.ts'].content, 'friendsData', list), `Delete friend ${fr.title}`);
                  toast('已删除友链', 'ok');
                  loadFriends(true);
                },
              }),
            ]),
          ]),
        ]));
      });
    } catch (e) {
      grid.appendChild(makeEl('div', { class: 'empty-state', style: 'grid-column:1/-1;', text: `读取失败：${e.message}` }));
    }
  }

  function openFriendModal(list, idx = -1) {
    const isNew = idx < 0;
    const nextId = list.reduce((m, x) => Math.max(m, Number(x.id) || 0), 0) + 1;
    const fr = isNew ? { id: nextId, title: '', imgurl: '', desc: '', siteurl: '', tags: [] } : { ...list[idx] };
    openModal(isNew ? '添加友链' : `编辑友链 · ${fr.title}`, (body, close) => {
      const title = makeEl('input', { class: 'input', value: fr.title || '', required: true });
      const site = makeEl('input', { class: 'input', value: fr.siteurl || '', placeholder: 'https://...', required: true });
      const img = makeEl('input', { class: 'input', value: fr.imgurl || '', placeholder: 'https://.../avatar.png' });
      const desc = makeEl('input', { class: 'input', value: fr.desc || '' });
      const tags = makeEl('input', { class: 'input', value: (fr.tags || []).join(', '), placeholder: '朋友, 博客' });
      const form = makeEl('form', {
        onsubmit: async (e) => {
          e.preventDefault();
          const obj = { id: fr.id, title: title.value.trim(), imgurl: img.value.trim(), desc: desc.value.trim(), siteurl: site.value.trim(), tags: tags.value.split(/[,，]/).map((s) => s.trim()).filter(Boolean) };
          if (isNew) list.push(obj); else list[idx] = obj;
          await writeRepoFile('src/data/friends.ts', replaceAssignedLiteral(files['src/data/friends.ts'].content, 'friendsData', list), `${isNew ? 'Add' : 'Update'} friend ${obj.title}`);
          toast('友链已保存！', 'ok');
          close();
          loadFriends(true);
        },
      }, [
        makeEl('div', { class: 'field' }, [makeEl('label', { text: '站点名称' }), title]),
        makeEl('div', { class: 'field' }, [makeEl('label', { text: '网站地址' }), site]),
        makeEl('div', { class: 'field' }, [makeEl('label', { text: '头像链接' }), img]),
        makeEl('div', { class: 'field' }, [makeEl('label', { text: '一句话简介' }), desc]),
        makeEl('div', { class: 'field' }, [makeEl('label', { text: '标签（逗号分隔）' }), tags]),
        makeEl('div', { style: 'display:flex;justify-content:flex-end;gap:8px;margin-top:16px;' }, [
          makeEl('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: '取消', onclick: close }),
          makeEl('button', { class: 'btn btn-primary btn-sm', type: 'submit', text: '保存并发布' }),
        ]),
      ]);
      body.appendChild(form);
    });
  }

  // ======================== 6. 技能与时间轴 ========================

  async function loadCareer() {
    $('skills-grid').classList.toggle('hidden', activeCareerTab !== 'skills');
    $('timeline-list').classList.toggle('hidden', activeCareerTab !== 'timeline');
    $('career-add-btn').textContent = activeCareerTab === 'skills' ? '+ 添加技能' : '+ 添加里程碑';
    if (activeCareerTab === 'skills') await loadSkills(); else await loadTimeline();
  }

  async function loadSkills(useMemory = false) {
    const grid = $('skills-grid');
    grid.textContent = '';
    const f = await readRepoFile('src/data/skills.ts', !useMemory);
    const list = extractAssignedLiteral(f.content, 'skillsData').value;
    list.forEach((s, idx) => {
      grid.appendChild(makeEl('article', { class: `item-card${s.hidden ? ' is-hidden-item' : ''}` }, [
        makeEl('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:8px;' }, [
          makeEl('div', { style: 'display:flex;align-items:center;gap:6px;flex-wrap:wrap;' }, [
            makeEl('h3', { text: s.name }),
            s.hidden ? makeEl('span', { class: 'badge warn', text: '已隐藏' }) : null,
          ]),
          makeEl('span', { class: 'hue-swatch', style: `background:${s.color || '#9e78ea'}` }),
        ]),
        makeEl('p', { text: s.description }),
        makeEl('div', { class: 'item-card-foot' }, [
          makeEl('span', { class: 'badge blue', text: `${s.level} · ${(s.experience && s.experience.years) || 0}年` }),
          makeEl('div', { style: 'display:flex;gap:6px;' }, [
            makeEl('button', { class: 'btn btn-ghost btn-xs', type: 'button', text: '编辑', onclick: () => openSkillModal(list, idx) }),
            makeEl('button', {
              class: 'btn btn-ghost btn-xs', type: 'button', text: s.hidden ? '显示' : '隐藏',
              onclick: () => toggleDataHidden('src/data/skills.ts', 'skillsData', (x) => x.id === s.id, !s.hidden, s.name, loadSkills),
            }),
            makeEl('button', {
              class: 'btn btn-danger btn-xs', type: 'button', text: '删',
              onclick: async () => {
                if (!confirm(`删除技能「${s.name}」？`)) return;
                list.splice(idx, 1);
                await writeRepoFile('src/data/skills.ts', replaceAssignedLiteral(files['src/data/skills.ts'].content, 'skillsData', list), `Delete skill ${s.name}`);
                toast('已删除技能', 'ok');
                loadSkills(true);
              },
            }),
          ]),
        ]),
      ]));
    });
  }

  function openSkillModal(list, idx = -1) {
    const isNew = idx < 0;
    const s = isNew ? { id: `skill-${Date.now()}`, name: '', description: '', icon: 'mdi:code-tags', category: 'frontend', level: 'intermediate', experience: { years: 1, months: 0 }, color: '#9e78ea' } : { ...list[idx] };
    openModal(isNew ? '添加技能' : `编辑技能 · ${s.name}`, (body, close) => {
      const name = makeEl('input', { class: 'input', value: s.name || '', required: true });
      const desc = makeEl('textarea', { class: 'textarea', rows: '2' }); desc.value = s.description || '';
      const cat = makeEl('select', { class: 'select' }, ['frontend', 'backend', 'database', 'tools', 'other'].map((v) => makeEl('option', { value: v, text: v }))); cat.value = s.category || 'frontend';
      const level = makeEl('select', { class: 'select' }, ['beginner', 'intermediate', 'advanced', 'expert'].map((v) => makeEl('option', { value: v, text: v }))); level.value = s.level || 'intermediate';
      const years = makeEl('input', { class: 'input', type: 'number', min: '0', value: String((s.experience && s.experience.years) || 1) });
      const color = makeEl('input', { class: 'input', type: 'color', value: s.color || '#9e78ea', style: 'padding:4px;height:40px;' });
      const form = makeEl('form', {
        onsubmit: async (e) => {
          e.preventDefault();
          const obj = { ...s, name: name.value.trim(), description: desc.value.trim(), category: cat.value, level: level.value, experience: { years: Number(years.value) || 0, months: 0 }, color: color.value };
          if (isNew) list.push(obj); else list[idx] = obj;
          await writeRepoFile('src/data/skills.ts', replaceAssignedLiteral(files['src/data/skills.ts'].content, 'skillsData', list), `${isNew ? 'Add' : 'Update'} skill ${obj.name}`);
          toast('技能已保存！', 'ok');
          close();
          loadSkills(true);
        },
      }, [
        makeEl('div', { class: 'field' }, [makeEl('label', { text: '技能名称' }), name]),
        makeEl('div', { class: 'field' }, [makeEl('label', { text: '描述' }), desc]),
        makeEl('div', { class: 'field-row-2' }, [
          makeEl('div', { class: 'field' }, [makeEl('label', { text: '分类' }), cat]),
          makeEl('div', { class: 'field' }, [makeEl('label', { text: '熟练度' }), level]),
        ]),
        makeEl('div', { class: 'field-row-2' }, [
          makeEl('div', { class: 'field' }, [makeEl('label', { text: '使用年限' }), years]),
          makeEl('div', { class: 'field' }, [makeEl('label', { text: '主题色' }), color]),
        ]),
        makeEl('div', { style: 'display:flex;justify-content:flex-end;gap:8px;margin-top:16px;' }, [
          makeEl('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: '取消', onclick: close }),
          makeEl('button', { class: 'btn btn-primary btn-sm', type: 'submit', text: '保存并发布' }),
        ]),
      ]);
      body.appendChild(form);
    });
  }

  async function loadTimeline(useMemory = false) {
    const wrap = $('timeline-list');
    wrap.textContent = '';
    const f = await readRepoFile('src/data/timeline.ts', !useMemory);
    const list = extractAssignedLiteral(f.content, 'timelineData').value;
    list.forEach((t, idx) => {
      wrap.appendChild(makeEl('div', { class: `tl-item${t.hidden ? ' is-hidden-item' : ''}` }, [
        makeEl('div', {}, [
          makeEl('div', { style: 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;' }, [
            makeEl('span', { class: 'tl-date', text: `${t.startDate}${t.endDate ? ` — ${t.endDate}` : ''}` }),
            t.hidden ? makeEl('span', { class: 'badge warn', text: '已隐藏' }) : null,
          ]),
          makeEl('h3', { style: 'margin:4px 0;', text: t.title }),
          makeEl('p', { style: 'margin:0;font-size:13.5px;color:var(--text-2);', text: t.description }),
        ]),
        makeEl('div', { style: 'display:flex;gap:6px;flex-shrink:0;' }, [
          makeEl('button', { class: 'btn btn-ghost btn-xs', type: 'button', text: '编辑', onclick: () => openTimelineModal(list, idx) }),
          makeEl('button', {
            class: 'btn btn-ghost btn-xs', type: 'button', text: t.hidden ? '显示' : '隐藏',
            onclick: () => toggleDataHidden('src/data/timeline.ts', 'timelineData', (x) => x.id === t.id, !t.hidden, t.title, loadTimeline),
          }),
          makeEl('button', {
            class: 'btn btn-danger btn-xs', type: 'button', text: '删',
            onclick: async () => {
              if (!confirm(`删除「${t.title}」？`)) return;
              list.splice(idx, 1);
              await writeRepoFile('src/data/timeline.ts', replaceAssignedLiteral(files['src/data/timeline.ts'].content, 'timelineData', list), `Delete timeline ${t.title}`);
              toast('已删除里程碑', 'ok');
              loadTimeline(true);
            },
          }),
        ]),
      ]));
    });
  }

  function openTimelineModal(list, idx = -1) {
    const isNew = idx < 0;
    const t = isNew ? { id: `tl-${Date.now()}`, title: '', description: '', type: 'project', startDate: today(), skills: [], icon: 'material-symbols:rocket-launch', color: '#EC4899' } : { ...list[idx] };
    openModal(isNew ? '添加里程碑' : `编辑 · ${t.title}`, (body, close) => {
      const title = makeEl('input', { class: 'input', value: t.title || '', required: true });
      const desc = makeEl('textarea', { class: 'textarea', rows: '3', required: true }); desc.value = t.description || '';
      const start = makeEl('input', { class: 'input', type: 'date', value: t.startDate || today(), required: true });
      const type = makeEl('select', { class: 'select' }, ['project', 'achievement', 'education', 'work'].map((v) => makeEl('option', { value: v, text: v }))); type.value = t.type || 'project';
      const color = makeEl('input', { class: 'input', type: 'color', value: t.color || '#EC4899', style: 'padding:4px;height:40px;' });
      const form = makeEl('form', {
        onsubmit: async (e) => {
          e.preventDefault();
          const obj = { ...t, title: title.value.trim(), description: desc.value.trim(), startDate: start.value, type: type.value, color: color.value };
          if (isNew) list.unshift(obj); else list[idx] = obj;
          await writeRepoFile('src/data/timeline.ts', replaceAssignedLiteral(files['src/data/timeline.ts'].content, 'timelineData', list), `${isNew ? 'Add' : 'Update'} timeline ${obj.title}`);
          toast('里程碑已保存！', 'ok');
          close();
          loadTimeline(true);
        },
      }, [
        makeEl('div', { class: 'field' }, [makeEl('label', { text: '标题' }), title]),
        makeEl('div', { class: 'field' }, [makeEl('label', { text: '说明' }), desc]),
        makeEl('div', { class: 'field-row-3' }, [
          makeEl('div', { class: 'field' }, [makeEl('label', { text: '日期' }), start]),
          makeEl('div', { class: 'field' }, [makeEl('label', { text: '类型' }), type]),
          makeEl('div', { class: 'field' }, [makeEl('label', { text: '配色' }), color]),
        ]),
        makeEl('div', { style: 'display:flex;justify-content:flex-end;gap:8px;margin-top:16px;' }, [
          makeEl('button', { class: 'btn btn-ghost btn-sm', type: 'button', text: '取消', onclick: close }),
          makeEl('button', { class: 'btn btn-primary btn-sm', type: 'submit', text: '保存并发布' }),
        ]),
      ]);
      body.appendChild(form);
    });
  }

  // ======================== 7. 外观与资料（零代码可视化） ========================

  let draftSocials = [];

  function renderSocialsEditor() {
    const wrap = $('cfg-socials-list');
    wrap.textContent = '';
    draftSocials.forEach((s, idx) => {
      const nameIn = makeEl('input', { class: 'input', type: 'text', value: s.name || '', placeholder: 'GitHub', oninput: () => { s.name = nameIn.value; } });
      const iconIn = makeEl('input', { class: 'input', type: 'text', value: s.icon || 'fa7-brands:github', placeholder: '图标名', oninput: () => { s.icon = iconIn.value; } });
      const urlIn = makeEl('input', { class: 'input', type: 'text', value: s.url || '', placeholder: 'https://...', oninput: () => { s.url = urlIn.value; } });
      const del = makeEl('button', {
        class: 'btn btn-danger btn-xs', type: 'button', text: '删',
        onclick: () => { draftSocials.splice(idx, 1); renderSocialsEditor(); },
      });
      wrap.appendChild(makeEl('div', { class: 'social-editor-row' }, [nameIn, iconIn, urlIn, del]));
    });
  }

  async function loadAppearance() {
    try {
      const [profF, siteF, annF, pioF] = await Promise.all([
        readRepoFile('src/config/profileConfig.ts', true),
        readRepoFile('src/config/siteConfig.ts', true),
        readRepoFile('src/config/announcementConfig.ts', true),
        readRepoFile('src/config/pioConfig.ts', true),
      ]);
      const prof = extractAssignedLiteral(profF.content, 'profileConfig').value;
      $('cfg-prof-name').value = prof.name || '';
      $('cfg-prof-bio').value = prof.bio || '';
      $('cfg-prof-tw').checked = Boolean(prof.typewriter && prof.typewriter.enable);
      draftSocials = (prof.links || []).map((x) => ({ ...x }));
      renderSocialsEditor();

      const s = siteF.content;
      const getStr = (txt, key) => {
        const m = txt.match(new RegExp(`\\b${key}\\s*:\\s*"((?:\\\\.|[^"\\\\])*)"`));
        return m ? JSON.parse(`"${m[1]}"`) : '';
      };
      const getNum = (txt, key, d) => {
        const m = txt.match(new RegExp(`\\b${key}\\s*:\\s*(\\d+)`));
        return m ? Number(m[1]) : d;
      };
      $('cfg-site-title').value = getStr(s, 'title');
      $('cfg-site-sub').value = getStr(s, 'subtitle');
      const navSec = extractSection(s, 'navbarTitle');
      $('cfg-nav-text').value = navSec ? getStr(navSec.text, 'text') : '';
      const hue = getNum(s, 'hue', 330);
      $('cfg-hue').value = String(hue);
      updateHuePreview(hue);
      const htSec = extractSection(s, 'homeText');
      if (htSec) {
        $('cfg-banner-title').value = getStr(htSec.text, 'title');
        const subMatch = htSec.text.match(/subtitle\s*:\s*(\[[\s\S]*?\])/);
        if (subMatch) {
          $('cfg-banner-subs').value = parseTsLiteral(subMatch[1]).value.join('\n');
        }
      }

      const fpSec = extractSection(s, 'featurePages');
      const fpWrap = $('feature-toggles-grid');
      fpWrap.textContent = '';
      FEATURE_LABELS.forEach((ft) => {
        const checked = fpSec ? new RegExp(`\\b${ft.key}\\s*:\\s*true`).test(fpSec.text) : true;
        const cb = makeEl('input', { type: 'checkbox', 'data-feature': ft.key });
        cb.checked = checked;
        fpWrap.appendChild(makeEl('label', { class: 'switch-row' }, [
          makeEl('span', {}, [ft.name, makeEl('small', { text: ft.desc })]),
          makeEl('span', { class: 'switch' }, [cb, makeEl('span', { class: 'switch-track' })]),
        ]));
      });

      const ann = extractAssignedLiteral(annF.content, 'announcementConfig').value;
      $('cfg-ann-title').value = ann.title || '';
      $('cfg-ann-content').value = ann.content || '';
      $('cfg-ann-closable').checked = Boolean(ann.closable);

      const pio = extractAssignedLiteral(pioF.content, 'pioConfig').value;
      $('cfg-pio-enable').checked = Boolean(pio.enable);
      $('cfg-pio-pos').value = pio.position || 'left';
      $('cfg-pio-mobile').checked = Boolean(pio.hiddenOnMobile);
      $('cfg-pio-welcome').value = (pio.dialog && pio.dialog.welcome) || '';
    } catch (e) {
      toast(`加载设置失败：${e.message}`, 'err');
    }
  }

  function updateHuePreview(hue) {
    $('cfg-hue-val').textContent = String(hue);
    $('cfg-hue-swatch').style.background = `hsl(${hue}, 78%, 63%)`;
  }

  // ======================== 8. 图片库 & 9. 发布状态 ========================

  async function loadMedia() {
    const grid = $('media-grid');
    grid.textContent = '';
    try {
      const items = await gh(`/contents/${encPath(MEDIA_DIR)}?ref=${encodeURIComponent(session.branch)}`);
      if (!Array.isArray(items) || !items.length) {
        grid.appendChild(makeEl('div', { class: 'empty-state', style: 'grid-column:1/-1;', text: '图库还是空的，拖拽上传第一张图片吧~' }));
        return;
      }
      items.filter((x) => x.type === 'file' && /\.(png|jpe?g|webp|gif|svg)$/i.test(x.name)).forEach((item) => {
        grid.appendChild(makeEl('div', { class: 'media-card' }, [
          makeEl('img', { src: item.download_url || `/images/uploads/${item.name}`, alt: item.name, loading: 'lazy' }),
          makeEl('div', { class: 'media-body' }, [
            makeEl('div', { class: 'media-name', text: item.name }),
            makeEl('button', {
              class: 'btn btn-ghost btn-xs', type: 'button', text: '复制 Markdown',
              onclick: async () => {
                const md = `![${item.name}](/images/uploads/${item.name})`;
                try { await navigator.clipboard.writeText(md); toast('已复制图片链接', 'ok'); } catch { prompt('复制：', md); }
              },
            }),
          ]),
        ]));
      });
    } catch (e) {
      grid.appendChild(makeEl('div', { class: 'empty-state', style: 'grid-column:1/-1;', text: /404|Not Found/i.test(e.message) ? '上传第一张图片时会自动创建图库目录' : `读取失败：${e.message}` }));
    }
  }

  async function uploadImage(file) {
    if (!file || !file.type.startsWith('image/')) return toast('请选择图片文件', 'err');
    if (file.size > 5 * 1024 * 1024) return toast('图片超过 5MB，建议先压缩', 'err');
    const clean = file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'image.png';
    const name = `${Date.now().toString(36)}-${clean}`;
    toast(`正在上传 ${name}…`);
    try {
      const b64 = bytesToB64(new Uint8Array(await file.arrayBuffer()));
      await writeRepoFile(`${MEDIA_DIR}/${name}`, b64, `Upload image ${name}`, true);
      try { await navigator.clipboard.writeText(`![${clean}](/images/uploads/${name})`); } catch {}
      toast('上传成功，Markdown 链接已复制！', 'ok');
      loadMedia();
    } catch (e) {
      toast(`上传失败：${e.message}`, 'err');
    }
  }

  async function loadDeploys(containerId = 'deploys-list', limit = 10) {
    const list = $(containerId);
    list.textContent = '';
    try {
      const data = await gh(`/actions/runs?per_page=${limit}`);
      const runs = (data && data.workflow_runs) || [];
      if (!runs.length) {
        list.appendChild(makeEl('div', { class: 'empty-state', text: '暂无构建记录' }));
        return;
      }
      runs.forEach((r) => {
        const badge = r.status === 'completed' && r.conclusion === 'success'
          ? makeEl('span', { class: 'badge ok', text: '已上线' })
          : r.status === 'completed'
            ? makeEl('span', { class: 'badge err', text: r.conclusion || '失败' })
            : makeEl('span', { class: 'badge warn', text: '构建中' });
        list.appendChild(makeEl('div', { class: 'run-item' }, [
          makeEl('div', {}, [
            makeEl('div', { style: 'font-weight:700;font-size:13.5px;', text: r.display_title || r.name }),
            makeEl('div', { style: 'font-size:11.5px;color:var(--muted);font-family:var(--mono);', text: new Date(r.created_at).toLocaleString('zh-CN') }),
          ]),
          makeEl('div', { style: 'display:flex;align-items:center;gap:8px;' }, [
            badge,
            makeEl('a', { class: 'btn btn-ghost btn-xs', href: r.html_url, target: '_blank', rel: 'noopener noreferrer', text: '日志 ↗' }),
          ]),
        ]));
      });
    } catch (e) {
      list.appendChild(makeEl('div', { class: 'empty-state', text: `无法读取构建记录：${e.message}` }));
    }
  }

  // ======================== 事件绑定 ========================

  function bindEvents() {
    document.querySelectorAll('[data-theme-toggle]').forEach((b) => {
      b.addEventListener('click', () => {
        const dark = document.documentElement.getAttribute('data-theme') === 'dark';
        if (dark) { document.documentElement.removeAttribute('data-theme'); localStorage.setItem(THEME_KEY, 'light'); }
        else { document.documentElement.setAttribute('data-theme', 'dark'); localStorage.setItem(THEME_KEY, 'dark'); }
      });
    });

    // 首次绑定
    $('setup-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      setError('setup-error', '');
      const parts = $('setup-repo').value.trim().split('/');
      if (parts.length !== 2) return setError('setup-error', '仓库格式应为 owner/repo');
      const [owner, repo] = parts;
      const branch = $('setup-branch').value.trim() || DEFAULT_BRANCH;
      const token = $('setup-token').value.trim();
      const p1 = $('setup-password').value;
      const p2 = $('setup-password2').value;
      if (p1.length < 6) return setError('setup-error', '登录密码至少需要 6 位');
      if (p1 !== p2) return setError('setup-error', '两次输入的密码不一致');
      const btn = $('setup-submit');
      btn.disabled = true; btn.textContent = '验证中…';
      try {
        await gh('', {}, token, `${owner}/${repo}`);
        await gh(`/branches/${encodeURIComponent(branch)}`, {}, token, `${owner}/${repo}`);
        session = { token, owner, repo, branch };
        saveVault(await encryptVault(session, p1));
        $('setup-form').reset();
        toast('绑定成功！已用你的密码加密保存', 'ok');
        enterApp();
      } catch (err) {
        setError('setup-error', `验证失败：${err.message}`);
      } finally {
        btn.disabled = false; btn.textContent = '验证并进入管理中心';
      }
    });

    // 登录
    $('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      setError('login-error', '');
      const vault = loadVault();
      if (!vault) return showView('setup-view');
      const btn = $('login-submit');
      btn.disabled = true; btn.textContent = '解锁中…';
      try {
        session = await decryptVault(vault, $('login-password').value);
        $('login-password').value = '';
        enterApp();
      } catch {
        setError('login-error', '密码错误，无法解锁本地凭证');
      } finally {
        btn.disabled = false; btn.textContent = '解锁进入后台';
      }
    });

    $('login-reset-btn').addEventListener('click', () => {
      if (confirm('清除本机加密绑定并重新设置 Token 吗？')) { clearVault(); session = null; showView('setup-view'); }
    });
    ['setup-import-btn', 'login-import-btn', 'settings-import-btn'].forEach((id) => $(id).addEventListener('click', () => $('import-file-input').click()));
    $('import-file-input').addEventListener('change', (e) => {
      const f = e.target.files[0]; e.target.value = '';
      if (!f) return;
      f.text().then((txt) => {
        try {
          const obj = JSON.parse(txt);
          if (!obj.salt || !obj.iv || !obj.ct) throw new Error('格式无效');
          saveVault(obj);
          toast('备份导入成功，请输入原密码登录', 'ok');
          showView('login-view');
        } catch (err) { toast(`导入失败：${err.message}`, 'err'); }
      });
    });

    $('lock-btn').addEventListener('click', () => {
      session = null; activePost = null;
      Object.keys(files).forEach((k) => delete files[k]);
      showView(loadVault() ? 'login-view' : 'setup-view');
    });

    // 导航与快捷跳转
    document.querySelectorAll('.nav-item').forEach((b) => b.addEventListener('click', () => switchSection(b.dataset.section)));
    document.querySelectorAll('[data-goto]').forEach((b) => b.addEventListener('click', () => switchSection(b.dataset.goto)));
    document.querySelectorAll('[data-go-new-post]').forEach((b) => b.addEventListener('click', openNewPostModal));
    document.querySelectorAll('[data-raw-file]').forEach((b) => b.addEventListener('click', () => openRawFileModal(b.dataset.rawFile)));
    $('ov-refresh-btn').addEventListener('click', loadOverview);

    // 弹窗背景关闭
    $('modal-backdrop').addEventListener('click', (e) => { if (e.target === $('modal-backdrop')) closeModal(); });

    // 文章
    $('post-search').addEventListener('input', (e) => renderPostCards(e.target.value));
    $('refresh-posts-btn').addEventListener('click', loadPosts);
    $('new-post-btn').addEventListener('click', openNewPostModal);
    $('post-back-btn').addEventListener('click', () => { $('posts-list-view').classList.remove('hidden'); $('posts-editor-view').classList.add('hidden'); loadPosts(); });
    $('post-save-btn').addEventListener('click', savePost);
    $('post-hide-btn').addEventListener('click', async () => {
      if (!activePost || activePost.isNew) return;
      $('pf-draft').checked = !$('pf-draft').checked;
      syncPostHideBtn();
      await savePost();
    });
    $('pf-draft').addEventListener('change', syncPostHideBtn);
    $('post-delete-btn').addEventListener('click', removePost);
    $('post-body-editor').addEventListener('input', (e) => renderPreview($('post-live-preview'), e.target.value));
    document.querySelectorAll('[data-md]').forEach((b) => b.addEventListener('click', () => insertMdSnippet(b.dataset.md)));

    // 日记 / 项目 / 友链
    $('diary-form').addEventListener('submit', publishDiary);
    $('add-project-btn').addEventListener('click', async () => {
      const f = await readRepoFile('src/data/projects.ts', true);
      openProjectModal(extractAssignedLiteral(f.content, 'projectsData').value, -1);
    });
    $('add-friend-btn').addEventListener('click', async () => {
      const f = await readRepoFile('src/data/friends.ts', true);
      openFriendModal(extractAssignedLiteral(f.content, 'friendsData').value, -1);
    });

    // 技能 / 时间轴
    document.querySelectorAll('[data-career-tab]').forEach((b) => b.addEventListener('click', () => {
      activeCareerTab = b.dataset.careerTab;
      document.querySelectorAll('[data-career-tab]').forEach((t) => t.classList.toggle('is-active', t === b));
      loadCareer();
    }));
    $('career-raw-btn').addEventListener('click', () => openRawFileModal(activeCareerTab === 'skills' ? 'src/data/skills.ts' : 'src/data/timeline.ts'));
    $('career-add-btn').addEventListener('click', async () => {
      if (activeCareerTab === 'skills') {
        const f = await readRepoFile('src/data/skills.ts', true);
        openSkillModal(extractAssignedLiteral(f.content, 'skillsData').value, -1);
      } else {
        const f = await readRepoFile('src/data/timeline.ts', true);
        openTimelineModal(extractAssignedLiteral(f.content, 'timelineData').value, -1);
      }
    });

    // 外观与资料保存
    $('cfg-hue').addEventListener('input', (e) => updateHuePreview(e.target.value));
    $('add-social-btn').addEventListener('click', () => { draftSocials.push({ name: 'Bilibili', icon: 'fa7-brands:bilibili', url: 'https://' }); renderSocialsEditor(); });
    $('save-profile-btn').addEventListener('click', async () => {
      try {
        const f = await readRepoFile('src/config/profileConfig.ts', true);
        const prof = extractAssignedLiteral(f.content, 'profileConfig').value;
        prof.name = $('cfg-prof-name').value.trim();
        prof.bio = $('cfg-prof-bio').value.trim();
        prof.typewriter = { ...(prof.typewriter || { speed: 80 }), enable: $('cfg-prof-tw').checked };
        prof.links = draftSocials.filter((s) => s.name && s.url);
        await writeRepoFile('src/config/profileConfig.ts', replaceAssignedLiteral(f.content, 'profileConfig', prof), 'Update profileConfig');
        toast('个人资料已保存！', 'ok');
      } catch (e) { toast(`保存失败：${e.message}`, 'err'); }
    });
    $('save-site-btn').addEventListener('click', async () => {
      try {
        let src = (await readRepoFile('src/config/siteConfig.ts', true)).content;
        src = replacePropValue(src, 'title', JSON.stringify($('cfg-site-title').value.trim()));
        src = replacePropValue(src, 'subtitle', JSON.stringify($('cfg-site-sub').value.trim()));
        src = replaceInSection(src, 'navbarTitle', 'text', JSON.stringify($('cfg-nav-text').value.trim()));
        src = replaceInSection(src, 'themeColor', 'hue', String(Number($('cfg-hue').value) || 330));
        src = replaceInSection(src, 'homeText', 'title', JSON.stringify($('cfg-banner-title').value.trim()));
        const subs = $('cfg-banner-subs').value.split('\n').map((s) => s.trim()).filter(Boolean);
        const ht = extractSection(src, 'homeText');
        if (ht && subs.length) {
          const updatedHt = ht.text.replace(/subtitle\s*:\s*\[[\s\S]*?\]/, `subtitle: ${JSON.stringify(subs, null, 2)}`);
          src = src.slice(0, ht.start) + updatedHt + src.slice(ht.end);
        }
        await writeRepoFile('src/config/siteConfig.ts', src, 'Update site appearance');
        toast('站点外观已保存，约 1 分钟后生效！', 'ok');
      } catch (e) { toast(`保存失败：${e.message}`, 'err'); }
    });
    $('save-features-btn').addEventListener('click', async () => {
      try {
        let src = (await readRepoFile('src/config/siteConfig.ts', true)).content;
        document.querySelectorAll('[data-feature]').forEach((cb) => {
          src = replaceInSection(src, 'featurePages', cb.dataset.feature, String(cb.checked));
        });
        await writeRepoFile('src/config/siteConfig.ts', src, 'Update feature page toggles');
        toast('特色页面开关已保存！', 'ok');
      } catch (e) { toast(`保存失败：${e.message}`, 'err'); }
    });
    $('save-ann-btn').addEventListener('click', async () => {
      try {
        const f = await readRepoFile('src/config/announcementConfig.ts', true);
        const ann = extractAssignedLiteral(f.content, 'announcementConfig').value;
        ann.title = $('cfg-ann-title').value.trim();
        ann.content = $('cfg-ann-content').value.trim();
        ann.closable = $('cfg-ann-closable').checked;
        await writeRepoFile('src/config/announcementConfig.ts', replaceAssignedLiteral(f.content, 'announcementConfig', ann), 'Update announcement');
        toast('公告已保存！', 'ok');
      } catch (e) { toast(`保存失败：${e.message}`, 'err'); }
    });
    $('save-pio-btn').addEventListener('click', async () => {
      try {
        const f = await readRepoFile('src/config/pioConfig.ts', true);
        const pio = extractAssignedLiteral(f.content, 'pioConfig').value;
        pio.enable = $('cfg-pio-enable').checked;
        pio.position = $('cfg-pio-pos').value;
        pio.hiddenOnMobile = $('cfg-pio-mobile').checked;
        pio.dialog = { ...(pio.dialog || {}), welcome: $('cfg-pio-welcome').value.trim() };
        await writeRepoFile('src/config/pioConfig.ts', replaceAssignedLiteral(f.content, 'pioConfig', pio), 'Update Pio mascot config');
        toast('看板娘设置已保存！', 'ok');
      } catch (e) { toast(`保存失败：${e.message}`, 'err'); }
    });

    // 图片 & 构建 & 安全
    const dz = $('media-dropzone');
    dz.addEventListener('click', () => $('media-file-input').click());
    dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('is-drag'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('is-drag'));
    dz.addEventListener('drop', (e) => { e.preventDefault(); dz.classList.remove('is-drag'); if (e.dataTransfer.files[0]) uploadImage(e.dataTransfer.files[0]); });
    $('media-file-input').addEventListener('change', (e) => { if (e.target.files[0]) uploadImage(e.target.files[0]); e.target.value = ''; });
    $('refresh-media-btn').addEventListener('click', loadMedia);
    $('refresh-deploys-btn').addEventListener('click', () => loadDeploys('deploys-list', 10));

    $('export-vault-btn').addEventListener('click', () => {
      const v = loadVault();
      if (!v) return toast('没有可导出的配置', 'err');
      const a = makeEl('a', { href: URL.createObjectURL(new Blob([JSON.stringify(v, null, 2)], { type: 'application/json' })), download: 'starryskyehk-admin-vault.json' });
      a.click();
      toast('已导出加密备份文件', 'ok');
    });
    $('change-pw-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const p1 = $('new-pw-1').value;
      const p2 = $('new-pw-2').value;
      if (p1.length < 6) return toast('新密码至少 6 位', 'err');
      if (p1 !== p2) return toast('两次输入的密码不一致', 'err');
      saveVault(await encryptVault(session, p1));
      $('change-pw-form').reset();
      toast('登录密码已更新', 'ok');
    });
    $('test-conn-btn').addEventListener('click', async () => {
      try {
        await gh('');
        toast('GitHub 连接正常！', 'ok');
      } catch (e) { toast(`连接失败：${e.message}`, 'err'); }
    });
    $('disconnect-btn').addEventListener('click', () => {
      if (!confirm('确定清除当前浏览器的本地绑定吗？')) return;
      clearVault(); session = null; showView('setup-view'); toast('已清除本地绑定', 'ok');
    });
  }

  window.addEventListener('DOMContentLoaded', () => {
    bindEvents();
    $('setup-repo').value = DEFAULT_REPO;
    $('setup-branch').value = DEFAULT_BRANCH;
    showView(loadVault() ? 'login-view' : 'setup-view');
  });
})();

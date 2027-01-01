/**
 * StarrySkyehk /admin/ 纯前端加密管理后台
 * ---------------------------------------------------------
 * 安全机制：
 *   - 源码不包含任何明文密码或 GitHub Token。
 *   - 首次绑定时使用浏览器原生 WebCrypto (PBKDF2-SHA256 + AES-256-GCM)
 *     将 GitHub Fine-grained Token 加密后存入 localStorage。
 *   - 解密后的 Token 仅保存在当前标签页内存中，点击“锁定”或刷新页面即清除。
 */
(() => {
  'use strict';

  const VAULT_KEY = 'mizuki_admin_vault_v1';
  const THEME_KEY = 'starry_theme';
  const PBKDF2_ITER = 210000;
  const DEFAULT_REPO = 'StarrySkyehk/starryskyehk.github.io';
  const DEFAULT_BRANCH = 'main';
  const MEDIA_DIR = 'public/images/uploads';
  const POSTS_DIR = 'src/content/posts';

  const QUICK_FILES = [
    { label: '关于页面', path: 'src/content/spec/about.md', desc: '个人简介与关于本站' },
    { label: '项目作品', path: 'src/data/projects.ts', desc: '编辑 /projects/ 展示项目' },
    { label: '技能栈', path: 'src/data/skills.ts', desc: '编辑 /skills/ 技能卡片' },
    { label: '时间轴', path: 'src/data/timeline.ts', desc: '编辑 /timeline/ 里程碑' },
    { label: '日记动态', path: 'src/data/diary.ts', desc: '编辑 /diary/ 短动态' },
    { label: '追番列表', path: 'src/data/anime.ts', desc: '编辑 /anime/ 本地番剧' },
    { label: '友情链接', path: 'src/data/friends.ts', desc: '编辑 /friends/ 友链卡片' },
    { label: '我的设备', path: 'src/data/devices.ts', desc: '编辑 /devices/ 设备清单' },
    { label: '站点设置', path: 'src/config/siteConfig.ts', desc: '标题、域名、语言、主题色与页面开关' },
    { label: '个人资料', path: 'src/config/profileConfig.ts', desc: '昵称、简介、头像与社交链接' },
    { label: '公告栏', path: 'src/config/announcementConfig.ts', desc: '侧边栏欢迎公告' },
    { label: '导航菜单', path: 'src/config/navBarConfig.ts', desc: '顶栏菜单与下拉链接' },
    { label: '看板娘 Pio', path: 'src/config/pioConfig.ts', desc: '开关、位置与对话文案' },
    { label: '页脚注入', path: 'src/config/footerConfig.ts', desc: '自定义页脚 HTML 链接' },
  ];

  // 运行时内存态（刷新页面自动清空）
  let session = null; // { token, owner, repo, branch }
  let postsCache = []; // [{ path, name, sha }]
  let activePost = null; // { path, sha, isNew, originalContent }
  let activeQuickFile = null; // { path, sha, originalContent }

  const $ = (id) => document.getElementById(id);

  // ======================== 工具函数 ========================

  function showToast(msg, type = '') {
    const wrap = $('toast-wrap');
    const div = document.createElement('div');
    div.className = `toast ${type}`;
    div.textContent = msg;
    wrap.appendChild(div);
    setTimeout(() => div.remove(), 3400);
  }

  function setError(id, msg) {
    const el = $(id);
    if (!el) return;
    if (!msg) {
      el.textContent = '';
      el.classList.add('hidden');
    } else {
      el.textContent = msg;
      el.classList.remove('hidden');
    }
  }

  function bytesToB64(bytes) {
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  function b64ToBytes(b64) {
    const clean = b64.replace(/\s+/g, '');
    const bin = atob(clean);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) {
      out[i] = bin.charCodeAt(i);
    }
    return out;
  }

  function utf8ToB64(str) {
    return bytesToB64(new TextEncoder().encode(str));
  }

  function b64ToUtf8(b64) {
    return new TextDecoder('utf-8').decode(b64ToBytes(b64));
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeUrl(url) {
    const trimmed = String(url || '').trim();
    if (/^(https?:\/\/|\/)/i.test(trimmed)) return trimmed;
    return '#';
  }

  // 安全极简 Markdown 预览渲染器（先 HTML 转义再替换，避免 XSS）
  function renderMarkdownPreview(raw) {
    let src = raw || '';
    let frontmatter = '';
    const fmMatch = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
    if (fmMatch) {
      frontmatter = fmMatch[1];
      src = src.slice(fmMatch[0].length);
    }

    const codeBlocks = [];
    src = src.replace(/```([\w-]*)\r?\n([\s\S]*?)```/g, (_, lang, code) => {
      const idx = codeBlocks.length;
      codeBlocks.push(`<pre><code>${escapeHtml(code.replace(/\n$/, ''))}</code></pre>`);
      return `\u0000CODE_${idx}\u0000`;
    });

    let html = escapeHtml(src);

    // 内联代码
    html = html.replace(/`([^`\n]+)`/g, (_, c) => `<code>${c}</code>`);
    // 标题
    html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
    html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
    html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');
    // 引用
    html = html.replace(/^&gt; (.+)$/gm, '<blockquote>$1</blockquote>');
    // 粗体 / 斜体
    html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
    // 图片与链接
    html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt, url) => `<img src="${escapeHtml(safeUrl(url))}" alt="${alt}" />`);
    html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, text, url) => `<a href="${escapeHtml(safeUrl(url))}" target="_blank" rel="noopener noreferrer">${text}</a>`);
    // 列表与分段
    html = html.replace(/(?:^- .+(?:\n|$))+/gm, (block) => {
      const items = block.trim().split('\n').map((l) => `<li>${l.replace(/^- /, '')}</li>`).join('');
      return `<ul>${items}</ul>`;
    });
    html = html.replace(/\n{2,}/g, '</p><p>');
    html = `<p>${html}</p>`.replace(/<p>\s*<(h[1-3]|ul|blockquote)/g, '<$1').replace(/<\/(h[1-3]|ul|blockquote)>\s*<\/p>/g, '</$1>');
    html = html.replace(/\u0000CODE_(\d+)\u0000/g, (_, i) => codeBlocks[Number(i)] || '');

    const pane = $('post-preview');
    pane.textContent = '';
    if (frontmatter) {
      const pre = document.createElement('pre');
      const code = document.createElement('code');
      code.textContent = `--- Frontmatter ---\n${frontmatter}`;
      pre.appendChild(code);
      pane.appendChild(pre);
    }
    const body = document.createElement('div');
    body.innerHTML = html;
    pane.appendChild(body);
  }

  function todayDate() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  }

  // ======================== WebCrypto 加密金库 ========================

  async function deriveKey(password, salt, iterations = PBKDF2_ITER) {
    const mat = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(password),
      'PBKDF2',
      false,
      ['deriveKey'],
    );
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
    const plain = new TextEncoder().encode(JSON.stringify(payload));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain));
    return {
      v: 1,
      iter: PBKDF2_ITER,
      salt: bytesToB64(salt),
      iv: bytesToB64(iv),
      ct: bytesToB64(ct),
    };
  }

  async function decryptVault(vault, password) {
    const salt = b64ToBytes(vault.salt);
    const iv = b64ToBytes(vault.iv);
    const ct = b64ToBytes(vault.ct);
    const key = await deriveKey(password, salt, vault.iter || PBKDF2_ITER);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
    return JSON.parse(new TextDecoder('utf-8').decode(plain));
  }

  function loadVault() {
    try {
      const raw = localStorage.getItem(VAULT_KEY);
      if (!raw) return null;
      const obj = JSON.parse(raw);
      return obj && obj.salt && obj.iv && obj.ct ? obj : null;
    } catch {
      return null;
    }
  }

  function saveVault(vault) {
    localStorage.setItem(VAULT_KEY, JSON.stringify(vault));
  }

  function clearVault() {
    localStorage.removeItem(VAULT_KEY);
  }

  // ======================== GitHub REST API ========================

  function encodeRepoPath(path) {
    return path.split('/').map(encodeURIComponent).join('/');
  }

  async function ghRequest(endpoint, options = {}, overrideToken = null, overrideRepo = null) {
    const token = overrideToken || (session && session.token);
    const repoPath = overrideRepo || `${session.owner}/${session.repo}`;
    const url = endpoint.startsWith('https://')
      ? endpoint
      : `https://api.github.com/repos/${repoPath}${endpoint}`;

    const res = await fetch(url, {
      ...options,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {}),
      },
    });

    if (res.status === 204) return null;
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const msg = (data && data.message) ? data.message : `HTTP ${res.status}`;
      throw new Error(msg);
    }
    return data;
  }

  async function verifyRepoAccess(owner, repo, branch, token) {
    const info = await ghRequest('', {}, token, `${owner}/${repo}`);
    await ghRequest(`/branches/${encodeURIComponent(branch)}`, {}, token, `${owner}/${repo}`);
    return info;
  }

  async function getFile(path) {
    const data = await ghRequest(`/contents/${encodeRepoPath(path)}?ref=${encodeURIComponent(session.branch)}`);
    return {
      path: data.path,
      sha: data.sha,
      content: b64ToUtf8(data.content || ''),
    };
  }

  async function putFile(path, contentB64, message, sha = undefined) {
    const body = {
      message,
      content: contentB64,
      branch: session.branch,
    };
    if (sha) body.sha = sha;
    return ghRequest(`/contents/${encodeRepoPath(path)}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  }

  async function deleteFile(path, sha, message) {
    return ghRequest(`/contents/${encodeRepoPath(path)}`, {
      method: 'DELETE',
      body: JSON.stringify({
        message,
        sha,
        branch: session.branch,
      }),
    });
  }

  // ======================== 界面切换 ========================

  function showView(viewId) {
    ['setup-view', 'login-view', 'app-view'].forEach((id) => {
      $(id).classList.toggle('hidden', id !== viewId);
    });
  }

  const SECTION_TITLES = {
    posts: '文章管理',
    pages: '页面与配置',
    media: '图片上传',
    deploys: '发布状态',
    settings: '安全与设置',
  };

  function switchSection(name) {
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.section === name);
    });
    Object.keys(SECTION_TITLES).forEach((key) => {
      $(`sec-${key}`).classList.toggle('hidden', key !== name);
    });
    $('topbar-title').textContent = SECTION_TITLES[name] || '管理后台';

    if (name === 'deploys') loadDeploys();
    if (name === 'media') loadMedia();
  }

  function enterApp() {
    $('repo-indicator').textContent = `${session.owner}/${session.repo} (${session.branch})`;
    showView('app-view');
    switchSection('posts');
    renderQuickCards();
    loadPosts();
  }

  // ======================== 文章管理 ========================

  function isPostDirty() {
    if (!activePost) return false;
    return $('post-editor').value !== activePost.originalContent;
  }

  function enablePostEditor(enabled) {
    $('post-editor').disabled = !enabled;
    $('post-commit-msg').disabled = !enabled;
    $('post-save-btn').disabled = !enabled;
    $('post-delete-btn').disabled = !enabled || (activePost && activePost.isNew);
  }

  function renderPostsList(filter = '') {
    const list = $('posts-list');
    list.textContent = '';
    const q = filter.trim().toLowerCase();
    const filtered = q
      ? postsCache.filter((p) => p.path.toLowerCase().includes(q) || p.name.toLowerCase().includes(q))
      : postsCache;

    if (!filtered.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = q ? '没有匹配的文章' : '暂无文章，点击右上角“+ 新建文章”';
      list.appendChild(empty);
      return;
    }

    filtered.forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `list-item${activePost && activePost.path === p.path ? ' is-active' : ''}`;
      const title = document.createElement('strong');
      title.textContent = p.name;
      const path = document.createElement('span');
      path.textContent = p.path.replace(`${POSTS_DIR}/`, '');
      btn.append(title, path);
      btn.addEventListener('click', () => openPost(p.path));
      list.appendChild(btn);
    });
  }

  async function loadPosts() {
    const list = $('posts-list');
    list.textContent = '';
    const loading = document.createElement('div');
    loading.className = 'empty-state';
    loading.textContent = '正在加载文章列表…';
    list.appendChild(loading);

    try {
      const tree = await ghRequest(`/git/trees/${encodeURIComponent(session.branch)}?recursive=1`);
      postsCache = (tree.tree || [])
        .filter((item) => item.type === 'blob' && item.path.startsWith(`${POSTS_DIR}/`) && /\.(md|mdx)$/i.test(item.path))
        .map((item) => ({
          path: item.path,
          name: item.path.split('/').pop(),
          sha: item.sha,
        }))
        .sort((a, b) => a.path.localeCompare(b.path));
      renderPostsList($('post-search').value);
    } catch (err) {
      list.textContent = '';
      const e = document.createElement('div');
      e.className = 'empty-state';
      e.textContent = `加载失败：${err.message}`;
      list.appendChild(e);
    }
  }

  async function openPost(path) {
    if (isPostDirty() && !confirm('当前文章有未保存的修改，确定放弃并切换吗？')) return;
    $('post-editor-path').textContent = `读取中：${path}`;
    enablePostEditor(false);
    try {
      const file = await getFile(path);
      activePost = { path: file.path, sha: file.sha, isNew: false, originalContent: file.content };
      $('post-editor-path').textContent = file.path;
      $('post-editor').value = file.content;
      $('post-commit-msg').value = '';
      enablePostEditor(true);
      renderPostsList($('post-search').value);
      if (!$('post-preview').classList.contains('hidden')) {
        renderMarkdownPreview(file.content);
      }
    } catch (err) {
      $('post-editor-path').textContent = '读取失败';
      showToast(`读取失败：${err.message}`, 'err');
    }
  }

  async function saveActivePost() {
    if (!activePost) return;
    const content = $('post-editor').value;
    const msg = $('post-commit-msg').value.trim()
      || `${activePost.isNew ? 'Create' : 'Update'} post ${activePost.path.split('/').pop()}`;

    const btn = $('post-save-btn');
    btn.disabled = true;
    btn.textContent = '保存中…';
    try {
      const res = await putFile(activePost.path, utf8ToB64(content), msg, activePost.isNew ? undefined : activePost.sha);
      activePost.sha = res.content.sha;
      activePost.isNew = false;
      activePost.originalContent = content;
      $('post-commit-msg').value = '';
      showToast('已提交到 GitHub，约 1 分钟后自动上线！', 'ok');
      await loadPosts();
      enablePostEditor(true);
    } catch (err) {
      showToast(`保存失败：${err.message}`, 'err');
    } finally {
      btn.disabled = false;
      btn.textContent = '保存并发布';
    }
  }

  async function deleteActivePost() {
    if (!activePost || activePost.isNew) return;
    if (!confirm(`确定要从仓库永久删除 ${activePost.path} 吗？`)) return;
    try {
      await deleteFile(activePost.path, activePost.sha, `Delete post ${activePost.path.split('/').pop()}`);
      activePost = null;
      $('post-editor').value = '';
      $('post-editor-path').textContent = '文章已删除';
      enablePostEditor(false);
      showToast('文章已删除并触发重新构建', 'ok');
      await loadPosts();
    } catch (err) {
      showToast(`删除失败：${err.message}`, 'err');
    }
  }

  // ======================== 页面与配置快捷编辑 ========================

  function renderQuickCards() {
    const grid = $('quick-cards-grid');
    grid.textContent = '';
    QUICK_FILES.forEach((f) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quick-card';
      const strong = document.createElement('strong');
      strong.textContent = f.label;
      const path = document.createElement('span');
      path.textContent = f.path;
      const desc = document.createElement('p');
      desc.textContent = f.desc;
      btn.append(strong, path, desc);
      btn.addEventListener('click', () => openQuickFile(f.path));
      grid.appendChild(btn);
    });
  }

  async function openQuickFile(path) {
    if (activeQuickFile && $('file-editor').value !== activeQuickFile.originalContent) {
      if (!confirm('当前配置有未保存的修改，确定放弃吗？')) return;
    }
    try {
      const file = await getFile(path);
      activeQuickFile = { path: file.path, sha: file.sha, originalContent: file.content };
      $('file-editor-path').textContent = file.path;
      $('file-editor').value = file.content;
      $('file-commit-msg').value = '';
      $('file-editor-wrap').classList.remove('hidden');
      $('file-editor-wrap').scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      showToast(`读取失败：${err.message}`, 'err');
    }
  }

  async function saveQuickFile() {
    if (!activeQuickFile) return;
    const content = $('file-editor').value;
    const msg = $('file-commit-msg').value.trim() || `Update ${activeQuickFile.path}`;
    const btn = $('file-save-btn');
    btn.disabled = true;
    btn.textContent = '保存中…';
    try {
      const res = await putFile(activeQuickFile.path, utf8ToB64(content), msg, activeQuickFile.sha);
      activeQuickFile.sha = res.content.sha;
      activeQuickFile.originalContent = content;
      $('file-commit-msg').value = '';
      showToast('配置已提交，GitHub Actions 正在重新部署', 'ok');
    } catch (err) {
      showToast(`保存失败：${err.message}`, 'err');
    } finally {
      btn.disabled = false;
      btn.textContent = '保存并发布';
    }
  }

  // ======================== 图片上传 ========================

  async function loadMedia() {
    const grid = $('media-grid');
    grid.textContent = '';
    try {
      const items = await ghRequest(`/contents/${encodeRepoPath(MEDIA_DIR)}?ref=${encodeURIComponent(session.branch)}`);
      if (!Array.isArray(items) || !items.length) {
        const empty = document.createElement('div');
        empty.className = 'empty-state';
        empty.style.gridColumn = '1 / -1';
        empty.textContent = '图库还是空的，上传第一张图片吧~';
        grid.appendChild(empty);
        return;
      }
      items
        .filter((item) => item.type === 'file' && /\.(png|jpe?g|webp|gif|svg)$/i.test(item.name))
        .forEach((item) => {
          const card = document.createElement('div');
          card.className = 'media-card';
          const img = document.createElement('img');
          img.src = item.download_url || `/images/uploads/${item.name}`;
          img.alt = item.name;
          img.loading = 'lazy';
          const body = document.createElement('div');
          body.className = 'media-body';
          const name = document.createElement('div');
          name.className = 'media-name';
          name.textContent = item.name;
          const copyBtn = document.createElement('button');
          copyBtn.type = 'button';
          copyBtn.className = 'btn btn-ghost btn-sm';
          copyBtn.textContent = '复制 Markdown';
          copyBtn.addEventListener('click', async () => {
            const md = `![${item.name}](/images/uploads/${item.name})`;
            try {
              await navigator.clipboard.writeText(md);
              showToast('已复制 Markdown 图片链接', 'ok');
            } catch {
              prompt('复制以下链接：', md);
            }
          });
          body.append(name, copyBtn);
          card.append(img, body);
          grid.appendChild(card);
        });
    } catch (err) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.style.gridColumn = '1 / -1';
      empty.textContent = /404|Not Found/i.test(err.message)
        ? '图库目录还未创建，上传第一张图片时会自动创建。'
        : `加载图库失败：${err.message}`;
      grid.appendChild(empty);
    }
  }

  async function uploadImage(file) {
    if (!file || !file.type.startsWith('image/')) {
      showToast('请选择图片文件', 'err');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('图片超过 5MB，建议先压缩再上传', 'err');
      return;
    }
    const safeName = file.name
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'image.png';
    const stampedName = `${Date.now().toString(36)}-${safeName}`;
    const targetPath = `${MEDIA_DIR}/${stampedName}`;

    showToast(`正在上传 ${stampedName}…`);
    try {
      const buf = new Uint8Array(await file.arrayBuffer());
      await putFile(targetPath, bytesToB64(buf), `Upload image ${stampedName}`);
      const md = `![${safeName}](/images/uploads/${stampedName})`;
      try { await navigator.clipboard.writeText(md); } catch {}
      showToast('上传成功！Markdown 链接已复制到剪贴板', 'ok');
      await loadMedia();
    } catch (err) {
      showToast(`上传失败：${err.message}`, 'err');
    }
  }

  // ======================== 发布状态 ========================

  async function loadDeploys() {
    const list = $('deploys-list');
    list.textContent = '';
    try {
      const data = await ghRequest('/actions/runs?per_page=10');
      const runs = (data && data.workflow_runs) || [];
      if (!runs.length) {
        const empty = document.createElement('div');
        empty.className = 'empty-state';
        empty.textContent = '暂无构建记录';
        list.appendChild(empty);
        return;
      }
      runs.forEach((r) => {
        const row = document.createElement('div');
        row.className = 'run-item';

        const left = document.createElement('div');
        const title = document.createElement('div');
        title.style.fontWeight = '700';
        title.style.fontSize = '14px';
        title.textContent = r.display_title || r.name;
        const meta = document.createElement('div');
        meta.style.fontSize = '12px';
        meta.style.color = 'var(--muted)';
        meta.style.fontFamily = 'var(--mono)';
        meta.textContent = `${r.name} · ${new Date(r.created_at).toLocaleString('zh-CN')}`;
        left.append(title, meta);

        const right = document.createElement('div');
        right.style.display = 'flex';
        right.style.alignItems = 'center';
        right.style.gap = '10px';
        const badge = document.createElement('span');
        if (r.status === 'completed' && r.conclusion === 'success') {
          badge.className = 'badge ok';
          badge.textContent = '成功';
        } else if (r.status === 'completed') {
          badge.className = 'badge err';
          badge.textContent = r.conclusion || '失败';
        } else {
          badge.className = 'badge warn';
          badge.textContent = '构建中';
        }
        const link = document.createElement('a');
        link.className = 'btn btn-ghost btn-sm';
        link.href = r.html_url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = '日志 ↗';
        right.append(badge, link);

        row.append(left, right);
        list.appendChild(row);
      });
    } catch (err) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.textContent = `无法读取构建记录（请确认 Token 包含 Actions 只读权限）：${err.message}`;
      list.appendChild(empty);
    }
  }

  // ======================== 主题切换 ========================

  function initTheme() {
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        if (isDark) {
          document.documentElement.removeAttribute('data-theme');
          try { localStorage.setItem(THEME_KEY, 'light'); } catch {}
        } else {
          document.documentElement.setAttribute('data-theme', 'dark');
          try { localStorage.setItem(THEME_KEY, 'dark'); } catch {}
        }
      });
    });
  }

  // ======================== 备份导入导出 ========================

  function exportVault() {
    const vault = loadVault();
    if (!vault) {
      showToast('本地没有可导出的配置', 'err');
      return;
    }
    const blob = new Blob([JSON.stringify(vault, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'starryskyehk-admin-vault.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    showToast('已导出加密备份文件', 'ok');
  }

  function handleImportFile(file) {
    if (!file) return;
    file.text().then((text) => {
      try {
        const obj = JSON.parse(text);
        if (!obj || !obj.salt || !obj.iv || !obj.ct) throw new Error('备份文件格式无效');
        saveVault(obj);
        showToast('备份导入成功，请输入原密码登录', 'ok');
        showView('login-view');
      } catch (err) {
        showToast(`导入失败：${err.message}`, 'err');
      }
    });
  }

  // ======================== 事件绑定与启动 ========================

  function bindEvents() {
    // 首次绑定表单
    $('setup-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      setError('setup-error', '');

      const repoFull = $('setup-repo').value.trim();
      const parts = repoFull.split('/');
      if (parts.length !== 2 || !parts[0] || !parts[1]) {
        setError('setup-error', '仓库格式应为 owner/repo，例如 StarrySkyehk/starryskyehk.github.io');
        return;
      }
      const [owner, repo] = parts;
      const branch = $('setup-branch').value.trim() || DEFAULT_BRANCH;
      const token = $('setup-token').value.trim();
      const pw1 = $('setup-password').value;
      const pw2 = $('setup-password2').value;

      if (pw1.length < 6) {
        setError('setup-error', '登录密码至少需要 6 位');
        return;
      }
      if (pw1 !== pw2) {
        setError('setup-error', '两次输入的密码不一致');
        return;
      }

      const btn = $('setup-submit');
      btn.disabled = true;
      btn.textContent = '正在验证 Token…';
      try {
        await verifyRepoAccess(owner, repo, branch, token);
        const payload = { token, owner, repo, branch };
        const vault = await encryptVault(payload, pw1);
        saveVault(vault);
        session = payload;
        $('setup-token').value = '';
        $('setup-password').value = '';
        $('setup-password2').value = '';
        showToast('绑定成功！已用你的密码加密保存', 'ok');
        enterApp();
      } catch (err) {
        setError('setup-error', `验证失败：${err.message}（请检查 Token 权限与仓库名）`);
      } finally {
        btn.disabled = false;
        btn.textContent = '验证 Token 并启用后台';
      }
    });

    // 密码登录表单
    $('login-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      setError('login-error', '');
      const vault = loadVault();
      if (!vault) {
        showView('setup-view');
        return;
      }
      const pw = $('login-password').value;
      const btn = $('login-submit');
      btn.disabled = true;
      btn.textContent = '正在解锁…';
      try {
        session = await decryptVault(vault, pw);
        $('login-password').value = '';
        showToast('欢迎回来！', 'ok');
        enterApp();
      } catch {
        setError('login-error', '密码错误，无法解锁本地凭证');
      } finally {
        btn.disabled = false;
        btn.textContent = '登录后台';
      }
    });

    // 重置/导入
    $('login-reset-btn').addEventListener('click', () => {
      if (confirm('确定清除本机加密保存的 Token 并重新绑定吗？')) {
        clearVault();
        session = null;
        showView('setup-view');
      }
    });

    ['setup-import-btn', 'login-import-btn', 'settings-import-btn'].forEach((id) => {
      $(id).addEventListener('click', () => $('import-file-input').click());
    });
    $('import-file-input').addEventListener('change', (e) => {
      handleImportFile(e.target.files[0]);
      e.target.value = '';
    });

    // 锁定
    $('lock-btn').addEventListener('click', () => {
      if (isPostDirty() && !confirm('当前有未保存的文章修改，确定锁定退出吗？')) return;
      session = null;
      activePost = null;
      activeQuickFile = null;
      showView(loadVault() ? 'login-view' : 'setup-view');
    });

    // 左侧导航
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => switchSection(btn.dataset.section));
    });

    // 文章操作
    $('post-search').addEventListener('input', (e) => renderPostsList(e.target.value));
    $('refresh-posts-btn').addEventListener('click', loadPosts);
    $('post-save-btn').addEventListener('click', saveActivePost);
    $('post-delete-btn').addEventListener('click', deleteActivePost);

    document.querySelectorAll('[data-post-tab]').forEach((tab) => {
      tab.addEventListener('click', () => {
        const mode = tab.dataset.postTab;
        document.querySelectorAll('[data-post-tab]').forEach((t) => t.classList.toggle('is-active', t === tab));
        $('post-editor').classList.toggle('hidden', mode !== 'edit');
        $('post-preview').classList.toggle('hidden', mode !== 'preview');
        if (mode === 'preview') renderMarkdownPreview($('post-editor').value);
      });
    });

    // 新建文章弹窗
    $('new-post-btn').addEventListener('click', () => {
      $('np-date').value = todayDate();
      $('np-title').value = '';
      $('np-slug').value = '';
      $('np-category').value = '';
      $('np-tags').value = '';
      $('np-desc').value = '';
      $('new-post-modal').classList.remove('hidden');
    });
    $('np-cancel-btn').addEventListener('click', () => $('new-post-modal').classList.add('hidden'));
    $('new-post-form').addEventListener('submit', (e) => {
      e.preventDefault();
      if (isPostDirty() && !confirm('当前文章有未保存的修改，确定新建并切换吗？')) return;
      const title = $('np-title').value.trim();
      const slug = $('np-slug').value.trim();
      const category = $('np-category').value.trim();
      const date = $('np-date').value || todayDate();
      const tags = $('np-tags').value.split(/[,，]/).map((s) => s.trim()).filter(Boolean);
      const desc = $('np-desc').value.trim();

      const tagsYaml = tags.map((t) => `"${t.replace(/"/g, '\\"')}"`).join(', ');
      const content = [
        '---',
        `title: "${title.replace(/"/g, '\\"')}"`,
        `published: ${date}`,
        `description: "${desc.replace(/"/g, '\\"')}"`,
        `tags: [${tagsYaml}]`,
        `category: "${category.replace(/"/g, '\\"')}"`,
        'draft: false',
        '---',
        '',
        '在这里开始正文内容…',
        '',
      ].join('\n');

      const path = `${POSTS_DIR}/${slug}.md`;
      activePost = { path, sha: null, isNew: true, originalContent: '' };
      $('post-editor-path').textContent = `${path}（新建，未保存）`;
      $('post-editor').value = content;
      $('post-commit-msg').value = `New post: ${title}`;
      enablePostEditor(true);
      $('new-post-modal').classList.add('hidden');
      showToast('已生成文章草稿，编辑完成后点击“保存并发布”', 'ok');
    });

    // 页面与配置编辑
    $('file-close-btn').addEventListener('click', () => {
      $('file-editor-wrap').classList.add('hidden');
    });
    $('file-save-btn').addEventListener('click', saveQuickFile);

    // 图片上传
    const dz = $('media-dropzone');
    dz.addEventListener('click', () => $('media-file-input').click());
    dz.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') $('media-file-input').click();
    });
    dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('is-drag'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('is-drag'));
    dz.addEventListener('drop', (e) => {
      e.preventDefault();
      dz.classList.remove('is-drag');
      if (e.dataTransfer.files[0]) uploadImage(e.dataTransfer.files[0]);
    });
    $('media-file-input').addEventListener('change', (e) => {
      if (e.target.files[0]) uploadImage(e.target.files[0]);
      e.target.value = '';
    });
    $('refresh-media-btn').addEventListener('click', loadMedia);

    // 发布状态
    $('refresh-deploys-btn').addEventListener('click', loadDeploys);

    // 安全与设置
    $('export-vault-btn').addEventListener('click', exportVault);
    $('change-pw-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const p1 = $('new-pw-1').value;
      const p2 = $('new-pw-2').value;
      if (p1.length < 6) return showToast('新密码至少需要 6 位', 'err');
      if (p1 !== p2) return showToast('两次输入的密码不一致', 'err');
      try {
        const vault = await encryptVault(session, p1);
        saveVault(vault);
        $('new-pw-1').value = '';
        $('new-pw-2').value = '';
        showToast('登录密码已更新', 'ok');
      } catch (err) {
        showToast(`更新失败：${err.message}`, 'err');
      }
    });

    $('test-conn-btn').addEventListener('click', async () => {
      try {
        await verifyRepoAccess(session.owner, session.repo, session.branch, session.token);
        showToast('GitHub 连接正常，读写仓库可访问', 'ok');
      } catch (err) {
        showToast(`连接失败：${err.message}`, 'err');
      }
    });

    $('disconnect-btn').addEventListener('click', () => {
      if (!confirm('确定清除当前浏览器的本地绑定吗？不会影响 GitHub 仓库与网站。')) return;
      clearVault();
      session = null;
      activePost = null;
      activeQuickFile = null;
      showView('setup-view');
      showToast('已清除本机绑定', 'ok');
    });

    // 关闭页面前提醒未保存内容
    window.addEventListener('beforeunload', (e) => {
      if (session && (isPostDirty() || (activeQuickFile && $('file-editor').value !== activeQuickFile.originalContent))) {
        e.preventDefault();
        e.returnValue = '';
      }
    });
  }

  window.addEventListener('DOMContentLoaded', () => {
    initTheme();
    bindEvents();
    $('setup-repo').value = DEFAULT_REPO;
    $('setup-branch').value = DEFAULT_BRANCH;
    showView(loadVault() ? 'login-view' : 'setup-view');
  });
})();

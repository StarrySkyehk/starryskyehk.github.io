/**
 * StarrySkyehk 个人主页渲染与交互逻辑
 * 从 data/profile.js 读取配置并安全渲染到 DOM
 */
(() => {
  const profile = window.SITE_PROFILE;
  if (!profile) return;

  const SVG_NS = 'http://www.w3.org/2000/svg';

  const ICONS = {
    github:
      'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.65 7.65 0 0 1 2-.27c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z',
    star:
      'M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.751.751 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z',
    arrow:
      'M4.5 11.5 11.5 4.5M11.5 4.5H5.75M11.5 4.5v5.75',
    email:
      'M2 4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4Zm1.5.5 4.5 3.4 4.5-3.4',
    link:
      'M6.5 9.5a3 3 0 0 0 4.24 0l2-2a3 3 0 0 0-4.24-4.24l-.9.9M9.5 6.5a3 3 0 0 0-4.24 0l-2 2a3 3 0 0 0 4.24 4.24l.9-.9',
  };

  function createIcon(name, isStroke = false, size = 16) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('aria-hidden', 'true');

    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', ICONS[name] || ICONS.link);
    if (isStroke) {
      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', 'currentColor');
      path.setAttribute('stroke-width', '1.6');
      path.setAttribute('stroke-linecap', 'round');
      path.setAttribute('stroke-linejoin', 'round');
    } else {
      path.setAttribute('fill', 'currentColor');
    }
    svg.appendChild(path);
    return svg;
  }

  // 安全文本填充
  function setText(id, value) {
    const el = document.getElementById(id);
    if (el && value != null) el.textContent = String(value);
  }

  // 渲染 Hero 基本信息
  function renderProfile() {
    setText('hero-name', profile.name);
    setText('hero-kicker', `${profile.role}`);
    setText('hero-bio', profile.bio);
    setText('footer-owner', profile.name);
    setText('footer-domain', window.location.hostname || profile.domain);

    const brandName = document.getElementById('brand-name');
    if (brandName) brandName.textContent = profile.name;

    const githubHero = document.getElementById('hero-github-btn');
    if (githubHero) githubHero.href = profile.githubUrl;

    const avatarFallback =
      "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop stop-color='%23f9a8d4'/%3E%3Cstop offset='1' stop-color='%237dd3fc'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='120' height='120' rx='60' fill='url(%23g)'/%3E%3Ctext x='50%25' y='55%25' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='48' font-weight='700' fill='%23ffffff'%3ES%3C/text%3E%3C/svg%3E";

    document.querySelectorAll('[data-avatar]').forEach((img) => {
      img.src = profile.avatar;
      img.alt = `${profile.name} 的头像`;
      img.addEventListener('error', () => {
        if (img.src !== avatarFallback) img.src = avatarFallback;
      }, { once: true });
    });

    // 数据概览
    const statsWrap = document.getElementById('stats-strip');
    if (statsWrap && Array.isArray(profile.highlights)) {
      statsWrap.textContent = '';
      profile.highlights.forEach((item) => {
        const div = document.createElement('div');
        div.className = 'stat-item';
        const val = document.createElement('span');
        val.className = 'stat-val';
        val.textContent = item.value;
        const label = document.createElement('span');
        label.className = 'stat-label';
        label.textContent = item.label;
        div.append(val, label);
        statsWrap.appendChild(div);
      });
    }
  }

  // 打字机短句轮播
  function initTypewriter() {
    const el = document.getElementById('hero-tagline-text');
    const lines = profile.taglines || [];
    if (!el || lines.length === 0) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      el.textContent = lines[0];
      return;
    }

    let lineIdx = 0;
    let charIdx = 0;
    let deleting = false;

    function tick() {
      const current = lines[lineIdx];
      if (!deleting) {
        charIdx += 1;
        el.textContent = current.slice(0, charIdx);
        if (charIdx >= current.length) {
          deleting = true;
          setTimeout(tick, 2200);
          return;
        }
        setTimeout(tick, 75);
      } else {
        charIdx -= 1;
        el.textContent = current.slice(0, charIdx);
        if (charIdx <= 0) {
          deleting = false;
          lineIdx = (lineIdx + 1) % lines.length;
          setTimeout(tick, 380);
          return;
        }
        setTimeout(tick, 36);
      }
    }

    tick();
  }

  // 每日一言（Hitokoto + 本地语录回退）
  function initHitokoto() {
    const card = document.getElementById('hitokoto-card');
    const textEl = document.getElementById('hitokoto-text');
    const fromEl = document.getElementById('hitokoto-from');
    const hintEl = document.getElementById('hitokoto-hint');
    if (!card || !textEl || !fromEl) return;

    const fallbacks = (profile.hitokoto && profile.hitokoto.fallbackQuotes) || [
      { text: '星光不问赶路人，时光不负有心人。', from: '网络' },
    ];
    let fallbackIndex = 0;
    let loading = false;

    function pickFallback() {
      const item = fallbacks[fallbackIndex % fallbacks.length];
      fallbackIndex += 1;
      textEl.textContent = `“${item.text}”`;
      fromEl.textContent = `— ${item.from}`;
    }

    async function loadQuote() {
      if (loading) return;
      loading = true;
      if (hintEl) hintEl.textContent = '加载中…';

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);

      try {
        const res = await fetch(profile.hitokoto.apiUrl, {
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!data || !data.hitokoto) throw new Error('Invalid payload');
        textEl.textContent = `“${data.hitokoto}”`;
        const source = [data.from_who, data.from].filter(Boolean).join(' · ') || '一言';
        fromEl.textContent = `— ${source}`;
      } catch {
        pickFallback();
      } finally {
        clearTimeout(timer);
        if (hintEl) hintEl.textContent = '点击换一句';
        loading = false;
      }
    }

    card.addEventListener('click', loadQuote);
    loadQuote();
  }

  // 项目分类筛选与卡片渲染
  function initProjects() {
    const filterBar = document.getElementById('filter-bar');
    const grid = document.getElementById('projects-grid');
    if (!filterBar || !grid) return;

    let activeCat = 'all';

    function renderGrid() {
      grid.textContent = '';
      const list = activeCat === 'all'
        ? profile.projects
        : profile.projects.filter((p) => p.category === activeCat);

      const frag = document.createDocumentFragment();
      list.forEach((p) => {
        const card = document.createElement('article');
        card.className = 'project-card glass';

        const top = document.createElement('div');
        top.className = 'project-top';

        const titleWrap = document.createElement('div');
        const h3 = document.createElement('h3');
        h3.className = 'project-name';
        h3.textContent = p.name;
        const repo = document.createElement('p');
        repo.className = 'project-repo';
        repo.textContent = p.repo;
        titleWrap.append(h3, repo);

        const badge = document.createElement('span');
        badge.className = `project-badge${p.badge === '原创' ? '' : ' is-port'}`;
        badge.textContent = p.badge;

        top.append(titleWrap, badge);

        const summary = document.createElement('p');
        summary.className = 'project-summary';
        summary.textContent = p.summary;

        const tags = document.createElement('div');
        tags.className = 'tag-row';
        (p.tags || []).forEach((t) => {
          const span = document.createElement('span');
          span.className = 'tag';
          span.textContent = t;
          tags.appendChild(span);
        });

        const footer = document.createElement('div');
        footer.className = 'project-footer';

        const link = document.createElement('a');
        link.className = 'project-link';
        link.href = p.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = '查看仓库';
        link.appendChild(createIcon('arrow', true, 14));

        footer.appendChild(link);

        if (p.stars && p.stars > 0) {
          const stars = document.createElement('span');
          stars.className = 'project-stars';
          stars.setAttribute('aria-label', `${p.stars} stars`);
          stars.appendChild(createIcon('star', false, 13));
          const num = document.createElement('span');
          num.textContent = String(p.stars);
          stars.appendChild(num);
          footer.appendChild(stars);
        }

        card.append(top, summary, tags, footer);
        frag.appendChild(card);
      });

      grid.appendChild(frag);
    }

    filterBar.textContent = '';
    profile.categories.forEach((cat) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `filter-btn${cat.id === activeCat ? ' is-active' : ''}`;
      btn.textContent = cat.label;
      btn.setAttribute('aria-pressed', String(cat.id === activeCat));

      btn.addEventListener('click', () => {
        activeCat = cat.id;
        filterBar.querySelectorAll('.filter-btn').forEach((b) => {
          b.classList.remove('is-active');
          b.setAttribute('aria-pressed', 'false');
        });
        btn.classList.add('is-active');
        btn.setAttribute('aria-pressed', 'true');
        renderGrid();
      });

      filterBar.appendChild(btn);
    });

    renderGrid();
  }

  // 渲染技能栈
  function renderSkills() {
    const grid = document.getElementById('skills-grid');
    if (!grid || !Array.isArray(profile.skills)) return;

    grid.textContent = '';
    profile.skills.forEach((group) => {
      const card = document.createElement('div');
      card.className = 'skill-card glass';

      const head = document.createElement('div');
      const en = document.createElement('div');
      en.className = 'skill-en';
      en.textContent = group.english;
      const h3 = document.createElement('h3');
      h3.className = 'skill-title';
      h3.textContent = group.group;
      head.append(en, h3);

      const desc = document.createElement('p');
      desc.className = 'skill-desc';
      desc.textContent = group.desc;

      const chips = document.createElement('div');
      chips.className = 'skill-chips';
      group.items.forEach((item) => {
        const chip = document.createElement('span');
        chip.className = 'skill-chip';
        chip.textContent = item;
        chips.appendChild(chip);
      });

      card.append(head, desc, chips);
      grid.appendChild(card);
    });
  }

  // 渲染开发时间轴
  function renderTimeline() {
    const list = document.getElementById('timeline-list');
    if (!list || !Array.isArray(profile.timeline)) return;

    list.textContent = '';
    profile.timeline.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'timeline-item';

      const dot = document.createElement('span');
      dot.className = 'timeline-dot';
      dot.setAttribute('aria-hidden', 'true');

      const meta = document.createElement('div');
      meta.className = 'timeline-meta';
      const date = document.createElement('span');
      date.className = 'timeline-date';
      date.textContent = item.date;
      const sub = document.createElement('span');
      sub.className = 'timeline-sub';
      sub.textContent = item.subtitle;
      meta.append(date, sub);

      const h3 = document.createElement('h3');
      h3.className = 'timeline-title';
      h3.textContent = item.title;

      const detail = document.createElement('p');
      detail.className = 'timeline-detail';
      detail.textContent = item.detail;

      li.append(dot, meta, h3, detail);
      list.appendChild(li);
    });
  }

  // 渲染社交链接
  function renderSocials() {
    const wrap = document.getElementById('social-list');
    if (!wrap || !Array.isArray(profile.socials)) return;

    wrap.textContent = '';
    profile.socials.forEach((s) => {
      const a = document.createElement('a');
      a.className = 'social-pill';
      a.href = s.url;
      if (!s.url.startsWith('mailto:')) {
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
      }
      a.appendChild(createIcon(s.icon, s.icon === 'email', 18));

      const label = document.createElement('span');
      label.textContent = s.label;
      const handle = document.createElement('span');
      handle.className = 'social-handle';
      handle.textContent = s.handle;

      a.append(label, handle);
      wrap.appendChild(a);
    });
  }

  // 滚动淡入动画
  function initReveal() {
    const els = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1, rootMargin: '0px 0px -24px 0px' }
    );

    els.forEach((el) => observer.observe(el));
  }

  // 滚动高亮当前导航项
  function initScrollSpy() {
    const sections = ['hero', 'projects', 'skills', 'timeline', 'contact']
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    const links = Array.from(document.querySelectorAll('.nav-links a'));
    if (!sections.length || !links.length) return;

    const setActive = (id) => {
      links.forEach((a) => {
        a.classList.toggle('is-active', a.getAttribute('href') === `#${id}`);
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(entry.target.id);
        });
      },
      { rootMargin: '-35% 0px -55% 0px' }
    );

    sections.forEach((sec) => observer.observe(sec));
  }

  window.addEventListener('DOMContentLoaded', () => {
    renderProfile();
    initTypewriter();
    initHitokoto();
    initProjects();
    renderSkills();
    renderTimeline();
    renderSocials();
    initReveal();
    initScrollSpy();
  });
})();

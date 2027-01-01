/**
 * 浅色 / 深色主题切换 + 轻盈星点背景初始化（供首页、status.html、404.html 共用）
 */
(() => {
  const THEME_KEY = 'starry_theme';
  const root = document.documentElement;

  function applyTheme(theme) {
    if (theme === 'dark') {
      root.setAttribute('data-theme', 'dark');
    } else {
      root.removeAttribute('data-theme');
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#121324' : '#f7f4fb');
    }
  }

  function getCurrentTheme() {
    return root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  // 初始化按钮与标签
  function initThemeToggle() {
    const buttons = document.querySelectorAll('[data-theme-toggle]');
    const updateLabels = () => {
      const isDark = getCurrentTheme() === 'dark';
      buttons.forEach((btn) => {
        btn.setAttribute('aria-label', isDark ? '切换为浅色模式' : '切换为深色模式');
        btn.setAttribute('title', isDark ? '切换为浅色模式' : '切换为深色模式');
        btn.setAttribute('aria-pressed', String(isDark));
      });
    };

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = getCurrentTheme() === 'dark' ? 'light' : 'dark';
        applyTheme(next);
        try {
          localStorage.setItem(THEME_KEY, next);
        } catch {
          // 忽略隐私模式等存储限制
        }
        updateLabels();
      });
    });

    updateLabels();
  }

  // 生成少量轻盈闪烁星点，增强星空二次元氛围而不喧宾夺主
  function initStars() {
    const container = document.getElementById('star-layer');
    if (!container) return;

    const count = window.innerWidth < 640 ? 18 : 30;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i += 1) {
      const star = document.createElement('span');
      star.className = 'star';
      const size = (Math.random() * 2.6 + 1.6).toFixed(1);
      star.style.width = `${size}px`;
      star.style.height = `${size}px`;
      star.style.left = `${(Math.random() * 96 + 2).toFixed(2)}%`;
      star.style.top = `${(Math.random() * 94 + 2).toFixed(2)}%`;
      star.style.setProperty('--dur', `${(Math.random() * 3.5 + 2.8).toFixed(2)}s`);
      star.style.setProperty('--delay', `${(-Math.random() * 5).toFixed(2)}s`);
      frag.appendChild(star);
    }
    container.appendChild(frag);
  }

  // 移动端导航抽屉
  function initMobileMenu() {
    const toggle = document.getElementById('menu-toggle');
    const menu = document.getElementById('mobile-menu');
    if (!toggle || !menu) return;

    toggle.addEventListener('click', () => {
      const open = menu.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
    });

    menu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        menu.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  window.addEventListener('DOMContentLoaded', () => {
    initThemeToggle();
    initStars();
    initMobileMenu();
  });
})();

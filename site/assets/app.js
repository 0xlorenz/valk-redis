(function () {
  const KEYWORDS = new Set([
    'use', 'class', 'struct', 'enum', 'interface', 'union', 'trait', 'extend', 'alias',
    'fn', 'static', 'let', 'global', 'return', 'throw', 'match', 'default', 'if', 'else',
    'while', 'each', 'as', 'is', 'in', 'co', 'await', 'break', 'continue', 'true', 'false',
    'null', 'this', 'local', 'mut', 'get', 'value', 'panic', 'assert', 'isset', 'defer',
    'void', 'bool', 'float', 'uint', 'int', 'u8', 'u16', 'u32', 'u64', 'i8', 'i16', 'i32',
    'i64', 'f32', 'f64'
  ]);

  function escHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function highlightValk(code) {
    let out = '';
    let i = 0;
    const n = code.length;

    while (i < n) {
      const ch = code[i];

      if (ch === '/' && code[i + 1] === '/') {
        let j = i + 2;
        while (j < n && code[j] !== '\n') j++;
        out += '<span class="tok-com">' + escHtml(code.slice(i, j)) + '</span>';
        i = j;
        continue;
      }

      if (ch === '"') {
        let j = i + 1;
        while (j < n && code[j] !== '"') {
          if (code[j] === '\\' && j + 1 < n) j += 2;
          else j++;
        }
        if (j < n) j++;
        out += '<span class="tok-str">' + escHtml(code.slice(i, j)) + '</span>';
        i = j;
        continue;
      }

      if (ch === "'") {
        let j = i + 1;
        while (j < n && code[j] !== "'") {
          if (code[j] === '\\' && j + 1 < n) j += 2;
          else j++;
        }
        if (j < n) j++;
        out += '<span class="tok-str">' + escHtml(code.slice(i, j)) + '</span>';
        i = j;
        continue;
      }

      if (ch === '.' && /[a-zA-Z_]/.test(code[i + 1] || '')) {
        const prev = i > 0 ? code[i - 1] : ' ';
        if (!/[a-zA-Z0-9_)\]]/.test(prev)) {
          let j = i + 1;
          while (j < n && /[a-zA-Z0-9_]/.test(code[j])) j++;
          out += '<span class="tok-var">' + escHtml(code.slice(i, j)) + '</span>';
          i = j;
          continue;
        }
      }

      if (/[0-9]/.test(ch) && (i === 0 || !/[a-zA-Z_]/.test(code[i - 1]))) {
        let j = i;
        while (j < n && /[0-9._xXa-fA-F]/.test(code[j])) j++;
        out += '<span class="tok-num">' + escHtml(code.slice(i, j)) + '</span>';
        i = j;
        continue;
      }

      if (/[a-zA-Z_]/.test(ch)) {
        let j = i + 1;
        while (j < n && /[a-zA-Z0-9_]/.test(code[j])) j++;
        const word = code.slice(i, j);
        if (KEYWORDS.has(word)) {
          out += '<span class="tok-kw">' + word + '</span>';
        } else if (/^[A-Z]/.test(word)) {
          out += '<span class="tok-type">' + word + '</span>';
        } else if (code[j] === '(') {
          out += '<span class="tok-fn">' + word + '</span>';
        } else {
          out += word;
        }
        i = j;
        continue;
      }

      out += escHtml(ch);
      i++;
    }
    return out;
  }

  document.querySelectorAll('code.lang-valk').forEach((el) => {
    el.innerHTML = highlightValk(el.textContent || '');
  });

  function wireCopy(btn, getText) {
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(getText());
        const orig = btn.textContent;
        btn.textContent = 'Copied';
        setTimeout(() => { btn.textContent = orig; }, 1400);
      } catch {
        btn.textContent = 'Error';
      }
    });
  }

  document.querySelectorAll('.code-block').forEach((block) => {
    const btn = block.querySelector('.copy-btn');
    const code = block.querySelector('pre code');
    if (btn && code) wireCopy(btn, () => code.textContent || '');
  });

  document.querySelectorAll('[data-copy]').forEach((btn) => {
    wireCopy(btn, () => btn.getAttribute('data-copy') || '');
  });

  // Mobile sidebar drawer
  const menuBtn = document.querySelector('.menu-toggle');
  const sidebar = document.querySelector('.sidebar');
  if (menuBtn && sidebar) {
    menuBtn.addEventListener('click', () => sidebar.classList.toggle('open'));
    sidebar.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => sidebar.classList.remove('open'));
    });
  }

  // Click-to-zoom lightbox for terminal SVGs
  const lightbox = document.createElement('div');
  lightbox.className = 'lightbox';
  lightbox.innerHTML = '<img alt="Zoomed terminal preview" />';
  document.body.appendChild(lightbox);
  const lbImg = lightbox.querySelector('img');

  document.querySelectorAll('.term-frame').forEach((frame) => {
    const img = frame.querySelector('img');
    if (!img) return;
    frame.addEventListener('click', () => {
      lbImg.src = img.src;
      lbImg.alt = img.alt;
      lightbox.classList.add('open');
    });
  });

  lightbox.addEventListener('click', () => lightbox.classList.remove('open'));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') lightbox.classList.remove('open');
  });

  // Scroll-spy for same-page sidebar anchors
  const samePageLinks = Array.from(document.querySelectorAll('.sidebar a[href^="#"]'));
  if (samePageLinks.length > 0 && 'IntersectionObserver' in window) {
    const sections = samePageLinks
      .map((a) => document.querySelector(a.getAttribute('href')))
      .filter(Boolean);

    const obs = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          samePageLinks.forEach((a) => a.classList.remove('active'));
          const hit = samePageLinks.find((a) => a.getAttribute('href') === '#' + entry.target.id);
          if (hit) hit.classList.add('active');
        }
      });
    }, { rootMargin: '-18% 0px -68% 0px' });

    sections.forEach((sec) => obs.observe(sec));
  }

  // Gallery category filter
  const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));
  const items = Array.from(document.querySelectorAll('.widget-item'));
  if (filterBtns.length > 0 && items.length > 0) {
    filterBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        filterBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const cat = btn.getAttribute('data-filter') || 'all';
        items.forEach((item) => {
          const match = cat === 'all' || item.getAttribute('data-cat') === cat;
          item.classList.toggle('hidden', !match);
        });
      });
    });
  }
})();

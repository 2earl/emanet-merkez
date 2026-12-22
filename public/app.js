// Emanet Merkez's one script: it only helps; every page works without it.

// 2earl combobox (2EARL_THEME.md → Combobox). A <select data-combo> becomes a text field that
// filters a list as you type: an ARIA 1.2 combobox with a listbox popup. The select stays in the
// form, hidden, and keeps the value, so the form works the same with or without this script.
//
//   <label>City <select name="city" data-combo>…</select></label>
//   <label>District <select name="district" data-combo data-combo-parent="city">
//     <optgroup label="Adana"><option>Seyhan</option>…</optgroup>…</select></label>
//
// With data-combo-parent, the options are the ones in the optgroup named by the parent's value.
// Matching ignores case and Turkish marks: "izmir", "IZMIR" and "İzmir" find İzmir; "cankaya"
// finds Çankaya. Words may come in any order ("bah ev" finds Bahçelievler only if both match).
(() => {
  const tr = document.documentElement.lang === 'tr';
  const say = {
    none: tr ? 'Eşleşen yok' : 'No match',
    results: (n) => (tr ? `${n} sonuç` : `${n} result${n === 1 ? '' : 's'}`),
    toggle: tr ? 'Seçenekleri göster' : 'Show options',
    more: (n) => (tr ? `${n} sonuç daha: yazmaya devam edin` : `${n} more: keep typing`),
    first: tr ? 'Önce üst alanı seçin' : 'Choose the field above first',
  };
  const fold = (s) =>
    s
      .toLocaleLowerCase('tr-TR')
      .replace(/ı/g, 'i')
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .replace(/\s+/g, ' ')
      .trim();
  const LIMIT = 60;
  let seq = 0;

  function enhance(select) {
    const n = ++seq;
    const id = `combo-${n}`;
    const all = [];
    for (const option of select.options) {
      if (option.value === '') continue;
      const group =
        option.parentElement instanceof HTMLOptGroupElement ? option.parentElement.label : '';
      all.push({
        value: option.value,
        label: option.textContent.trim(),
        key: fold(option.textContent),
        group,
      });
    }
    const empty = Array.from(select.options).find((o) => o.value === '');
    const parentName = select.dataset.comboParent;
    const parent = parentName ? select.form?.elements.namedItem(parentName) : null;

    const box = document.createElement('div');
    box.className = 'combo';
    const input = document.createElement('input');
    input.type = 'text';
    input.id = `${id}-input`;
    input.className = 'combo-input';
    input.setAttribute('role', 'combobox');
    input.setAttribute('aria-autocomplete', 'list');
    input.setAttribute('aria-expanded', 'false');
    input.setAttribute('aria-controls', `${id}-list`);
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.setAttribute('translate', 'no');
    // The text field carries "required": a hidden select can't show the browser's message.
    if (select.required) {
      input.required = true;
      select.required = false;
    }
    if (empty && empty.textContent.trim()) input.placeholder = empty.textContent.trim();
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'combo-toggle';
    toggle.tabIndex = -1;
    toggle.setAttribute('aria-label', say.toggle);
    toggle.innerHTML =
      '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    const list = document.createElement('ul');
    list.id = `${id}-list`;
    list.className = 'combo-list';
    list.setAttribute('role', 'listbox');
    list.hidden = true;
    const status = document.createElement('span');
    status.className = 'visually-hidden';
    status.setAttribute('role', 'status');
    box.append(input, toggle, list, status);
    select.after(box);
    select.hidden = true;
    select.tabIndex = -1;
    // The label now names the text field.
    const label =
      select.closest('label') || (select.id && document.querySelector(`label[for="${select.id}"]`));
    if (label) {
      label.htmlFor = input.id;
      if (!label.id) label.id = `${id}-label`;
      list.setAttribute('aria-labelledby', label.id);
    }

    let shown = [];
    let active = -1;
    const pool = () => {
      if (!parent) return all;
      const p = parent.value;
      return p ? all.filter((o) => o.group === p) : [];
    };
    const selected = () =>
      all.find(
        (o) => o.value === select.value && (!parent || !parent.value || o.group === parent.value),
      );
    const sync = () => {
      const s = selected();
      input.value = s ? s.label : '';
      input.disabled = Boolean(parent) && !parent.value && pool().length === 0;
      input.placeholder = input.disabled ? say.first : empty?.textContent.trim() || '';
    };
    const close = () => {
      list.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
      active = -1;
    };
    const mark = (label, query) => {
      if (!query) return document.createTextNode(label);
      // Highlight where the first word matches, comparing folded text letter by letter.
      const word = query.split(' ')[0];
      const folded = fold(label);
      const at = folded.indexOf(word);
      const span = document.createElement('span');
      if (at < 0 || folded.length !== label.length) {
        span.textContent = label;
        return span;
      }
      const m = document.createElement('mark');
      m.textContent = label.slice(at, at + word.length);
      span.append(label.slice(0, at), m, label.slice(at + word.length));
      return span;
    };
    const render = (query) => {
      const words = query ? query.split(' ') : [];
      const hits = pool().filter((o) => words.every((w) => o.key.includes(w)));
      // Names that start with what was typed come first, then the rest in list order.
      hits.sort(
        (a, b) =>
          Number(!a.key.startsWith(words[0] ?? '')) - Number(!b.key.startsWith(words[0] ?? '')),
      );
      shown = hits.slice(0, LIMIT);
      list.replaceChildren();
      shown.forEach((o, i) => {
        const li = document.createElement('li');
        li.id = `${id}-o${i}`;
        li.setAttribute('role', 'option');
        li.setAttribute('aria-selected', String(o.value === select.value));
        li.setAttribute('translate', 'no');
        li.append(mark(o.label, query));
        li.addEventListener('mousedown', (e) => e.preventDefault());
        li.addEventListener('click', () => choose(o));
        list.append(li);
      });
      if (shown.length === 0) {
        const li = document.createElement('li');
        li.className = 'combo-empty';
        li.textContent = say.none;
        list.append(li);
      } else if (hits.length > shown.length) {
        const li = document.createElement('li');
        li.className = 'combo-more';
        li.textContent = say.more(hits.length - shown.length);
        list.append(li);
      }
      status.textContent = shown.length ? say.results(hits.length) : say.none;
    };
    const highlight = (i) => {
      const items = list.querySelectorAll('[role="option"]');
      items.forEach((el) => el.classList.remove('is-active'));
      active = Math.max(-1, Math.min(i, items.length - 1));
      const el = items[active];
      if (el) {
        el.classList.add('is-active');
        input.setAttribute('aria-activedescendant', el.id);
        el.scrollIntoView({ block: 'nearest' });
      } else input.removeAttribute('aria-activedescendant');
    };
    const open = (query = '') => {
      render(query);
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      const current = shown.findIndex((o) => o.value === select.value);
      highlight(query ? 0 : current);
    };
    const set = (value) => {
      if (select.value === value) return;
      select.value = value;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    };
    const choose = (o) => {
      input.value = o.label;
      close();
      set(o.value);
    };
    // Leaving the field: an exact name is taken, an empty field clears, anything else goes back
    // to the last choice, so the form never holds a value that isn't on the list.
    const commit = () => {
      const typed = fold(input.value);
      if (!typed) {
        if (empty) set('');
        input.value = '';
      } else {
        const exact = pool().find((o) => o.key === typed);
        if (exact) set(exact.value);
        const s = selected();
        input.value = s ? s.label : '';
      }
      close();
    };

    input.addEventListener('input', () => open(fold(input.value)));
    input.addEventListener('focus', () => input.select());
    input.addEventListener('click', () => (list.hidden ? open('') : close()));
    input.addEventListener('blur', commit);
    toggle.addEventListener('mousedown', (e) => e.preventDefault());
    toggle.addEventListener('click', () => {
      input.focus();
      if (list.hidden) open('');
      else close();
    });
    input.addEventListener('keydown', (e) => {
      const items = list.querySelectorAll('[role="option"]').length;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (list.hidden)
          open(e.altKey ? '' : fold(input.value === selected()?.label ? '' : input.value));
        else highlight(active + 1 < items ? active + 1 : 0);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (list.hidden) open('');
        else highlight(active > 0 ? active - 1 : items - 1);
      } else if (e.key === 'Home' && !list.hidden) {
        e.preventDefault();
        highlight(0);
      } else if (e.key === 'End' && !list.hidden) {
        e.preventDefault();
        highlight(items - 1);
      } else if (e.key === 'Enter') {
        if (!list.hidden && shown[active]) {
          e.preventDefault();
          choose(shown[active]);
        } else if (!list.hidden) {
          e.preventDefault();
          commit();
        }
      } else if (e.key === 'Escape') {
        if (!list.hidden) {
          e.preventDefault();
          const s = selected();
          input.value = s ? s.label : '';
          close();
        } else if (input.value) {
          e.preventDefault();
          input.value = '';
        }
      } else if (e.key === 'Tab' && !list.hidden && shown[active] && fold(input.value)) {
        choose(shown[active]);
      }
    });
    if (parent) {
      parent.addEventListener('change', () => {
        const s = all.find((o) => o.value === select.value);
        if (s && s.group !== parent.value) set('');
        sync();
      });
    }
    select.addEventListener('change', sync);
    // Enter in another field submits the form without a blur: settle the typed name first.
    select.form?.addEventListener('submit', () => {
      if (document.activeElement === input) commit();
    });
    sync();
  }

  // Parents first, so a district list knows its city when it starts.
  const selects = Array.from(document.querySelectorAll('select[data-combo]'));
  selects.sort(
    (a, b) => Number(Boolean(a.dataset.comboParent)) - Number(Boolean(b.dataset.comboParent)),
  );
  for (const select of selects) enhance(select);
})();

// 2earl file picker (2EARL_THEME.md → File picker). One button stands in for the browser's file
// control; once something is chosen the field shows it (a thumbnail for a photo, the name and size
// for anything else), the button turns into "Retake photo" or "Choose another", and only then does
// the form's submit button appear. Without this script the form still works: the button opens the
// file chooser and the submit button is always there.
//
//   <div class="picker" data-picker="photo" data-max-bytes="15728640">
//     <span class="label" id="p1">Photo of the vehicle</span>
//     <ul class="picked" data-picked hidden></ul>
//     <label class="camera"><input type="file" name="photo" accept="image/*" capture="environment"
//       required aria-labelledby="p1"><span class="button" data-pick>Take a photo</span></label>
//   </div>
//   …<button type="submit" data-picker-submit>Upload photo</button>
//
// data-picker is the kind: photo ("Retake photo"), document ("Choose another"), file (a data file
// such as a CSV; "Choose another file") or files (several, optional; "Choose other files"). data-max-bytes and data-max-files are checked before anything
// is sent, so a phone on a slow network doesn't upload 40 MB to hear it was too big. The server
// checks again; this only saves the wait.
(() => {
  const tr = document.documentElement.lang === 'tr';
  const say = {
    again: {
      photo: tr ? 'Yeniden çek' : 'Retake photo',
      document: tr ? 'Başka dosya seç' : 'Choose another',
      file: tr ? 'Başka bir dosya seç' : 'Choose another file',
      files: tr ? 'Başka dosyalar seç' : 'Choose other files',
    },
    tooBig: (mb) =>
      tr
        ? `${mb} MB’tan büyük. Daha küçüğünü seçin.`
        : `Larger than ${mb} MB. Choose a smaller one.`,
    tooMany: (n) => (tr ? `En çok ${n} dosya seçebilirsiniz.` : `Choose at most ${n} files.`),
    sending: tr ? 'Gönderiliyor…' : 'Sending…',
  };
  const size = (bytes) =>
    bytes < 1024 * 1024
      ? `${Math.max(1, Math.round(bytes / 1024))} KB`
      : `${(bytes / 1024 / 1024).toFixed(1).replace('.', tr ? ',' : '.')} MB`;
  const extension = (name) => (/\.([a-z0-9]{1,5})$/i.exec(name)?.[1] ?? '').toUpperCase();

  for (const field of document.querySelectorAll('[data-picker]')) {
    const input = field.querySelector('input[type=file]');
    const list = field.querySelector('[data-picked]');
    const button = field.querySelector('[data-pick]');
    const form = input?.form;
    if (!input || !list || !button || !form) continue;
    const kind = field.dataset.picker || 'document';
    const maxBytes = Number(field.dataset.maxBytes) || Infinity;
    const maxFiles = Number(field.dataset.maxFiles) || (input.multiple ? Infinity : 1);
    const submits = form.querySelectorAll('[data-picker-submit]');
    // The button's icon stays; only its words change (text, never HTML).
    const glyph = button.querySelector('svg');
    const first = button.textContent.trim();
    const primary = !button.classList.contains('secondary');

    const show = () => {
      list.replaceChildren();
      const files = Array.from(input.files || []);
      let problem = '';
      if (files.length > maxFiles) problem = say.tooMany(maxFiles);
      for (const file of files) {
        const li = document.createElement('li');
        const big = file.size > maxBytes;
        if (big) {
          li.className = 'is-error';
          problem ||= say.tooBig(Math.round(maxBytes / 1024 / 1024));
        }
        // The photo itself, drawn small on a canvas: decoded on the phone, never turned into a URL
        // (no blob: in the CSP). What the browser can't decode (HEIC on most) gets a badge.
        const thumb = badge(file);
        li.append(thumb);
        if (file.type.startsWith('image/') && 'createImageBitmap' in window) {
          window
            .createImageBitmap(file, { resizeHeight: 176, resizeQuality: 'medium' })
            .then((bitmap) => {
              const canvas = document.createElement('canvas');
              canvas.width = bitmap.width;
              canvas.height = bitmap.height;
              canvas.getContext('2d')?.drawImage(bitmap, 0, 0);
              bitmap.close();
              canvas.setAttribute('aria-hidden', 'true');
              thumb.replaceWith(canvas);
            })
            .catch(() => {});
        }
        const text = document.createElement('span');
        const name = document.createElement('span');
        name.className = 'picked-name';
        name.textContent = file.name;
        const meta = document.createElement('span');
        meta.className = 'picked-size';
        meta.textContent = size(file.size);
        text.append(name, meta);
        li.append(text);
        list.append(li);
      }
      if (problem) {
        const li = document.createElement('li');
        li.className = 'picked-problem';
        li.setAttribute('role', 'alert');
        li.textContent = problem;
        list.append(li);
      }
      list.hidden = files.length === 0;
      // The browser refuses to send the form while this is set, and says why.
      input.setCustomValidity(problem);
      // Something chosen: the button offers to do it again, quieter, and the submit steps in.
      const chosen = files.length > 0;
      button.replaceChildren(
        ...(glyph ? [glyph, ' '] : []),
        chosen ? (say.again[kind] ?? say.again.document) : first,
      );
      if (primary) button.classList.toggle('secondary', chosen);
      wait();
    };
    const badge = (file) => {
      const b = document.createElement('span');
      b.className = 'picked-badge';
      b.setAttribute('aria-hidden', 'true');
      b.textContent = extension(file.name) || (tr ? 'DOSYA' : 'FILE');
      return b;
    };
    // A required picker hides its form's submit until there is something valid to send.
    const wait = () => {
      if (!input.required) return;
      const ready = (input.files?.length ?? 0) > 0 && input.checkValidity();
      for (const submit of submits) submit.classList.toggle('is-waiting', !ready);
    };
    input.addEventListener('change', show);
    form.addEventListener('submit', (event) => {
      if (event.defaultPrevented || !form.checkValidity()) return;
      // One tap, one upload: a slow network invites a second tap.
      for (const submit of submits) {
        submit.dataset.label ??= submit.textContent;
        submit.disabled = true;
        submit.textContent = say.sending;
      }
    });
    // Back from the next page (the browser's page cache): ready to send again.
    window.addEventListener('pageshow', (event) => {
      if (!event.persisted) return;
      for (const submit of submits) {
        submit.disabled = false;
        if (submit.dataset.label) submit.textContent = submit.dataset.label;
      }
    });
    if (input.files?.length) show();
    else wait();
  }
})();

// Keys for working through reviews without the mouse: j and k move down and up a list (any link
// marked data-row), Enter opens it (the browser does that), n follows the link marked
// data-key="n" (Next review), and / goes to the search box. Ignored while typing in a field or
// with Ctrl, Alt or Cmd held, so nothing the browser or a screen reader uses is taken.
(() => {
  const typing = (target) =>
    target instanceof HTMLElement &&
    (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey) return;
    if (document.querySelector('dialog[open]')) return;
    if (typing(event.target)) return;
    if (event.key === '/') {
      const search = document.querySelector('form[role=search] input[name=q]');
      if (search) {
        event.preventDefault();
        search.focus();
      }
      return;
    }
    if (event.key === 'n') {
      const next = document.querySelector('a[data-key="n"]');
      if (next) {
        event.preventDefault();
        next.click();
      }
      return;
    }
    if (event.key !== 'j' && event.key !== 'k') return;
    const rows = Array.from(document.querySelectorAll('a[data-row]'));
    if (rows.length === 0) return;
    event.preventDefault();
    const at = rows.indexOf(document.activeElement);
    const to =
      at === -1
        ? event.key === 'j'
          ? 0
          : rows.length - 1
        : Math.min(rows.length - 1, Math.max(0, at + (event.key === 'j' ? 1 : -1)));
    rows[to].focus();
    rows[to].closest('tr')?.scrollIntoView({ block: 'nearest' });
  });
})();

// A print button: the page's own content, without the rail (see @media print in app.css).
document.addEventListener('click', (event) => {
  const target = event.target;
  if (target && typeof target.closest === 'function' && target.closest('[data-print]')) {
    window.print();
  }
});

// Lightweight live toast notifications for copy actions and theme switches.
const showToast = (() => {
  let el = null;
  let timer = 0;
  return (message) => {
    if (!message) return;
    if (!el) {
      el = document.createElement('div');
      el.className = 'ui-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.append(el);
    }
    el.textContent = message;
    el.classList.add('is-visible');
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      el?.classList.remove('is-visible');
    }, 2200);
  };
})();

// One-click copy for IBANs, identifiers, and draft textareas (data-copy or data-copy-target).
(() => {
  if (!window.navigator?.clipboard?.writeText) return;
  const tr = document.documentElement.lang === 'tr';
  const done = tr ? 'Kopyalandı' : 'Copied';
  const toastMsg = tr ? 'Panoya kopyalandı' : 'Copied to clipboard';
  document.addEventListener('click', (event) => {
    const target = event.target;
    const button =
      target && typeof target.closest === 'function'
        ? target.closest('button[data-copy], button[data-copy-target]')
        : null;
    if (!button) return;
    event.stopPropagation();
    const targetId = button.dataset.copyTarget;
    const source = targetId ? document.getElementById(targetId) : null;
    const text =
      button.dataset.copy ??
      (source && 'value' in source ? String(source.value) : (source?.textContent ?? ''));
    if (!text) return;
    const label = button.dataset.label || button.textContent || '';
    button.dataset.label = label;
    void window.navigator.clipboard.writeText(text).then(() => {
      button.textContent = done;
      button.classList.add('copied');
      showToast(toastMsg);
      window.clearTimeout(Number(button.dataset.timer || 0));
      button.dataset.timer = String(
        window.setTimeout(() => {
          button.textContent = button.dataset.label || label;
          button.classList.remove('copied');
        }, 1800),
      );
    });
  });
})();

// 2earl theme switcher: Auto (device) / Light / Dark, persisted in localStorage.
(() => {
  const KEY = 'emanet.theme';
  const MODES = ['auto', 'light', 'dark'];
  const tr = document.documentElement.lang === 'tr';
  const labels = {
    auto: tr ? 'Tema: Otomatik' : 'Theme: Auto',
    light: tr ? 'Tema: Açık' : 'Theme: Light',
    dark: tr ? 'Tema: Koyu' : 'Theme: Dark',
  };
  const icons = {
    auto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3v18M12 7l5 5-5 5"/></svg>',
    light:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    dark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
  };
  const read = () => {
    try {
      const saved = window.localStorage.getItem(KEY);
      return saved && MODES.includes(saved) ? saved : 'auto';
    } catch {
      return 'auto';
    }
  };
  const apply = (mode) => {
    if (mode === 'auto') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.dataset.theme = mode;
    const isDark =
      mode === 'dark' ||
      (mode === 'auto' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);
    for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
      meta.setAttribute('content', isDark ? '#0d0e11' : '#f6f7f9');
    }
  };
  let current = read();
  apply(current);

  const railAccount = document.querySelector('.rail .account');
  if (!railAccount) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'theme-btn';
  const sync = () => {
    btn.setAttribute('aria-label', labels[current]);
    btn.setAttribute('title', labels[current]);
    btn.innerHTML = `${icons[current]}<span>${labels[current]}</span>`;
  };
  btn.addEventListener('click', () => {
    current = MODES[(MODES.indexOf(current) + 1) % MODES.length];
    try {
      window.localStorage.setItem(KEY, current);
    } catch {
      // Private browsing: applies for this view only.
    }
    apply(current);
    sync();
    showToast(labels[current]);
  });
  railAccount.prepend(btn);
  sync();
})();

// Mobile menu drawer: close on Escape or outside tap.
(() => {
  const menu = document.querySelector('.rail .menu');
  if (!menu) return;
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.open) {
      menu.open = false;
      menu.querySelector('summary')?.focus();
    }
  });
  document.addEventListener('click', (event) => {
    if (!menu.open) return;
    const target = event.target;
    if (target instanceof window.Node && !target.closest?.('.rail')) {
      menu.open = false;
    }
  });
})();

// Light-dismiss fallback for native <dialog closedby="any"> where closedBy isn't supported yet.
const enableBackdropDismiss = (dialog) => {
  if ('closedBy' in window.HTMLDialogElement.prototype) return;
  let pressedOutside = false;
  const outside = (e) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  dialog.addEventListener('pointerdown', (e) => {
    pressedOutside = outside(e);
  });
  dialog.addEventListener('pointerup', (e) => {
    if (pressedOutside && outside(e)) dialog.close();
  });
};

// Command palette (Cmd+K / Ctrl+K) for quick navigation, filters, and global search.
(() => {
  const navLinks = Array.from(document.querySelectorAll('.rail nav a[href]'));
  const searchForm = document.querySelector('.topbar form[role="search"]');
  if (navLinks.length === 0 && !searchForm) return;
  const tr = document.documentElement.lang === 'tr';
  const fold = (s) =>
    s
      .toLocaleLowerCase('tr-TR')
      .replace(/ı/g, 'i')
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .replace(/\s+/g, ' ')
      .trim();

  if (searchForm) {
    const label = searchForm.querySelector('label');
    if (label && !label.querySelector('.search-kbd')) {
      const kbdBtn = document.createElement('button');
      kbdBtn.type = 'button';
      kbdBtn.className = 'search-kbd';
      kbdBtn.textContent = /Mac|iPhone|iPad/i.test(window.navigator?.platform || '')
        ? '⌘K'
        : 'Ctrl+K';
      kbdBtn.setAttribute(
        'aria-label',
        tr ? 'Komut paletini aç (⌘K)' : 'Open command palette (⌘K)',
      );
      kbdBtn.addEventListener('click', () => openPalette());
      label.append(kbdBtn);
    }
  }

  const items = [];
  for (const a of navLinks) {
    let group = tr ? 'Bölümler' : 'Sections';
    let prev = a.previousElementSibling;
    while (prev) {
      if (prev.classList.contains('group')) {
        group = prev.textContent.trim();
        break;
      }
      prev = prev.previousElementSibling;
    }
    const label = (a.querySelector('span')?.textContent || a.textContent || '').trim();
    const icon = a.querySelector('svg')?.outerHTML || '';
    items.push({
      group,
      label,
      key: fold(`${group} ${label}`),
      icon,
      run: () => window.location.assign(a.href),
    });
  }
  for (const tab of document.querySelectorAll('.tabs a[href]')) {
    const label = tab.textContent.replace(/\s+/g, ' ').trim();
    items.push({
      group: tr ? 'Bu sayfadaki görünümler' : 'Views on this page',
      label,
      key: fold(label),
      icon: '',
      run: () => window.location.assign(tab.href),
    });
  }
  const nextReview = document.querySelector('a[data-key="n"]');
  if (nextReview) {
    items.push({
      group: tr ? 'İşlemler' : 'Actions',
      label: nextReview.textContent.trim(),
      sub: 'n',
      key: fold(nextReview.textContent),
      icon: nextReview.querySelector('svg')?.outerHTML || '',
      run: () => nextReview.click(),
    });
  }
  const printBtn = document.querySelector('[data-print]');
  if (printBtn) {
    items.push({
      group: tr ? 'İşlemler' : 'Actions',
      label: printBtn.textContent.trim() || (tr ? 'Yazdır' : 'Print'),
      key: fold(printBtn.textContent || 'print yazdir'),
      icon: '',
      run: () => window.print(),
    });
  }

  const dialog = document.createElement('dialog');
  dialog.className = 'cmd-dialog';
  dialog.setAttribute('closedby', 'any');
  dialog.setAttribute('aria-label', tr ? 'Komut paleti' : 'Command palette');
  dialog.innerHTML = `<div class="cmd-head">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>
      <input type="search" autocomplete="off" spellcheck="false" placeholder="${tr ? 'Sayfaya git veya plaka, görevli, kurum ara…' : 'Jump to page or search plates, agents, companies…'}">
      <button type="button" class="secondary cmd-close">${tr ? 'Kapat' : 'Esc'}</button>
    </div>
    <ul class="cmd-list" role="listbox"></ul>`;
  document.body.append(dialog);
  enableBackdropDismiss(dialog);

  const input = dialog.querySelector('input');
  const list = dialog.querySelector('.cmd-list');
  const closeBtn = dialog.querySelector('.cmd-close');
  let active = 0;
  let visible = [];

  const highlight = (idx) => {
    const els = list.querySelectorAll('[role="option"]');
    els.forEach((el) => el.classList.remove('is-active'));
    if (els.length === 0) {
      active = -1;
      return;
    }
    active = Math.max(0, Math.min(idx, els.length - 1));
    els[active].classList.add('is-active');
    els[active].scrollIntoView({ block: 'nearest' });
  };

  const render = () => {
    const raw = input.value.trim();
    const q = fold(raw);
    const words = q ? q.split(' ') : [];
    const matched = items.filter((item) => words.every((w) => item.key.includes(w)));
    visible = [...matched];
    if (raw.length >= 2 && searchForm) {
      visible.unshift({
        group: tr ? 'Ara' : 'Search',
        label: tr
          ? `“${raw}” için plaka, görevli, kurum ara`
          : `Search plates, agents, companies for “${raw}”`,
        sub: '↵',
        key: q,
        icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>',
        run: () =>
          window.location.assign(`/search?${new window.URLSearchParams({ q: raw }).toString()}`),
      });
    }
    list.replaceChildren();
    if (visible.length === 0) {
      const li = document.createElement('li');
      li.className = 'cmd-empty';
      li.textContent = tr ? 'Eşleşen sonuç yok.' : 'No matching command.';
      list.append(li);
      active = -1;
      return;
    }
    let lastGroup = '';
    visible.forEach((item, idx) => {
      if (item.group !== lastGroup) {
        lastGroup = item.group;
        const g = document.createElement('li');
        g.className = 'cmd-group';
        g.textContent = item.group;
        list.append(g);
      }
      const li = document.createElement('li');
      li.className = 'cmd-item';
      li.setAttribute('role', 'option');
      li.innerHTML = `${item.icon}<span></span>${item.sub ? `<span class="cmd-item-sub"><kbd>${item.sub}</kbd></span>` : ''}`;
      li.querySelector('span').textContent = item.label;
      li.addEventListener('click', () => {
        dialog.close();
        item.run();
      });
      li.addEventListener('mouseenter', () => highlight(idx));
      list.append(li);
    });
    highlight(0);
  };

  function openPalette() {
    input.value = '';
    render();
    dialog.showModal();
    input.focus();
  }

  closeBtn.addEventListener('click', () => dialog.close());
  input.addEventListener('input', render);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      highlight(active + 1 < visible.length ? active + 1 : 0);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      highlight(active > 0 ? active - 1 : visible.length - 1);
    } else if (e.key === 'Enter' && visible[active]) {
      e.preventDefault();
      const chosen = visible[active];
      dialog.close();
      chosen.run();
    }
  });
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (dialog.open) dialog.close();
      else openPalette();
    }
  });
})();

// Evidence Lightbox (<dialog>) on delivery reviews: zoom and inspect next to expected plate/VIN.
(() => {
  const gallery = document.querySelector('ul.evidence');
  if (!gallery) return;
  const links = Array.from(gallery.querySelectorAll('li a[href]'));
  if (links.length === 0) return;
  const tr = document.documentElement.lang === 'tr';
  const expectedPlate = gallery.dataset.plate || '';
  const expectedVin = gallery.dataset.vin || '';

  const items = links.map((a) => {
    const li = a.closest('li');
    const title = li?.querySelector(':scope > span')?.textContent?.trim() || '';
    const meta = li?.querySelector(':scope > .hint')?.textContent?.trim() || '';
    const warn = li?.querySelector(':scope > .status.rejected')?.textContent?.trim() || '';
    return { href: a.href, title, meta, warn };
  });

  const dialog = document.createElement('dialog');
  dialog.className = 'lightbox';
  dialog.setAttribute('closedby', 'any');
  dialog.setAttribute('aria-labelledby', 'lb-title');
  dialog.innerHTML = `<header class="lb-head">
      <h2 id="lb-title" class="lb-title"></h2>
      <div class="lb-meta"></div>
      <div class="lb-tools">
        <button type="button" class="secondary" data-lb-zoom>${tr ? 'Yakınlaştır (2×)' : 'Zoom (2×)'}</button>
        <a class="button secondary" target="_blank" rel="noopener" data-lb-open>${tr ? 'Yeni sekmede aç' : 'Open original'}</a>
        <button type="button" class="secondary" data-lb-close>${tr ? 'Kapat' : 'Close'}</button>
      </div>
    </header>
    <div class="lb-stage"><img alt=""></div>
    <footer class="lb-foot">
      <span data-lb-count></span>
      <div class="lb-nav">
        <button type="button" class="secondary" data-lb-prev>${tr ? '← Önceki' : '← Previous'}</button>
        <button type="button" class="secondary" data-lb-next>${tr ? 'Sonraki →' : 'Next →'}</button>
      </div>
    </footer>`;
  document.body.append(dialog);
  enableBackdropDismiss(dialog);

  const titleEl = dialog.querySelector('#lb-title');
  const metaEl = dialog.querySelector('.lb-meta');
  const stage = dialog.querySelector('.lb-stage');
  const img = stage.querySelector('img');
  const openLink = dialog.querySelector('[data-lb-open]');
  const zoomBtn = dialog.querySelector('[data-lb-zoom]');
  const closeBtn = dialog.querySelector('[data-lb-close]');
  const prevBtn = dialog.querySelector('[data-lb-prev]');
  const nextBtn = dialog.querySelector('[data-lb-next]');
  const countEl = dialog.querySelector('[data-lb-count]');
  let index = 0;

  const setZoom = (on) => {
    stage.classList.toggle('is-zoomed', on);
    zoomBtn.textContent = on
      ? tr
        ? 'Sığdır (1×)'
        : 'Fit (1×)'
      : tr
        ? 'Yakınlaştır (2×)'
        : 'Zoom (2×)';
  };

  const show = (i) => {
    index = (i + items.length) % items.length;
    const item = items[index];
    setZoom(false);
    titleEl.textContent = item.title;
    img.src = item.href;
    img.alt = item.title;
    openLink.href = item.href;
    metaEl.replaceChildren();
    if (expectedPlate) {
      const p = document.createElement('span');
      p.className = 'plate';
      const inner = document.createElement('span');
      inner.textContent = expectedPlate;
      p.append(inner);
      metaEl.append(p);
    }
    if (expectedVin) {
      const v = document.createElement('code');
      v.textContent = `VIN ${expectedVin}`;
      metaEl.append(v);
    }
    if (item.meta) {
      const m = document.createElement('span');
      m.textContent = item.meta;
      metaEl.append(m);
    }
    if (item.warn) {
      const w = document.createElement('span');
      w.className = 'status rejected';
      w.textContent = item.warn;
      metaEl.append(w);
    }
    countEl.textContent = `${index + 1} / ${items.length}`;
    prevBtn.disabled = items.length < 2;
    nextBtn.disabled = items.length < 2;
  };

  links.forEach((a, i) => {
    a.addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      show(i);
      dialog.showModal();
      closeBtn.focus();
    });
  });
  zoomBtn.addEventListener('click', () => setZoom(!stage.classList.contains('is-zoomed')));
  img.addEventListener('click', () => setZoom(!stage.classList.contains('is-zoomed')));
  closeBtn.addEventListener('click', () => dialog.close());
  prevBtn.addEventListener('click', () => show(index - 1));
  nextBtn.addEventListener('click', () => show(index + 1));
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      show(index - 1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      show(index + 1);
    } else if ((e.key === 'z' || e.key === 'Z') && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      setZoom(!stage.classList.contains('is-zoomed'));
    }
  });
})();

// Sortable & interactive data tables (Modern Web Guidance sortable-table + whole-row target).
(() => {
  const tr = document.documentElement.lang === 'tr';
  const collator = new window.Intl.Collator(tr ? 'tr-TR' : 'en', {
    numeric: true,
    sensitivity: 'base',
  });
  const live = document.createElement('div');
  live.className = 'visually-hidden';
  live.setAttribute('role', 'status');
  document.body.append(live);

  for (const wrap of document.querySelectorAll('.table-wrap')) {
    if (!wrap.hasAttribute('tabindex')) wrap.setAttribute('tabindex', '0');
    if (!wrap.hasAttribute('role')) wrap.setAttribute('role', 'region');
    if (!wrap.hasAttribute('aria-label') && !wrap.hasAttribute('aria-labelledby')) {
      const heading = wrap.closest('section.card')?.querySelector('.card-head h2');
      wrap.setAttribute('aria-label', heading?.textContent?.trim() || (tr ? 'Tablo' : 'Table'));
    }
  }

  const parseNumber = (text) => {
    const cleaned = text.replace(/[₺\s]/g, '');
    if (!/^-?[\d.,]+$/.test(cleaned)) return NaN;
    if (cleaned.includes(',') && cleaned.includes('.')) {
      return Number(
        cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')
          ? cleaned.replace(/\./g, '').replace(',', '.')
          : cleaned.replace(/,/g, ''),
      );
    }
    if (cleaned.includes(',')) {
      const parts = cleaned.split(',');
      return Number(parts[1]?.length === 2 ? cleaned.replace(',', '.') : cleaned.replace(/,/g, ''));
    }
    return Number(cleaned);
  };

  const cellValue = (cell, numeric) => {
    if (!cell) return numeric ? -Infinity : '';
    const time = cell.querySelector('time[datetime]');
    if (time) return time.getAttribute('datetime') || '';
    const raw = cell.textContent.trim();
    if (!numeric) return raw;
    const n = parseNumber(raw);
    return Number.isFinite(n) ? n : -Infinity;
  };

  for (const table of document.querySelectorAll('table:not(.doc-lines)')) {
    const headRow = table.tHead?.rows[0];
    const tbody = table.tBodies[0];
    if (!headRow || !tbody || tbody.rows.length < 2) continue;

    for (const th of Array.from(headRow.cells)) {
      const label = th.textContent.trim();
      if (!label || th.querySelector('button, input, a')) continue;
      th.classList.add('is-sortable');
      th.setAttribute('scope', 'col');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sort-btn';
      btn.setAttribute('aria-description', tr ? 'Sıralanabilir' : 'Sortable');
      btn.textContent = label;
      th.replaceChildren(btn);
      btn.addEventListener('click', () => {
        const dir = th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
        for (const other of headRow.cells) other.removeAttribute('aria-sort');
        th.setAttribute('aria-sort', dir);
        const factor = dir === 'ascending' ? 1 : -1;
        const idx = th.cellIndex;
        const numeric = th.classList.contains('num');
        const rows = Array.from(tbody.rows).sort((a, b) => {
          const va = cellValue(a.cells[idx], numeric);
          const vb = cellValue(b.cells[idx], numeric);
          if (numeric) return factor * (va - vb);
          return factor * collator.compare(String(va), String(vb));
        });
        for (const row of rows) {
          if (typeof tbody.moveBefore === 'function') tbody.moveBefore(row, null);
          else tbody.appendChild(row);
        }
        live.textContent = tr
          ? `${label} sütununa göre ${dir === 'ascending' ? 'artan' : 'azalan'} sıralandı, ${rows.length} satır`
          : `Sorted by ${label}, ${dir}, ${rows.length} rows`;
      });
    }

    // Whole-row click navigation when a row has a single primary link.
    for (const row of Array.from(tbody.rows)) {
      const links = Array.from(row.querySelectorAll('a[href]'));
      if (links.length !== 1) continue;
      const href = links[0].href;
      row.dataset.href = href;
      row.addEventListener('click', (event) => {
        const target = event.target;
        if (target?.closest?.('a, button, input, select, textarea, label, form')) return;
        if (window.getSelection?.()?.toString()) return;
        window.location.assign(href);
      });
    }
  }
})();

// Payout batch selection: Select all toggle + live net total + zero-selection guard.
(() => {
  const form = document.querySelector('form.payout-pick');
  const bar = form?.querySelector('.payout-bar');
  if (!form || !bar) return;
  const boxes = Array.from(form.querySelectorAll('input[type="checkbox"][name="ids"]'));
  const submit = bar.querySelector('button[type="submit"]');
  if (boxes.length === 0 || !submit) return;
  const tr = document.documentElement.lang === 'tr';

  const actions = document.createElement('div');
  actions.className = 'payout-bar-actions';
  const selectAll = document.createElement('button');
  selectAll.type = 'button';
  selectAll.className = 'secondary';
  const totalEl = document.createElement('span');
  totalEl.className = 'payout-total';
  totalEl.setAttribute('translate', 'no');
  actions.append(selectAll, submit);
  bar.append(totalEl, actions);

  const parseMoney = (text) => {
    const clean = text.replace(/[^0-9.,-]/g, '');
    if (!clean) return 0;
    const norm =
      clean.includes(',') && clean.includes('.')
        ? clean.lastIndexOf(',') > clean.lastIndexOf('.')
          ? clean.replace(/\./g, '').replace(',', '.')
          : clean.replace(/,/g, '')
        : clean.includes(',')
          ? clean.replace(',', '.')
          : clean;
    const n = Number(norm);
    return Number.isFinite(n) ? n : 0;
  };
  const fmtMoney = (n) =>
    `₺${n.toLocaleString(tr ? 'tr-TR' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const update = () => {
    const checked = boxes.filter((b) => b.checked);
    const sum = checked.reduce(
      (acc, b) =>
        acc + parseMoney(b.closest('.payout-row')?.querySelector('.payout-net')?.textContent || ''),
      0,
    );
    submit.disabled = checked.length === 0;
    totalEl.textContent = checked.length > 0 ? fmtMoney(sum) : '';
    selectAll.textContent =
      checked.length === boxes.length
        ? tr
          ? 'Seçimi temizle'
          : 'Clear selection'
        : tr
          ? 'Tümünü seç'
          : 'Select all';
  };
  selectAll.addEventListener('click', () => {
    const allChecked = boxes.every((b) => b.checked);
    for (const b of boxes) b.checked = !allChecked;
    update();
  });
  form.addEventListener('change', update);
  update();
})();

// One-click copy for <pre> code blocks.
(() => {
  if (!window.navigator?.clipboard?.writeText) return;
  const tr = document.documentElement.lang === 'tr';
  for (const pre of document.querySelectorAll('pre')) {
    if (pre.closest('.code-wrap')) continue;
    const wrap = document.createElement('div');
    wrap.className = 'code-wrap';
    pre.before(wrap);
    wrap.append(pre);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'secondary code-copy';
    btn.dataset.copy = pre.textContent || '';
    btn.textContent = tr ? 'Kopyala' : 'Copy';
    wrap.append(btn);
  }
})();

// Price list visual rule builder: syncs structured rows with the canonical semicolon textarea.
(() => {
  const tr = document.documentElement.lang === 'tr';
  for (const root of document.querySelectorAll('[data-price-rules]')) {
    const rowsEl = root.querySelector('[data-rules-rows]');
    const textarea = root.querySelector('textarea[name="rules"]');
    const addBtn = root.querySelector('.rules-add-btn');
    const exampleBtn = root.querySelector('.rules-example-btn');
    if (!rowsEl || !textarea) continue;

    const parseRaw = () =>
      textarea.value
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .map((line) => {
          const parts = line.split(';').map((p) => p.trim());
          return {
            make: parts[0] === '*' ? '' : (parts[0] ?? ''),
            model: parts[1] === '*' ? '' : (parts[1] ?? ''),
            from: parts[2] ?? '',
            to: parts[3] ?? '',
            fee: parts[4] ?? '',
          };
        });

    let items = parseRaw();

    const describeRule = (r) => {
      const make = r.make.trim() || (tr ? 'Tüm markalar' : 'Any make');
      const model = r.model.trim() || (tr ? 'Tüm modeller' : 'Any model');
      const years =
        r.from.trim() && r.to.trim()
          ? `${r.from.trim()}–${r.to.trim()}`
          : r.from.trim()
            ? tr
              ? `${r.from.trim()} ve sonrası`
              : `${r.from.trim()}+`
            : r.to.trim()
              ? tr
                ? `${r.to.trim()} ve öncesi`
                : `≤ ${r.to.trim()}`
              : tr
                ? 'Tüm yıllar'
                : 'Any year';
      const fee = r.fee.trim() ? `₺${r.fee.trim()}` : tr ? 'Ücret girin' : 'Enter fee';
      return `${make} · ${model} · ${years} → ${fee}`;
    };

    const syncTextarea = () => {
      textarea.value = items
        .filter((r) => r.make || r.model || r.from || r.to || r.fee)
        .map(
          (r) =>
            `${r.make.trim() || '*'};${r.model.trim() || '*'};${r.from.trim()};${r.to.trim()};${r.fee.trim()}`,
        )
        .join('\n');
    };

    const render = (focusLast = false) => {
      rowsEl.innerHTML = '';
      if (items.length === 0) {
        const empty = document.createElement('p');
        empty.className = 'rules-empty hint';
        empty.textContent = tr
          ? 'Henüz özel kural yok — tüm araçlar varsayılan ücretle fiyatlandırılır. Özel fiyat eklemek için “Kural ekle” düğmesine tıklayın.'
          : 'No custom rules yet — all vehicles use the default fee. Click “Add rule” to add a specific override.';
        rowsEl.append(empty);
        return;
      }

      items.forEach((item, idx) => {
        const card = document.createElement('div');
        card.className = 'rule-row';

        const grid = document.createElement('div');
        grid.className = 'rule-grid';

        const makeField = (labelText, key, opts = {}) => {
          const lbl = document.createElement('label');
          lbl.className = 'rule-field';
          const span = document.createElement('span');
          span.textContent = labelText;
          const input = document.createElement('input');
          input.type = opts.type || 'text';
          input.value = item[key];
          input.placeholder = opts.placeholder || '';
          if (opts.inputmode) input.inputMode = opts.inputmode;
          if (opts.maxlength) input.maxLength = opts.maxlength;
          input.addEventListener('input', () => {
            item[key] = input.value;
            preview.textContent = describeRule(item);
            validateRow();
            syncTextarea();
          });
          lbl.append(span, input);
          return { lbl, input };
        };

        const fMake = makeField(tr ? 'Marka' : 'Make', 'make', {
          placeholder: tr ? 'Tümü (*)' : 'Any (*)',
          maxlength: 60,
        });
        const fModel = makeField(tr ? 'Model' : 'Model', 'model', {
          placeholder: tr ? 'Tümü (*)' : 'Any (*)',
          maxlength: 60,
        });
        const fFrom = makeField(tr ? 'Başlangıç yılı' : 'From year', 'from', {
          placeholder: tr ? 'Örn. 2020' : 'e.g. 2020',
          inputmode: 'numeric',
          maxlength: 4,
        });
        const fTo = makeField(tr ? 'Bitiş yılı' : 'To year', 'to', {
          placeholder: tr ? 'Örn. 2026' : 'e.g. 2026',
          inputmode: 'numeric',
          maxlength: 4,
        });
        const fFee = makeField(tr ? 'Ücret (₺)' : 'Fee (₺)', 'fee', {
          placeholder: tr ? 'Örn. 25000' : 'e.g. 25000',
          inputmode: 'decimal',
          maxlength: 20,
        });

        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'secondary rule-remove';
        removeBtn.textContent = tr ? 'Kaldır' : 'Remove';
        removeBtn.addEventListener('click', () => {
          items.splice(idx, 1);
          syncTextarea();
          render();
        });

        grid.append(fMake.lbl, fModel.lbl, fFrom.lbl, fTo.lbl, fFee.lbl, removeBtn);

        const foot = document.createElement('div');
        foot.className = 'rule-foot';
        const preview = document.createElement('span');
        preview.className = 'rule-preview';
        preview.textContent = describeRule(item);
        const warn = document.createElement('span');
        warn.className = 'rule-warn';
        foot.append(preview, warn);

        const validateRow = () => {
          const fromN = item.from.trim() ? Number(item.from.trim()) : null;
          const toN = item.to.trim() ? Number(item.to.trim()) : null;
          let msg = '';
          if (item.from.trim() && !/^\d{4}$/.test(item.from.trim())) {
            msg = tr ? 'Başlangıç yılı 4 haneli olmalı' : 'From year must be 4 digits';
          } else if (item.to.trim() && !/^\d{4}$/.test(item.to.trim())) {
            msg = tr ? 'Bitiş yılı 4 haneli olmalı' : 'To year must be 4 digits';
          } else if (fromN !== null && toN !== null && fromN > toN) {
            msg = tr ? 'Başlangıç yılı bitişten büyük olamaz' : 'From year exceeds To year';
          } else if (!item.fee.trim()) {
            msg = tr ? 'Bu kural için ücret (₺) girin' : 'Enter a fee (₺) for this rule';
          }
          warn.textContent = msg;
          card.classList.toggle('is-invalid', Boolean(msg));
        };
        validateRow();

        card.append(grid, foot);
        rowsEl.append(card);
        if (focusLast && idx === items.length - 1) fMake.input.focus();
      });
    };

    addBtn?.addEventListener('click', () => {
      items.push({ make: '', model: '', from: '', to: '', fee: '' });
      render(true);
    });

    exampleBtn?.addEventListener('click', () => {
      items.push({ make: 'BMW', model: '', from: '2020', to: '', fee: '25000' });
      syncTextarea();
      render(false);
    });

    textarea.addEventListener('change', () => {
      items = parseRaw();
      render(false);
    });

    render(false);
  }
})();

// Money page: invoice filter chips + quick "Record payment" auto-fill from open invoice rows.
(() => {
  const filterBar = document.querySelector('[data-invoice-filters]');
  const invTable = document.querySelector('[data-invoice-table]');
  if (filterBar && invTable) {
    const chips = Array.from(filterBar.querySelectorAll('[data-inv-filter]'));
    const rows = Array.from(invTable.querySelectorAll('tbody tr'));
    for (const chip of chips) {
      chip.addEventListener('click', () => {
        for (const c of chips) c.classList.toggle('is-active', c === chip);
        const mode = chip.dataset.invFilter;
        for (const row of rows) {
          const st = row.dataset.invStatus;
          const missing = row.dataset.invMissingNo === '1';
          const notified = row.dataset.invNotified === '1';
          const show =
            mode === 'all' ||
            (mode === 'no-number' ? missing : mode === 'notified' ? notified : st === mode);
          row.hidden = !show;
        }
      });
    }
  }

  const receiptForm = document.querySelector('[data-receipt-form]');
  if (receiptForm) {
    const select = receiptForm.querySelector('select[name="invoice_id"]');
    const amount = receiptForm.querySelector('input[name="amount"]');
    const valueDate = receiptForm.querySelector('input[name="value_date"]');
    const bankRef = receiptForm.querySelector('input[name="bank_ref"]');
    const fillBtn = receiptForm.querySelector('[data-fill-remaining]');
    let autoFilled = false;

    const selectedRemaining = () => select?.selectedOptions?.[0]?.dataset?.remaining || '';

    fillBtn?.addEventListener('click', () => {
      const rem = selectedRemaining();
      if (amount && rem) {
        amount.value = rem;
        autoFilled = true;
        amount.focus();
      }
    });

    select?.addEventListener('change', () => {
      const rem = selectedRemaining();
      if (amount && rem) {
        amount.placeholder = rem;
        if (!amount.value || autoFilled) {
          amount.value = rem;
          autoFilled = true;
        }
      }
    });

    amount?.addEventListener('input', () => {
      autoFilled = false;
    });

    for (const btn of document.querySelectorAll('[data-fill-invoice]')) {
      btn.addEventListener('click', () => {
        const id = btn.dataset.fillInvoice;
        const rem = btn.dataset.fillAmount;
        const ref = btn.dataset.fillRef;
        const dt = btn.dataset.fillDate;
        if (select && id) {
          select.value = id;
          select.dispatchEvent(new Event('change', { bubbles: true }));
        }
        if (amount && rem) {
          amount.value = rem;
          autoFilled = true;
        }
        if (bankRef && ref) {
          bankRef.value = ref;
        }
        if (valueDate && dt) {
          valueDate.value = dt;
        }
        document
          .getElementById('record-payment')
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        bankRef?.focus();
      });
    }
  }
})();

// Audit page: live category chips + instant search over loaded events.
(() => {
  const toolbar = document.querySelector('[data-audit-toolbar]');
  const table = document.querySelector('[data-audit-table]');
  if (!toolbar || !table) return;
  const chips = Array.from(toolbar.querySelectorAll('[data-audit-cat]'));
  const search = toolbar.querySelector('[data-audit-search]');
  const rows = Array.from(table.querySelectorAll('tbody tr'));
  let cat = 'all';

  const apply = () => {
    const q = (search?.value || '').trim().toLowerCase();
    for (const row of rows) {
      const matchCat = cat === 'all' || row.dataset.auditCat === cat;
      const matchText = !q || (row.dataset.auditText || '').includes(q);
      row.hidden = !(matchCat && matchText);
    }
  };

  for (const chip of chips) {
    chip.addEventListener('click', () => {
      cat = chip.dataset.auditCat || 'all';
      for (const c of chips) c.classList.toggle('is-active', c === chip);
      apply();
    });
  }
  search?.addEventListener('input', apply);
})();

// System page: level filter chips for Errors and warnings.
(() => {
  const bar = document.querySelector('[data-ops-filters]');
  const table = document.querySelector('[data-ops-table]');
  if (!bar || !table) return;
  const chips = Array.from(bar.querySelectorAll('[data-ops-level]'));
  const rows = Array.from(table.querySelectorAll('tbody tr'));
  for (const chip of chips) {
    chip.addEventListener('click', () => {
      const level = chip.dataset.opsLevel;
      for (const c of chips) c.classList.toggle('is-active', c === chip);
      for (const row of rows) {
        row.hidden = level !== 'all' && row.dataset.opsLevel !== level;
      }
    });
  }
})();

// Sealed archive page: status filter chips (All / Sealed / Destroyed).
(() => {
  const bar = document.querySelector('[data-archive-filters]');
  const table = document.querySelector('[data-archive-table]');
  if (!bar || !table) return;
  const chips = Array.from(bar.querySelectorAll('[data-archive-filter]'));
  const rows = Array.from(table.querySelectorAll('tbody tr'));
  for (const chip of chips) {
    chip.addEventListener('click', () => {
      const mode = chip.dataset.archiveFilter;
      for (const c of chips) c.classList.toggle('is-active', c === chip);
      for (const row of rows) {
        row.hidden = mode !== 'all' && row.dataset.archiveState !== mode;
      }
    });
  }
})();

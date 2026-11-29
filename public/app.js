// Emanet Merkez's one script: it only helps; every page works without it.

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

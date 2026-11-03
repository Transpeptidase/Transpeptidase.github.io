// Show full author lists on mobile; fit expandable summaries on larger screens.
(() => {
  const list = document.getElementById('paper-list');
  if (!list) return;
  const states = new WeakMap();
  const mobile = window.matchMedia('(max-width: 767px)');
  let frame, nextId = 0;
  function renderNames(target, names) {
    target.replaceChildren();
    names.forEach((name, index) => {
      if (index) target.append(document.createTextNode(', '));
      const span = document.createElement('span');
      span.textContent = name;
      if (name.includes('Qing Wang')) span.className = 'highlight';
      target.append(span);
    });
  }
  function initialize(authors) {
    if (states.has(authors)) return states.get(authors);
    // The static build may already contain an initialized row.
    const names = JSON.parse(authors.dataset.names || JSON.stringify(authors.textContent.split(', ')));
    authors.dataset.names = JSON.stringify(names);
    const row = document.createElement('span');
    row.className = 'authors-row';
    const text = document.createElement('span');
    text.className = 'authors-text';
    text.id = `authors-${nextId++}`;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'authors-toggle';
    button.setAttribute('aria-controls', text.id);
    button.setAttribute('aria-expanded', 'false');
    button.textContent = 'Show all';
    row.append(text, button);
    authors.replaceChildren(row);
    const state = { names, text, button, expanded: false };
    states.set(authors, state);
    button.addEventListener('click', () => {
      state.expanded = !state.expanded;
      authors.classList.toggle('is-expanded', state.expanded);
      button.setAttribute('aria-expanded', String(state.expanded));
      update();
    });
    return state;
  }
  function summary(names, prefixCount, tailCount, minimum = 0) {
    const qing = names.findIndex(name => name.includes('Qing Wang'));
    const indices = new Set();
    for (let i = 0; i < prefixCount; i++) indices.add(i);
    if (qing >= 0) indices.add(qing);
    for (let i = Math.max(0, names.length - tailCount); i < names.length; i++) indices.add(i);
    for (let i = 0; indices.size < Math.min(minimum, names.length); i++) indices.add(i);
    const result = [];
    let previous = -1;
    [...indices].sort((a, b) => a - b).forEach(index => {
      if (index > previous + 1) result.push('…');
      result.push(names[index]);
      previous = index;
    });
    if (previous < names.length - 1) result.push('…');
    return result;
  }
  function update() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      list.querySelectorAll('li').forEach(item => {
        const title = item.querySelector('.paper-title');
        const authors = item.querySelector('.authors');
        if (!title || !authors) return;
        const state = initialize(authors);
        authors.classList.remove('needs-wrap');
        authors.style.removeProperty('--authors-max-width');
        const { names, text, button } = state;
        button.textContent = state.expanded ? 'Show less' : 'Show all';
        button.hidden = true;
        renderNames(text, names);
        if (mobile.matches) {
          authors.classList.add('needs-wrap');
          return;
        }
        if (state.expanded) { button.hidden = false; return; }
        // Short lists stay complete; never omit one or two names just to fit a line.
        if (names.length <= 8) {
          authors.classList.add('needs-wrap');
          return;
        }
        if (text.scrollWidth <= authors.clientWidth + 1) return;
        button.hidden = false;
        const showSummary = candidate => {
          const visibleCount = candidate.filter(name => name !== '…').length;
          if (names.length - visibleCount <= 2) {
            renderNames(text, names);
            if (text.scrollWidth <= text.clientWidth + 1) {
              button.hidden = true;
            } else {
              renderNames(text, candidate);
            }
          } else {
            renderNames(text, candidate);
          }
        };
        const fits = candidate => {
          renderNames(text, candidate);
          return text.scrollWidth <= text.clientWidth + 1;
        };
        const qing = names.findIndex(name => name.includes('Qing Wang'));
        const maxPrefix = Math.max(5, qing >= 0 ? qing + 1 : names.length);
        // Prefer ten or more only when they fit; otherwise use a shorter summary.
        for (const minimum of [10, 0]) {
          for (let tail = Math.min(3, names.length); tail >= 2; tail--) {
            for (let prefix = maxPrefix; prefix >= 5; prefix--) {
              const candidate = summary(names, prefix, tail, minimum);
              if (fits(candidate)) {
                showSummary(candidate);
                return;
              }
            }
          }
        }
        showSummary(summary(names, 5, 3));
        authors.classList.add('needs-wrap');
      });
    });
  }
  new ResizeObserver(update).observe(list);
  mobile.addEventListener('change', update);
  new MutationObserver(records => {
    if (records.some(record => [...record.addedNodes].some(node =>
      node.nodeType === 1 && (node.matches('li, ul') || node.querySelector('li'))
    ))) update();
  }).observe(list, { childList: true, subtree: true });
  document.fonts.ready.then(update);
  update();
})();

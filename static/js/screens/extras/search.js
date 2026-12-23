// Accent-insensitive search over the rules: hides the sections that do not match and marks
// the words found in the others.

/** Lower case without accents, one character for one character so that positions hold. */
export const fold = (text) => Array.from(String(text), (c) =>
  (c.normalize('NFD')[0] || c).toLowerCase()[0]).join('').replace(/[’‘]/g, "'");

function unmark(root) {
  for (const mark of root.querySelectorAll('mark')) {
    const parent = mark.parentNode;
    mark.replaceWith(mark.textContent);
    parent.normalize();
  }
}

function markText(node, needle) {
  const folded = fold(node.data);
  const hits = [];
  for (let at = folded.indexOf(needle); at >= 0; at = folded.indexOf(needle, at + needle.length)) hits.push(at);
  for (const at of hits.reverse()) {
    const found = node.splitText(at);
    found.splitText(needle.length);
    const mark = document.createElement('mark');
    found.replaceWith(mark);
    mark.append(found);
  }
}

function markAll(el, needle) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const texts = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.parentElement.closest('svg, button, .calc')) texts.push(n);
  }
  texts.forEach((n) => markText(n, needle));
}

/**
 * Filters the chapters (elements holding .ref-section children). A match in the chapter title
 * keeps the whole chapter. Returns the number of sections shown, and hides empty chapters.
 */
export function search(chapters, query) {
  const needle = fold(query.trim());
  let shown = 0;
  for (const chapter of chapters) {
    unmark(chapter);
    const whole = needle && fold(chapter.querySelector('h2').textContent).includes(needle);
    let count = 0;
    for (const section of chapter.querySelectorAll('.ref-section')) {
      const match = !needle || whole || fold(section.textContent).includes(needle);
      section.hidden = !match;
      if (match) count += 1;
      if (match && needle.length > 1) markAll(section, needle);
    }
    chapter.hidden = count === 0;
    shown += count;
  }
  return shown;
}

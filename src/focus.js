// Keeps the Tab key inside an open layer: after the last control comes the first again.
const CONTROLS = 'a[href], button, input, select, textarea, summary';

export function trapFocus(layer) {
  layer.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const controls = [...layer.querySelectorAll(CONTROLS)].filter(
      (el) => !el.disabled && el.getClientRects().length,
    );
    if (!controls.length) return;
    const at = controls.indexOf(layer.ownerDocument.activeElement);
    const end = e.shiftKey ? 0 : controls.length - 1;
    // From a heading, which has focus but is not a control, Tab goes on by itself.
    if (at !== end && !(at < 0 && e.shiftKey)) return;
    e.preventDefault();
    controls[e.shiftKey ? controls.length - 1 : 0].focus();
  });
}

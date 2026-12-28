
(() => {
  const trigger = document.getElementById('mt-open-demo');
  const popup = document.getElementById('mt-demo-popup');
  if (!trigger || !popup.showModal) return;
  trigger.setAttribute('aria-haspopup','dialog');
  const fullTab = popup.querySelector('a');
  fullTab.href = trigger.href;
  function dismiss() {
    popup.querySelector('iframe')?.remove();
    popup.close();
    trigger.focus({preventScroll:true});
  }
  popup.querySelector('button').addEventListener('click', dismiss);
  fullTab.addEventListener('click', dismiss);
  popup.addEventListener('cancel', e => { e.preventDefault(); dismiss(); });
  popup.addEventListener('click', e => {
    if (e.target !== popup) return;
    const r = popup.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dismiss();
  });
  trigger.addEventListener('click', e => {
    if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (popup.open) return;
    popup.showModal();
    const frame = document.createElement('iframe');
    frame.title = 'Introduction to MEDTells Interactive Demo';
    frame.allowFullscreen = true;
    frame.addEventListener('load', () => {
      frame.contentDocument?.addEventListener('keydown', key => {
        if (key.key === 'Escape' && !document.fullscreenElement) {
          key.preventDefault();
          key.stopImmediatePropagation();
          dismiss();
        }
      }, true);
    });
    frame.src = trigger.href;
    popup.append(frame);
  });
})();

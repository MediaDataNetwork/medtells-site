function revealTranscript() {
  if (location.hash === '#transcript') document.querySelector('#transcript').open = true;
}
window.addEventListener('hashchange', revealTranscript);
document.querySelector('#read').addEventListener('click', () => { document.querySelector('#transcript').open = true; });
revealTranscript();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});

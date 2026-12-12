const plans = Array.from(document.querySelectorAll('.plan'));
const modeButtons = document.querySelectorAll('[data-mode]');
const dialog = document.querySelector('dialog[aria-labelledby="choice"]');
let annual = true;
function setBilling(mode) {
  annual = mode === 'year';
  modeButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode === mode)));
  plans.forEach(plan => {
    const {month,year,rate,save} = plan.dataset;
    plan.querySelector('.price strong').textContent = '$' + (annual ? rate : month);
    plan.querySelector('small').textContent = annual ? '/mo equivalent' : '/month';
    plan.querySelector('.cost').textContent = annual ? '$'+year+' billed annually' : '$'+month+' billed monthly';
    plan.querySelector('.difference').textContent = annual ? 'Save $'+save+' a year vs. $'+month+' monthly' : 'Save $'+save+' a year with annual billing';
  });
}
modeButtons.forEach(button => button.onclick = () => setBilling(button.dataset.mode));
document.querySelector('.switch').hidden = false;
plans.forEach(plan => {
  plan.querySelector('.select').addEventListener('click', event => {
    if (!dialog.showModal || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    document.querySelector('#choice').textContent = plan.querySelector('.name').textContent;
    document.querySelector('#total').textContent = plan.querySelector('.cost').textContent;
    dialog.showModal();
  });
});
dialog.querySelectorAll('button').forEach(button => button.onclick = () => dialog.close());
document.querySelectorAll('.answers a').forEach((answer,index) => {
  answer.addEventListener('click', () => {
    plans.forEach((plan,i) => plan.classList.toggle('match',i === index));
    plans[index].querySelector('.select').focus({preventScroll:true});
  });
});
const film = document.getElementById('film');
const movie = film.querySelector('video');
const watch = document.getElementById('watch');
if (typeof film.showModal === 'function') {
  watch.setAttribute('aria-haspopup','dialog');
  watch.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    film.showModal();
    if (movie.ended) movie.currentTime = 0;
    movie.play().catch(() => {
      // Native controls remain available if the browser requires another tap.
      if (film.open) movie.focus();
    });
  });
  film.querySelector('button').onclick = () => film.close();
  film.addEventListener('close', () => movie.pause());
  window.addEventListener('pagehide', () => movie.pause());
}

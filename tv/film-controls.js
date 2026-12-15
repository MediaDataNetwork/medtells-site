(()=>{const v=document.querySelector('video');if(!v)return;
const b=document.createElement('button');b.type='button';b.className='network-play';
function sync(){b.textContent=v.paused?(v.ended?'↻ Replay':v.currentTime?'▶ Resume':'▶ Watch now'):'Ⅱ Pause'}
b.addEventListener('click',()=>{if(v.paused){v.scrollIntoView({block:'center'});v.play().catch(()=>{b.textContent='Try again or use video controls';v.focus()})}else v.pause()});
for(const evt of ['play','pause','ended','emptied'])v.addEventListener(evt,sync);
sync();v.after(b)})();
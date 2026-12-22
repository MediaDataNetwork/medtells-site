(()=>{
const $=id=>document.getElementById(id);
async function models(){
 let engines={};
 self.onmessage=async({data:{id,type,input,speed}})=>{
 try{
 if(!engines[type]){
 let mic=type==='mic',root='https://cdn.jsdelivr.net/npm/',dist=root+'@huggingface/transformers@3.5.1/dist/';
 let file=await (await fetch(mic?dist+'transformers.min.js':root+'kokoro-js@1.2.1/dist/kokoro.web.js',{credentials:'omit',referrerPolicy:'no-referrer'})).arrayBuffer();
 let hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',file)),b=>b.toString(16).padStart(2,'0')).join('');
 if(hash!==(mic?'79fad8c1c2fd165bf1e77ace20ce023fab4dc13b6621f0e586c9b8c59c4d09d8':'6067712fe4c43cdb36c762f860a5ab8d96ea1d9c8882466438eb9f3d0d20be8f'))throw Error('Library integrity');
 let lib=await import(URL.createObjectURL(new Blob([file],{type:'text/javascript'})));
 let cfg={device:'wasm',dtype:'q8',progress_callback:e=>{if(e.status==='progress'&&e.total>5e6)postMessage({id,p:Math.floor(e.progress)})}};
 if(mic){lib.env.allowLocalModels=false;lib.env.backends.onnx.wasm.wasmPaths=dist;engines[type]=await lib.pipeline('automatic-speech-recognition','onnx-community/whisper-tiny.en',cfg)}
 else{lib.env.wasmPaths=dist;engines[type]=await lib.KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',cfg)}
 }
 if(!input)return postMessage({id,result:true});
 const result=type==='mic'?(await engines[type](input,{do_sample:false,max_new_tokens:90})).text.trim():(await engines[type].generate(input,{voice:'af_heart',speed:speed||0.86})).audio.slice();
 postMessage({id,result})
 }catch(e){postMessage({id,error:e.message})}
 }
}
let seq=0,workers={},jobs={},enabled=false,player,source,finishSound,version=0,rec=null,prepared=false,reply='';
function info(s){$('sayState').textContent=s;$('dictState').textContent=s}
function run(type,input,valid){
 return new Promise((resolve,reject)=>{
 let w=workers[type];
 if(!w){
 let url=URL.createObjectURL(new Blob(['('+models.toString()+')()'],{type:'text/javascript'}));w=workers[type]=new Worker(url,{type:'module'});URL.revokeObjectURL(url);
 w.onmessage=({data:d})=>{let j=jobs[d.id];if(!j)return;if(d.p!=null){if(j.valid())info((type==='mic'?'Loading dictation':'Loading Ms. Claire')+' · '+d.p+'%');return}clearTimeout(j.timer);delete jobs[d.id];if(d.error)j.reject(Error(d.error));else j.resolve(d.result)};
 w.onerror=()=>{for(let j of Object.values(jobs))if(j.type===type)j.reject(Error('Audio worker'));w.terminate();delete workers[type]}
 }
 let id=++seq;jobs[id]={resolve,reject,type,valid,timer:setTimeout(()=>{delete jobs[id];reject(Error('Audio timeout'))},180000)};w.postMessage({id,type,input,speed:Number($('speed')?.value||.86)})
 })
}
let gain;
function volume(){if(gain)gain.gain.value=Number($('vol')?.value??80)/100}
function quiet(){window.teacherAudio?.(null);document.body.classList.remove('talking');version++;if(source){source.stop();source=null}finishSound?.();finishSound=null;$('stopVoice').hidden=true}
function setVoice(on){enabled=on;$('listen').textContent=on?'Voice on · Turn off':'Hear Ms. Claire';$('listen').setAttribute('aria-pressed',String(on))}
function promptText(){let [,title,body,c]=state();return title+'. '+body+(c.length===2&&$('uncover')?.hidden!==false?' Option one. '+c[0]+'. Option two. '+c[1]+'.':'')}
async function speak(t){
 if(session||!enabled||rec||document.hidden||!t)return;
 quiet();let v=version,valid=()=>v===version;
 try{
 $('stopVoice').hidden=false;info('Preparing Ms. Claire’s voice…');
 player??=new AudioContext();await player.resume();
 t=t.replace(/●/g,' dot, ').replace(/▲/g,' triangle ').replace(/□/g,' blank ').replace(/×/g,' times ').replace(/÷/g,' divided by ').replace(/²/g,' squared ').replace(/³/g,' cubed ').replace(/π/g,' pi ').replace(/θ/g,' theta ').replace(/−(?=\d)/g,' negative ').replace(/−/g,' minus ').replace(/(\d)\/(\d)/g,'$1 over $2').replace(/=/g,' equals ').replace(/\+/g,' plus ').replace(/\s+/g,' ').trim();
 let chunks=[],part='';
 for(let word of t.split(' ')){if(part.length>130||part.length>45&&/[.?!]$/.test(part)){chunks.push(part);part=''}part+=(part?' ':'')+word}
 if(part)chunks.push(part);
 let done=Promise.resolve();
 for(let line of chunks){
 if(!valid())return;
 let data=await run('voice',line,valid);await done;if(!valid())return;
 let buf=player.createBuffer(1,data.length,24000);buf.copyToChannel(data,0);source=player.createBufferSource();source.buffer=buf;if(!gain){gain=player.createGain();gain.connect(player.destination)}volume();source.connect(gain);
 done=new Promise(ok=>{finishSound=ok;source.onended=ok});const start=player.currentTime;source.start(start);window.teacherAudio?.(data,player,start);document.body.classList.toggle('talking',!!$('motion')?.checked);info('Ms. Claire is speaking.')
 }
 await done;if(valid()){window.teacherAudio?.(null);document.body.classList.remove('talking');source=null;$('stopVoice').hidden=true;info('Voice on. Choose Replay to listen again.')}
 }catch(e){if(valid()){console.warn('Voice',e.message);quiet();setVoice(false);info('Voice unavailable. Check your connection and try again, or keep reading.')}}
}
function cleanup(r){clearTimeout(r.timer);r.stream?.getTracks().forEach(t=>t.stop());r.node?.disconnect();r.source?.disconnect();if(r.ctx&&r.ctx.state!=='closed')r.ctx.close().catch(()=>{})}
function cancel(){if(rec){cleanup(rec);rec=null;info('Microphone off.')}for(let b of document.querySelectorAll('.dictate')){b.disabled=false;b.textContent=b.dataset.label;b.setAttribute('aria-pressed','false')}}
async function stop(r){
 if(rec!==r||!r.active)return;
 r.active=false;cleanup(r);info('Microphone off. Transcribing on this device…');r.b.textContent='Cancel';
 try{
 let input=new Float32Array(r.parts.reduce((a,b)=>a+b.length,0)),i=0,power=0;
 for(let part of r.parts){input.set(part,i);i+=part.length;for(let x of part)power+=x*x}
 r.parts=[];
 if(i<4000||power/i<0.000002)throw Error('No speech');
 let text=await run('mic',input,()=>r===rec);
 if(rec!==r)return;
 if(!text||/^[(](beep|silence|music|noise)[)]$/i.test(text)||/^\[.*\]$/.test(text))throw Error('No words');
 const field=r.field;field.value=(field.value.trim()+' '+text).trim().slice(0,field.maxLength);cancel();field.focus();info('Review your words before submitting. You can edit them.')
 }catch(e){if(rec===r){cancel();info('No clear speech detected. Try again or type.')}}}
async function listen(b){
 if(rec){if(rec.active)stop(rec);else cancel();return}
 quiet();if(b.dataset.field==='question')$('coach').open=true;
 let r=rec={b,field:$(b.dataset.field),parts:[]};
 for(let a of document.querySelectorAll('.dictate'))a.disabled=a!==b;
 b.textContent='Cancel';
 try{
 if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia||!window.AudioWorkletNode)throw Error('Needs HTTPS');
 if(!prepared){info('Setting up private dictation. The microphone is off.');await run('mic',null,()=>rec===r);prepared=true;if(rec===r){cancel();info('Dictation ready. Tap the microphone again to speak.')}return}
 r.ctx=new AudioContext({sampleRate:16000});await r.ctx.resume();if(rec!==r)return;
 let u=URL.createObjectURL(new Blob(["registerProcessor('pcm',class extends AudioWorkletProcessor{process(i){if(i[0]?.[0])this.port.postMessage(i[0][0]);return true}})"],{type:'text/javascript'}));
 try{await r.ctx.audioWorklet.addModule(u)}finally{URL.revokeObjectURL(u)}if(rec!==r)return;
 info('Allow microphone access to speak.');
 r.stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true},video:false});
 if(rec!==r){cleanup(r);return}
 r.source=r.ctx.createMediaStreamSource(r.stream);r.node=new AudioWorkletNode(r.ctx,'pcm');r.node.port.onmessage=e=>{if(rec===r&&r.active&&r.parts.length<3300)r.parts.push(e.data)};
 r.source.connect(r.node);r.node.connect(r.ctx.destination);r.active=true;b.textContent='Stop listening';b.setAttribute('aria-pressed','true');info('Listening for up to 24 seconds. Choose Stop listening when done.');r.timer=setTimeout(()=>stop(r),24000)
 }catch(e){cleanup(r);if(rec===r){cancel();console.warn('Dictation',e.message);info(e.name==='NotAllowedError'?'Microphone permission denied. You can still type.':'Dictation unavailable. Check your microphone or connection. Typing still works.')}}
}
for(let b of document.querySelectorAll('.dictate')){b.dataset.label=b.textContent;b.onclick=()=>listen(b)}
$('listen').onclick=()=>{cancel();quiet();setVoice(!enabled);if(enabled)speak('Hi, I’m Claire. Take your time. We can work through this together. '+(reply||promptText()));else info('Voice off.')};
$('replay').onclick=()=>{cancel();setVoice(true);speak(reply||promptText())};
$('readStep').onclick=()=>{cancel();setVoice(true);speak(promptText())};
$('stopVoice').onclick=()=>{quiet();info('Stopped. Voice remains on.')};
const norm=t=>t.toLowerCase().trim().replace(/[.,?!]+$/,'').replace(/\s+/g,' ');
$('dictForm').onsubmit=e=>{
 e.preventDefault();cancel();let value=norm($('answerText').value),list=state()[3];if(list.length!==2||!value)return;
 let n=list.findIndex(t=>norm(t)===value);
 const numbers='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
 if(n<0&&numbers.includes(value))n=list.indexOf(String(numbers.indexOf(value)));
 if(n<0&&/^(option |choice |answer |the )(a|first|one|1)( option| choice)?$/.test(value))n=0;
 if(n<0&&/^(option |choice |answer |the )(b|second|two|2)( option| choice)?$/.test(value))n=1;
 if(n<0){info('Please say “option one” or “option two,” or type the exact answer.');return}
 choose(n);$('title').focus()
};
function reset(){cancel();quiet();reply='';$('answerText').value='';info('')}
function change(){reset();$('voicePanel').hidden=paused;$('dictForm').hidden=paused||state()[3].length!==2;if(!paused)speak(promptText())}
window.claire={readCard(t){cancel();setVoice(true);speak(t)},volume,change,reset,respond(t){reply=t;speak(t)}};
$('chat').addEventListener('submit',cancel,true);
window.addEventListener('pagehide',reset);document.addEventListener('visibilitychange',()=>{if(document.hidden)reset()});
change()
})();

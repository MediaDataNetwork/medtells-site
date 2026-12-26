'use strict';
(()=>{
  const panel=document.createElement('details');
  panel.id='growth';
  panel.innerHTML=`<summary>Growth Studio <small>Generate with OpenAI · Nonprofit &amp; healthcare</small></summary>
  <div class="workspace">
  <p class="note">Use public information only. Keep patient, donor and contact details out. Review every claim and destination before saving. Only the caption transfers to your draft.</p>
  <fieldset><div class="grid">
  <label>Program<select id="gs-sector"><option>Autism 360 • Sponsorship</option><option>Practice360 • Clinics</option></select></label>
  <label>Channel<select id="gs-channel"><option>Facebook</option><option>Instagram</option><option>LinkedIn</option><option>YouTube</option></select></label>
  <label>Duration<select id="gs-duration"><option>15 seconds</option><option>30 seconds</option><option>60 seconds</option></select></label>
  <label>Presenter<select id="gs-avatar"><option>Animated guide</option><option>Signal rings</option></select></label></div>
  <div class="columns"><div>
  <h3>01 &nbsp; Write the message</h3>
  <button id="gs-template">Use local template</button><button disabled id="gs-ai" aria-describedby="gs-help">Generate with OpenAI</button>
  <p id="gs-help" role="status">Checking OpenAI access…</p>
  <a id="gs-owner" hidden>Continue with an approved Master Controller session →</a>
  <label>Social caption<textarea id="gs-caption" maxlength="1800"></textarea></label>
  <label>Video captions • three lines, up to 65 characters each<textarea id="gs-scenes" maxlength="220"></textarea></label>
  <button id="gs-draft">Transfer to campaign creator</button>
  <p><small>Save the draft in the existing creator. Attach the exported video separately. Changing the program or channel resets the template.</small></p>
  </div><div><h3>02 &nbsp; Preview the commercial</h3>
  <canvas width="720" height="720" aria-label="Square video preview with editable scene captions"></canvas>
  <label>Optional voiceover • stays on this device<input id="gs-audio" type="file" accept="audio/*"></label>
  <small>Choose a recording you have permission to use, up to 12 MB. The recording must fit the video. Use headphones for preview.</small>
  <button id="gs-remove" class="secondary" hidden>Remove voiceover</button>
  <button id="gs-play">Preview</button><button id="gs-video" class="secondary">Export silent WebM</button>
  </div></div>
  <div role="status" id="gs-status"></div>
  <details><summary>03 &nbsp; Market intelligence</summary>
  <p>Compare public offers by entering one line per organization. Use short feature labels separated by commas. No ad copy or personal information.</p>
  <label>Public observations<textarea id="gs-notes" maxlength="3000" placeholder="Organization A | mobile access, training&#10;Organization B | training, monthly gifts"></textarea></label>
  <button id="gs-compare">Compare offers</button><button disabled id="gs-research" aria-describedby="gs-help">Research with OpenAI</button>
  <output id="gs-analysis"></output></details>
  <details><summary>04 &nbsp; Performance optimizer</summary>
  <p id="gs-label"></p><form id="gs-results"><div class="grid"></div>
  <button>Compare A and B</button></form><output id="gs-advice"></output></details>
  <details><summary>05 &nbsp; Meta campaign setup</summary>
  <p>Facebook and Instagram only. Creates a paused traffic campaign shell in the configured account. No audience, ad set, creative or budget is submitted. Complete setup in Ads Manager. Use only for campaigns outside special ad categories.</p>
  <button hidden id="gs-meta">Create paused campaign</button>
  <output id="gs-meta-result"></output>
  <a href="https://adsmanager.facebook.com/" target="_blank" rel="noopener noreferrer">Open Meta Ads Manager ↗</a></details>
  </fieldset>
  <p id="gs-access">Local tools active. OpenAI and Meta require a configured Master owner session.</p>
  </div>`;
  $('brands').after(panel);
  const g=id=>panel.querySelector('#gs-'+id);
  const sync=()=>{
    panel.hidden=brand!==0;
    if(!panel.hidden&&location.hash==='#growth'&&!panel.open){
      panel.open=true;
      requestAnimationFrame(()=>panel.scrollIntoView({block:'start'}));
    }
  };
  new MutationObserver(sync).observe($('brandTitle'),{childList:true});
  sync();
  const canvas=panel.querySelector('canvas'),ctx=canvas.getContext('2d');
  const sector=()=>g('sector').selectedIndex;
  const channel=()=>g('channel').selectedIndex;
  const status=t=>g('status').textContent=t;
  const name=()=>sector()?'Practice360':'Autism 360';
  const lines=()=>g('scenes').value.trim().split(/\n/).map(x=>x.trim());
  function draw(t=0){
    const c=ctx, teal=sector()?'#78dded':'#83e5c3';
    const grad=c.createLinearGradient(0,0,720,720);
    grad.addColorStop(0,'#0d253d');grad.addColorStop(1,sector()?'#154776':'#105450');
    c.fillStyle=grad;c.fillRect(0,0,720,720);
    c.textAlign='left';c.fillStyle='white';c.font='bold 29px system-ui';c.fillText('MEDTells',42,64);
    c.textAlign='right';c.fillStyle=teal;c.fillText(name(),678,64);
    const dot=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()};
    const y=236+6*Math.sin(38*t);
    for(let i=3;i>0;i--)dot(360,y,74+20*i+7*Math.sin(25*t+i),teal+'24');
    if(!g('avatar').selectedIndex){
      dot(360,y,88,'#f8fffd');dot(360,y,71,'#113451');
      for(const x of [332,388])dot(x,y-10,Math.sin(54*t)>.97?2:9,teal);
      c.strokeStyle=teal;c.lineWidth=6;c.beginPath();c.arc(360,y+5,23,.18*Math.PI,.82*Math.PI);c.stroke();
    }else for(let i=0;i<5;i++)dot(360+(i-2)*29,y,9+5*Math.sin(t*45+i),teal);
    const index=Math.min(2,Math.floor(t*3));
    const message=lines()[index]||'';
    c.textAlign='center';c.font='bold 43px system-ui';c.fillStyle='white';
    let rows=[''];
    for(const word of message.split(/\s+/)){
      const row=rows.at(-1);
      if(row&&c.measureText(row+' '+word).width>610)rows.push(word);
      else rows[rows.length-1]=(row+' '+word).trim();
    }
    rows.forEach((row,i)=>c.fillText(row,360,490+52*(i-(rows.length-1)/2),620));
    c.fillStyle=teal;c.font='24px system-ui';c.fillText('medtells.com',360,635);
    for(let i=0;i<3;i++){c.fillStyle=i<=index?teal:'#ffffff33';c.fillRect(42+216*i,675,204,6)}
  }
  function reset(){
    const clinic=sector();
    const scenes=clinic?['Who follows up after a referral?','Give clinic teams a clear next step.','Explore Practice360 with MEDTells.']:
      ['Learning continues at home.','Help families access autism education.','Explore Autism 360 sponsorship.'];
    const opening=['Join the conversation.','Take a closer look.','For community partners and program leaders.','In this short video, explore the next step.'][channel()];
    g('scenes').value=scenes.join('\n');
    g('caption').value=opening+' '+scenes.join(' ')+' https://medtells.com/'+(clinic?'healthcare/':'autism-family-support/');
    status('Local template • edit before use.');draw();
  }
  function changeProgram(){
    g('audio').value='';audioState();
    g('results').reset();g('advice').textContent=g('analysis').textContent=g('notes').value='';
    g('label').textContent='Enter aggregate totals over the same time period. Count '+(sector()?'completed appointments':'new recurring donors')+' as outcomes.';
    reset();
  }
  g('sector').onchange=changeProgram;
  g('channel').onchange=g('template').onclick=reset;
  g('avatar').onchange=g('scenes').oninput=()=>draw();
  g('draft').onclick=()=>{
    if(brand!==0||!g('caption').value.trim())return status('Enter a caption in the MEDTells workspace.');
    if(($('title').value||$('content').value)&&!confirm('Replace unsaved campaign edits with this new draft?'))return;
    clearEditor();studioLanding=sector()?'clinic':'family';$('title').value=name()+' • '+g('channel').value;
    $('channel').value=g('channel').value;$('content').value=g('caption').value.trim();
    window.openMarketingSection?.('Create & Review Campaigns');$('content').focus();notify('Review and save your new draft.');
  };
  const fieldset=panel.querySelector('fieldset');
  function audioState(){
    const chosen=g('audio').files.length>0;
    g('remove').hidden=!chosen;
    g('video').textContent=chosen?'Export narrated WebM':'Export silent WebM';
  }
  g('audio').onchange=audioState;
  g('remove').onclick=()=>{g('audio').value='';audioState()};
  async function play(exporting){
    if(lines().length!==3||lines().some(x=>!x||x.length>65))return status('Enter three nonempty lines up to 65 characters each.');
    let stream,rec,frame,timeout,audio,voice,mix;
    const seconds=parseInt(g('duration').value,10);
    fieldset.disabled=true;
    try{
      const parts=[];
      const file=g('audio').files[0];
      if(file){
        if(file.size>12*1024*1024)return status('Choose a recording under 12 MB.');
        audio=new AudioContext();await audio.resume();
        voice=audio.createBufferSource();
        try{voice.buffer=await audio.decodeAudioData(await file.arrayBuffer())}
        catch{return status('Unable to decode this voiceover. Try a WAV or MP3 recording.')}
        if(voice.buffer.duration>seconds+0.02)return status('Voiceover is longer than the video. Choose a longer duration or shorter recording.');
        if(exporting){mix=audio.createMediaStreamDestination();voice.connect(mix)}
        else voice.connect(audio.destination);
      }
      if(exporting){
        if(!window.MediaRecorder?.isTypeSupported('video/webm')||!canvas.captureStream)throw Error();
        stream=canvas.captureStream(24);if(mix)stream.addTrack(mix.stream.getAudioTracks()[0]);rec=new MediaRecorder(stream,{mimeType:'video/webm'});
        rec.ondataavailable=e=>parts.push(e.data);
      }
      status('Rendering '+seconds+' seconds. Keep this tab visible.');
      await new Promise((resolve,reject)=>{
        if(rec){rec.onstop=resolve;rec.onerror=reject;rec.start()}
        voice?.start();
        const start=performance.now();
        function tick(){
          const t=Math.min(1,(performance.now()-start)/(seconds*1000));draw(t);
          if(t<1)frame=requestAnimationFrame(tick);
          else if(rec)rec.stop();else resolve();
        }
        timeout=setTimeout(reject,(seconds+8)*1000);tick();
      });
      if(rec){
        const blob=new Blob(parts,{type:'video/webm'});if(!blob.size)throw Error();
        const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name()+'-'+seconds+'s.webm';a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),60000);
      }
      status(rec?'Video exported. Review the downloaded file.':'Preview complete.');
    }catch{status('Render interrupted or unsupported. Try desktop Chrome with this tab visible.')}
    finally{if(audio)await audio.close();clearTimeout(timeout);cancelAnimationFrame(frame);stream?.getTracks().forEach(x=>x.stop());fieldset.disabled=false}
  }
  g('play').onclick=()=>play(false);g('video').onclick=()=>play(true);
  g('compare').onclick=()=>{
    const offers=g('notes').value.trim().split('\n').map(x=>x.split('|'));
    const target=g('analysis');
    if(offers.length<2||offers.some(x=>x.length!==2||!x[0].trim()||!x[1].trim())){target.textContent='Enter two or more lines as Organization | feature, feature';return}
    const counts=new Map();
    for(const [,features] of offers)for(const feature of new Set(features.toLowerCase().split(',').map(f=>f.trim()).filter(Boolean)))
      counts.set(feature,(counts.get(feature)||0)+1);
    target.textContent='Frequency across supplied offers only\n'+Array.from(counts,([k,v])=>k+' — '+v+' of '+offers.length).join('\n');
  };
  for(const group of ['A','B'])for(const metric of ['Spend ($)','Visits','Outcomes']){
    const label=document.createElement('label');label.textContent=group+' · '+metric;
    const input=document.createElement('input');input.type='number';input.min='0';input.required=true;
    input.max='1000000000';input.step=metric.startsWith('Spend')?'0.01':'1';
    label.append(input);g('results').querySelector('div').append(label);
  }
  g('results').onsubmit=e=>{
    e.preventDefault();
    const [a,v,x,b,w,y]=Array.from(g('results').querySelectorAll('input'),i=>i.valueAsNumber);
    const target=g('advice');
    if(!v||!w||x>v||y>w){target.textContent='Check visits and outcomes for each campaign.';return}
    const row=(s,n,k)=>(100*k/n).toFixed(1)+'% converted • '+(k?'$'+(s/k).toFixed(2)+' per outcome':'no outcomes');
    target.textContent='A   '+row(a,v,x)+'\nB   '+row(b,w,y)+'\n'+
      (Math.min(x,y)<10||!a||!b?'Collect more paid results before shifting budget.':a*y===b*x?'Same cost per outcome.':
      'Test the lower cost variant '+(a*y<b*x?'A':'B')+' again with equal budgets. No spending changed.');
  };
  changeProgram();
  async function request(action){
    const r=await fetch('/api/growth',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({action,channel:channel(),sector:sector(),confirm:action==='paused'?'PAUSED':action==='status'?undefined:'API_USAGE'})});
    const data=await r.json();if(!r.ok)throw Error(data.error||'Unavailable');return data;
  }
  async function run(action){
    const target=g(action==='paused'?'meta-result':action==='research'?'analysis':'status');
    if(action==='paused'&&channel()>1){target.textContent='Select Facebook or Instagram.';return}
    if(!confirm(action==='paused'?'Create a PAUSED Meta traffic campaign for '+name()+'? Confirm no special ad category applies. No ad spend.':
      'OpenAI API use can cost money. Research also uses billed web search. Send this preset public brief now? This replaces the current '+(action==='copy'?'caption and scenes.':'analysis.')))return;
    fieldset.disabled=true;target.textContent='Working…';
    try{
      const data=await request(action);
      if(action==='paused')target.textContent='Paused campaign created • '+data.id;
      else if(action==='research')target.textContent=data.text+'\n\nVerify public sources before use\n'+data.sources.join('\n');
      else{
        const rows=data.text.split('\n').map(x=>x.trim()).filter(Boolean);
        if(rows.length!==4||rows.slice(1).some(x=>x.length>65)||rows[0].length>1800)throw Error('Unexpected format. Existing copy retained.');
        g('caption').value=rows[0];g('scenes').value=rows.slice(1).join('\n');draw();status('AI draft • verify all claims and add your destination.');
      }
    }catch(err){target.textContent=action==='paused'?'Check Ads Manager before retrying.':err.message}
    finally{fieldset.disabled=false}
  }
  function showOwnerLink(){
    g('help').textContent='OpenAI requires Master Controller owner access. Save any drafts first. A separate marketing password or passkey only opens the planner.';
    g('owner').href=shared?'/sso/start':'https://medtells-marketing-protected.scoryell.workers.dev/sso/start';
    g('owner').hidden=false;
  }
  if(!shared)showOwnerLink();
  else request('status').then(({ai,meta})=>{
    g('ai').disabled=g('research').disabled=ai!==true;
    g('help').textContent=ai?'OpenAI configured. You will be asked before any paid request.':'Owner signed in. OpenAI is off for this workspace.';
    g('meta').hidden=!meta;
    g('access').textContent='Owner integrations • OpenAI '+(ai?'configured':'off')+' • Meta '+(meta?'configured, paused only':'off');
    g('ai').onclick=()=>run('copy');g('research').onclick=()=>run('research');g('meta').onclick=()=>run('paused');
  }).catch(showOwnerLink);
})();


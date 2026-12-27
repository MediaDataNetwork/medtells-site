(()=>{
  if(!shared)return;
  const main=document.querySelector('main');
  const navigation=el('nav','',main);
  navigation.setAttribute('aria-label','Marketing quick actions');
  Object.assign(navigation.style,{display:'flex',flexWrap:'wrap',gap:'10px',alignItems:'center',margin:'12px 0'});
  const styleAction=node=>Object.assign(node.style,{display:'inline-flex',alignItems:'center',justifyContent:'center',background:'#126b70',color:'#fff',padding:'12px 18px',border:'1px solid #126b70',borderRadius:'8px',fontWeight:'600',textDecoration:'none',cursor:'pointer',minHeight:'44px',boxSizing:'border-box'});
  const arrangeActions=()=>{
    const gemini=main.querySelector('a[href="#gemini-marketing"]');
    const help=main.querySelector('#how-to-operate');
    const executive=main.querySelector('a[href="/executive"]');
    const tv=main.querySelector('a[href="/tv-studio.html"]');
    if(gemini){styleAction(gemini);navigation.append(gemini);}
    if(help){
      const summary=help.querySelector('summary');
      const toggle=el('button','How To Operate',navigation);toggle.type='button';styleAction(toggle);
      toggle.setAttribute('aria-controls',help.id);toggle.setAttribute('aria-expanded',String(help.open));
      toggle.onclick=()=>{help.open=!help.open;toggle.setAttribute('aria-expanded',String(help.open));if(help.open)help.scrollIntoView({block:'nearest'});};
      help.addEventListener('toggle',()=>toggle.setAttribute('aria-expanded',String(help.open)));
      if(summary)summary.textContent='Operating instructions';
      navigation.after(help);
    }
    const studio=el('button','Studio',navigation);
    studio.type='button';styleAction(studio);studio.setAttribute('aria-controls','video-studio');
    for(const node of [executive,tv])if(node){const next=node.nextSibling;if(next?.nodeType===3&&next.textContent.trim()==='·')next.remove();styleAction(node);navigation.append(node);}
    main.prepend(navigation);
    const workspace=el('nav','',main);workspace.setAttribute('aria-label','Workspace sections');
    Object.assign(workspace.style,{display:'flex',flexWrap:'wrap',gap:'8px',margin:'12px 0'});
    document.getElementById('brands').after(workspace);
    const overview=document.getElementById('brandTitle').closest('section');
    const panes=main.querySelector('.panes');
    const catalogPanel=typeof catalog!=='undefined'?catalog:null;
    const groups=[['Overview',[overview]],['Products & Services',[catalogPanel]],['Audience Growth',[document.getElementById('audience-growth')]],['Create & Review Campaigns',[panes]],['Studio',[library]],['Schedule & Publish',[scheduler,section]],['Gemini AI',[document.getElementById('gemini-marketing')]],['Performance & Backups',[document.getElementById('performance')?.closest('section'),document.getElementById('export')?.closest('section')]]];
    const managed=groups.flatMap(g=>g[1]).filter(Boolean);
    const original=new Map(managed.map(n=>[n,n.style.display]));
    const controls=[];
    const show=(index,scroll=false)=>{
      managed.forEach(n=>{n.style.display=groups[index][1].includes(n)?original.get(n):'none';});
      controls.forEach((b,i)=>{b.setAttribute('aria-pressed',String(i===index));b.style.opacity=i===index?'1':'.78';});
      if(scroll)workspace.scrollIntoView({block:'start'});
    };
    window.openMarketingSection=label=>{
      if(label==='Media Library'){window.open(mediaDrive,'_blank','noopener,noreferrer');return;}
      const i=groups.findIndex(g=>g[0]===label);
      if(i>=0)show(i,true);
    };
    groups.forEach(([label],i)=>{
      if(label==='Studio'){
        externalLink(workspace,'Media Library',mediaDrive);
        controls.push(studio);studio.onclick=()=>show(i,true);return;
      }
      const b=el('button',label,workspace);b.type='button';styleAction(b);controls.push(b);b.onclick=()=>show(i,true);});
    const revealTarget=target=>{if(!target)return;const i=groups.findIndex(g=>g[1].some(n=>n&&(n===target||n.contains(target))));if(i>=0)show(i);};
    main.addEventListener('click',e=>{
      const a=e.target.closest('a[href^="#"]');if(a){const id=a.getAttribute('href').slice(1);revealTarget(document.getElementById(id));}
      const b=e.target.closest('button');if(b?.textContent==='Autism 360 Donations')show(1);
      if(b?.textContent==='Review Campaign Queue')show(3);
    },true);
    window.addEventListener('hashchange',()=>revealTarget(document.getElementById(location.hash.slice(1))));
    show(0);if(location.hash)revealTarget(document.getElementById(location.hash.slice(1)));

  };
  queueMicrotask(arrangeActions);
  const section=document.createElement('section');
  section.id='outbox';
  document.querySelector('.panes').after(section);

  const library=document.createElement('section');
  section.before(library);
  const mediaDrive='https://drive.google.com/drive/folders/1GIJJDjaeTqe6VSYQCh2u_EOQ_3XElfiD';
  const projectDrive='https://drive.google.com/drive/folders/1YxyRWUdD4qJssUi24wIlJJO77ljV4KMq';
  function externalLink(parent,label,href){
    const a=el('a',label,parent);
    a.href=href;a.target='_blank';a.rel='noopener noreferrer';styleAction(a);
    return a;
  }
  library.id='video-studio';
  el('h2','MEDTells Video Studio',library);
  el('p','Keep original clips, scripts, captions and finished videos in 01 - MEDTells. Drive transfers are manual. Only use material cleared for marketing.',library);
  el('h3','1. Choose your footage',library);
  externalLink(library,'Upload or download in Drive',projectDrive);
  el('p','Create a project folder in Drive. Use New → File upload for originals. Select a file and choose Download to use it in Adobe.',library);
  el('h3','2. Prepare your script',library);
  const prompt=el('label','Autism 360 • 60-second draft • MEDTells character',library);
  const script=el('textarea',[
    '00–10 • Character on camera\nWhat if eight people could help one family find support? At MEDTells, we’re inviting you to make fourteen dollars a month your giving goal.',
    '10–20 • Show family routines\nImagine a family planning a school day, looking for learning resources and keeping caregivers connected. That’s the idea behind the proposed Autism 360 membership.',
    '20–33 • Show $12.60 + $1.40\nUnder the proposed plan, twelve dollars and sixty cents of each gift would go toward family assistance. One dollar and forty cents would cover administration, including fees.',
    '33–48 • Show eight gifts and one membership\nEight gifts would provide a hundred dollars and eighty cents for assistance. With approval and available funds, Ladies Turn Global could pay MEDTells one hundred dollars for one eligible family’s monthly membership.',
    '48–60 • Character returns. Show medtells.com/autism-family-support/\nVisit MEDTells dot com and choose Autism Family Support. Review the disclosures and confirm the recipient before giving. Monthly gifts aren’t automatic. Tax deductibility is unconfirmed.'
  ].join('\n\n'),library);
  script.id='studio-script';prompt.htmlFor=script.id;script.rows=12;script.style.width='100%';
  el('p','Edits last until you reload. Save your script and upload it to the project folder.',library);
  const save=el('button','Download script',library);save.type='button';styleAction(save);
  save.onclick=()=>{
    const url=URL.createObjectURL(new Blob([script.value],{type:'text/plain;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='MEDTells-script.txt';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  };
  el('h3','3. Edit in Adobe',library);
  externalLink(library,'Open Adobe Express','https://express.adobe.com/');
  el('p','Start a video, import the clips and record the narration. Add captions and hold the final address on screen. Export MP4 at 1920 × 1080 for web or 1080 × 1920 for vertical video.',library);
  el('h3','4. Review and store the export',library);
  el('p','Check timing, sound, captions, disclosures and the destination link. Name the file MEDTells_Campaign_Format_v01.mp4. Upload it to the project folder, then reopen it in Drive to verify playback. Attach approved media separately when scheduling.',library);
  externalLink(library,'Save finished video in Drive',projectDrive);

  const instructions=[["1. Sign in","Sign in as Owner at medtells.com/master-admin/ and open Marketing Orchestrator. Return to Master Controller if authorization expires."],["2. Select a business","Choose one of the five businesses and select or create the product or service."],["3. Generate campaign copy","In MEDTells, open Growth Studio. Use a free local template or confirm a potentially billable OpenAI request. Transfer the caption to Campaign creator. Optional voiceover files stay on this device."],["4. Prepare and save","Enter title, channel, date and copy. Save the draft or use Campaign Scheduler to create scheduled campaign drafts."],["5. Select media","Open Download / Select Media in the centralized Google Drive library. Check media and rights. Media is not automatically attached."],["6. Review before approval","Find the saved campaign and open Review and approve draft. Review copy, destination and schedule. Check the confirmation and approve only when satisfied. Approval alone does not publish."],["7. Authorize delivery","Open Review delivery & manual tasks. Check the review box. Add a manual task and download its calendar reminder, or open Review delivery for connected accounts. Verify actual account, time and media. Authorize public post only when ready. Unconnected channels and TikTok require manual posting."],["8. Monitor and troubleshoot","Check Delivery queue and verify publication on the network. Cancel pending deliveries if needed. After a campaign, enter cumulative results under Record campaign results. Download the current business results from Overview. Calendar files must be updated manually if tasks change. For Gemini errors, sign in again or use Test All 9 Gemini Functions. Keep free-tier billing and do not use Vertex AI. Never submit patient or confidential information."]];
  const help=el('details','',document.querySelector('main'));
  help.id='how-to-operate';
  document.querySelector('main').prepend(help);
  const helpButton=el('summary','How To Operate',help);helpButton.className='btn primary';
  el('h2','MEDTells Marketing Orchestrator — Operating Manual',help);
  for(const [heading,body] of instructions){el('h3',heading,help);el('p',body,help);}
  const jump=el('a','Go to saved campaigns for review',help);jump.href='#queue';jump.className='btn secondary';
  const manualDownload=el('button','Download operating manual (Word-compatible)',help);manualDownload.type='button';
  manualDownload.onclick=()=>{
    const doc=['<html><head><meta charset="utf-8"></head><body><h1>MEDTells Marketing Orchestrator — How To Operate</h1>',...instructions.map(([h,p])=>'<h2>'+h+'</h2><p>'+p+'</p>'),'</body></html>'].join('');
    const url=URL.createObjectURL(new Blob([doc],{type:'application/msword'}));
    const link=document.createElement('a');link.href=url;link.download='MEDTells-How-To-Operate.doc';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };

  // Owner-only Gemini controls; the server independently enforces authorization.
  if(shared){
    const ai=document.createElement('section');ai.id='gemini-marketing';document.querySelector('.panes').before(ai);
    const shortcut=el('a','Gemini Marketing AI ↓',document.querySelector('main'));shortcut.href='#gemini-marketing';shortcut.className='btn primary';document.querySelector('main').prepend(shortcut);
    el('h2','Gemini Marketing AI',ai);
    el('p','Master Controller owner authorization is required to generate drafts. Generate public marketing drafts only. No patient records, private campaign data or media are transmitted. Clicking Generate with Gemini requests one draft and uses Gemini Developer API quota; verify free-tier eligibility in Google AI Studio. Nothing is automatically saved or published.',ai);
    const task=el('select','',el('label','AI function',ai));
    for(const [value,label] of [['campaign-medtells','MEDTells campaign'],['campaign-autism-donations','Autism 360 Donations campaign'],['campaign-giganzo','GIGANZO Senior 360 campaign'],['campaign-greenbridge','GreenBridge Mobile campaign'],['campaign-book','StevenCoryell.com campaign'],['campaign-mdn','Media Data Network campaign'],['audience','Audience targeting'],['outline','Demonstration outline'],['review','Marketing review checklist']])task.add(new Option(label,value));
    const status=el('p','Ready to request a draft. API availability is not yet verified.',ai);status.setAttribute('role','status');
    const output=el('textarea','',el('label','Generated draft for executive review',ai));output.readOnly=true;output.rows=12;
    const generate=el('button','Generate with Gemini',ai);generate.type='button';
    generate.onclick=async()=>{
      generate.disabled=true;test.disabled=true;output.value='';status.textContent='Requesting Gemini draft…';
      try{
        const response=await fetch('/api/gemini/public-task',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'topic='+task.value,cache:'no-store'});
        const result=await response.text();
        if(!response.ok){status.textContent='Gemini unavailable ('+response.status+'): '+result.slice(0,250);return;}
        output.value=result;status.textContent='Draft received. Review all claims before use.';
      }catch{status.textContent='Connection failed. No automatic retry.'}
      finally{generate.disabled=false;test.disabled=false;}
    };
    const test=el('button','Test All 9 Gemini Functions',ai);test.type='button';test.className='secondary';
    const report=el('section','',ai);report.hidden=true;
    const summary=el('p','',report);summary.setAttribute('role','status');
    const results=el('ol','',report);
    test.onclick=async()=>{
      if(generate.disabled||test.disabled)return;
      if(!window.confirm('Run nine sequential public Gemini requests? This consumes API quota. Nothing will be published.'))return;
      test.disabled=true;generate.disabled=true;task.disabled=true;report.hidden=false;results.replaceChildren();
      const entries=Array.from(task.options,o=>({value:o.value,label:o.text}));
      let passed=0,failed=0,skipped=0,stop=false;
      try{
        for(const entry of entries){
          const line=el('li',entry.label+' — Pending',results);
          if(stop){line.textContent=entry.label+' — NOT RUN';skipped++;continue;}
          summary.textContent='Testing '+entry.label+'…';
          const start=performance.now();
          try{
            const response=await fetch('/api/gemini/public-task',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'topic='+encodeURIComponent(entry.value),cache:'no-store',credentials:'same-origin'});
            const body=await response.text();
            const elapsed=((performance.now()-start)/1000).toFixed(1)+'s';
            if(response.ok&&body.trim()&&response.headers.get('Content-Type')?.includes('text/plain')){
              passed++;line.textContent=entry.label+' — PASS ('+elapsed+')';
              const detail=el('details','',line);el('summary','Review generated draft',detail);const draft=el('pre',body,detail);draft.style.whiteSpace='pre-wrap';
            }else{
              failed++;line.textContent=entry.label+' — FAIL ('+response.status+', '+elapsed+'): '+body.slice(0,300);
              if([401,403,429].includes(response.status)||/HTTP 429/.test(body))stop=true;
            }
          }catch{failed++;line.textContent=entry.label+' — FAIL: connection error';stop=true;}
        }
      }finally{
        summary.textContent=passed+' / '+entries.length+' passed; '+failed+' failed; '+skipped+' not run. PASS confirms a draft response, not content accuracy or free-tier billing.';
        test.disabled=false;generate.disabled=false;task.disabled=false;
      }
    };
    const copy=el('button','Copy generated draft',ai);copy.type='button';copy.className='secondary';
    copy.onclick=async()=>{if(!output.value)return;try{await navigator.clipboard.writeText(output.value);status.textContent='Draft copied.'}catch{output.select();status.textContent='Copy the selected text.'}};
  }
  const scheduler=document.createElement('section');
  section.before(scheduler);
  const renderScheduler=()=>{
    scheduler.replaceChildren();
    el('h2','Campaign Scheduler • '+businesses[brand][0],scheduler);
    el('p','Choose any weekdays or a single publication. Review the saved drafts before authorizing delivery. Automatic delivery requires connected accounts.',scheduler);
    const form=el('form','',scheduler);
    const product=el('select','',el('label','Product or service',form));
    product.add(new Option('Choose product',''));
    for(const p of db.products||[])if(p.brand===brand&&(p.state||'Active')==='Active')product.add(new Option(p.name,p.id));
    product.required=true;
    const start=el('input','',el('label','First publication date',form));start.type='date';start.required=true;start.min=new Date().toLocaleDateString('sv-SE',{timeZone:'America/Los_Angeles'});start.value=nextMonday();
    const dayPicks=[];
    for(const [i,name] of ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].entries()){
      const input=el('input','',el('label',name,form));input.type='checkbox';input.checked=[1,3,5].includes(i);dayPicks.push(input);
    }
    const single=el('input','',el('label','Single publication only',form));single.type='checkbox';
    const time=el('input','',el('label','Publishing time (Pacific)',form));time.type='time';time.required=true;time.step='300';time.value='08:00';
    const weeks=el('select','',el('label','Duration',form));for(const n of [1,2,3,4])weeks.add(new Option(n+' week(s)',String(n)));weeks.value='4';
    const picks=[];
    for(const ch of Array.from($('channel').options,o=>o.value)){
      const label=el('label',ch,form),input=el('input','',label);input.type='checkbox';input.checked=ch==='Facebook';picks.push([ch,input]);
    }
    const media=el('a','Open Google Drive Media Library',form);media.href=mediaDrive;media.target='_blank';media.rel='noopener noreferrer';styleAction(media);media.style.marginRight='10px';media.style.marginBottom='8px';
    el('button','Create scheduled campaign drafts',form).type='submit';
    form.onsubmit=async e=>{
      e.preventDefault();
      const p=db.products?.find(x=>x.id===product.value&&x.brand===brand&&(x.state||'Active')==='Active');
      const channels=picks.filter(([,input])=>input.checked).map(([ch])=>ch);
      if(!p||!channels.length)return notify('Select a product and at least one channel.');
      let drafts=[];
      try{
        const first=new Date(start.value+'T12:00Z');
        if(!Number.isFinite(first.getTime())||start.value<start.min)throw Error('Choose a valid future date.');
        if(!single.checked&&!dayPicks.some(x=>x.checked))throw Error('Choose at least one weekday.');
        const dates=[];
        for(let i=0;i<(single.checked?1:Number(weeks.value)*7);i++){
          const d=new Date(first.getTime()+i*86400000);
          if(single.checked||dayPicks[d.getUTCDay()].checked)dates.push(d.toISOString().slice(0,10));
        }
        for(const ch of channels){
          const template=draftSeries(p,nextMonday(),[ch,ch,ch]);
          dates.forEach((date,i)=>drafts.push({...template[i%template.length],id:crypto.randomUUID(),date,suggestedTime:time.value,status:'Draft'}));
        }
      }
      catch(err){return notify(err.message)}
      if(drafts.some(c=>db.campaigns.some(x=>x.brand===c.brand&&x.productId===c.productId&&x.channel===c.channel&&x.date===c.date)))return notify('A campaign already exists for one of these dates and channels.');
      if(!confirm('Save '+drafts.length+' campaign drafts? No posts will be sent until approved and authorized.'))return;
      queueFilters.reset();
      await save({...db,campaigns:[...db.campaigns,...drafts]},'Campaign calendar saved. Approve and review delivery.');
    };
  };
  const hint=document.querySelector('#queue').previousElementSibling;
  hint.textContent='Custom publication dates • Pacific time. Save and approve, then review delivery. Edits cancel pending automatic deliveries. Change external schedules on the network itself.';
  let data=null,requestNumber=0;
  const dateText=due=>new Date(due*1000).toLocaleString('en-US',{timeZone:'America/Los_Angeles',weekday:'short',month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'});
  const read=async (body)=>{
    const r=await fetch('/api/deliveries',{cache:'no-store',redirect:'error',...body&&{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}});
    if(!r.ok)throw Error();
    return r.json();
  };
  const update=async payload=>{
    try{await read(payload);notify('Delivery queue updated.')}
    catch{alert('Could not confirm this change. Refresh the queue before trying again. Check your sign-in, saved campaign, destination and time.')}
    await refreshDelivery();
  };
  window.refreshDelivery=async()=>{
    const n=++requestNumber;
    let value=null;
    try{value=await read()}catch{}
    if(n!==requestNumber)return;
    data=value;render();
  };
  const readiness=el('article','',$('brandTitle').closest('section'));
  function renderReadiness(){
    readiness.replaceChildren();
    el('h3','Publishing status • '+businesses[brand][0],readiness);
    if(!data){
      el('p','Schedule unavailable. Refresh or sign in again before relying on the queue.',readiness);
      button('Check connections',readiness,()=>refreshDelivery());return;
    }
    const channels=el('div','',readiness);channels.className='grid';
    for(const channel of ['Facebook','Instagram','LinkedIn','YouTube','TikTok','Email','X']){
      const card=el('div','',channels);card.className='metric';
      el('strong',channel,card);
      const automatic=!['TikTok','Email','X'].includes(channel);
      el('div',!automatic?'Manual only':!data.targets[brand][channel]?'Not connected':!data.enabled?'Configured • posting off':'Configured • verify before posting',card);
    }
    const rows=data.rows.filter(j=>j.brand===brand),now=Date.now()/1000;
    const active=rows.filter(j=>['Scheduled','Manual','Review','Sending','Accepted'].includes(j.state)).sort((a,b)=>a.due-b.due);
    const due=active.filter(j=>j.state==='Review'||j.due<=now);
    el('p',due.length+' due or needing review • '+active.length+' open. Manual reminders never send a post. Connection settings do not verify a working token.',readiness);
    for(const j of [...new Set([...due,...active])].slice(0,4))el('p',j.title+' • '+j.channel+' • '+dateText(j.due)+' • '+j.state,readiness);
    button('Create or review drafts',readiness,()=>window.openMarketingSection('Create & Review Campaigns'));
    button('Open delivery queue',readiness,()=>{window.openMarketingSection('Schedule & Publish');section.scrollIntoView()});
    button('Refresh status',readiness,()=>refreshDelivery()).className='secondary';
  }
  let releaseVideo=()=>{};
  window.showDelivery=()=>{
    releaseVideo();
    renderReadiness();
    renderScheduler();
    section.replaceChildren();
    const top=el('div','',section);top.className='bar';
    el('h2','Delivery queue • '+businesses[brand][0],top);
    button('Refresh queue',top,()=>refreshDelivery()).className='secondary';
    if(brand===0){
      const card=el('article','',section);
      el('strong','MEDTells, Inc. • Facebook',card);
      const links=el('p','',card);
      for(const [label,url] of [
        ['View Facebook Page','https://www.facebook.com/profile.php?id=61597352296810'],
        ['Open Meta Business Suite','https://business.facebook.com/latest/home?page_id=1533072333220260&asset_id=1533072333220260']
      ]){
        const link=el('a',label,links);
        link.href=url;link.target='_blank';link.rel='noopener noreferrer';
        el('span','  ',links);
      }
      el('p',!data?'Checking Facebook authorization…':data.targets[0].Facebook?
        'Page credentials configured. Review the destination before authorizing any post.':
        'Facebook setup incomplete. Save the MEDTells Page token as the encrypted SOCIAL_0_FACEBOOK secret in Cloudflare, then verify.',card);
      const check=button('Verify Facebook connection',card,async()=>{
        check.disabled=true;
        result.textContent='Checking Page identity with Meta…';
        try{
          const {facebook}=await read({action:'checkFacebook'});
          result.textContent=({
            verified:'Meta confirmed the MEDTells, Inc. Page ID. Posting permissions were not tested.',
            missing:'Facebook setup incomplete. Replace the Cloudflare secret with the MEDTells Page token and deploy.',
            mismatch:'The credential belongs to a different account. Replace it with the MEDTells Page token.',
            rejected:'Meta declined the check. Review the Page token and permissions.',
            unavailable:'Meta could not be reached. Try again later.'
          })[facebook]||'Page identity could not be confirmed.';
        }catch{result.textContent='Check your sign-in and retry in a minute.'}
        finally{check.disabled=false;}
      });
      const result=el('p','Checks the saved Page token without publishing anything.',card);
      result.setAttribute('role','status');
      const review=el('details','',card);
      el('summary','Review Autism 360 Reel • 30 seconds',review);
      const reelLink=el('a','Open Marketing Media Library to review Reel',review);
      reelLink.href=mediaDrive;reelLink.target='_blank';reelLink.rel='noopener noreferrer';
      const caption=el('textarea','',el('label','Facebook Reel caption',review));
      caption.readOnly=true;caption.rows=7;
      caption.value='A family calls about an autism referral. Who follows up, and when?\\n\\nWalk through intake, visit preparation and follow-up with MEDTells Autism 360. Request a clinic demo at https://medtells.com/ or email team@medtells.com.\\n\\nPlease keep patient details out of comments and email.\\n\\n#Autism360 #CareCoordination #MEDTells';
      button('Copy Reel caption',review,async()=>{
        try{await navigator.clipboard.writeText(caption.value);notify('Caption copied.')}
        catch{caption.select();notify('Copy the selected caption.')}
      });
      el('p','To find the existing draft in Meta Business Suite, choose Content → Drafts. Facebook delivery from this planner supports text only.',card);
      button('Draft Autism 360 Facebook post',card,()=>{
        if(brand!==0||(($('title').value||$('content').value)&&!confirm('Replace the campaign editor contents?')))return;
        clearEditor();
        $('channel').value='Facebook';
        $('title').value='Autism 360 • Clinic walkthrough';
        $('content').value='When a family calls about an autism referral, who takes the next step? Explore how MEDTells Autism 360 can help your clinic organize intake and follow-up. Request a walkthrough at https://medtells.com/ or email team@medtells.com. Please leave patient details out of comments and email.';
        $('editor').scrollIntoView();$('content').focus();
      });
    }
    if(!data){el('p','Delivery information unavailable. Refresh the queue or sign in again.',section);return}
    const targets=data.targets[brand];
    const setup=el('details','',section);
    el('summary','Connection setup and verification',setup);
    el('p','Manual tasks work with no provider connection. Set up automated publishing only with an authorized business account. Keep tokens in Worker secrets, never in a campaign or backup.',setup);
    for(const ch of ['Facebook','Instagram','LinkedIn','YouTube']){
      el('p',ch+' • SOCIAL_'+brand+'_'+ch.toUpperCase()+' • '+(targets[ch]?'Configured, verify destination and token before use.':'Missing or incomplete.')+
        ({Facebook:' Text posts only.',Instagram:' Requires an approved JPEG media host.',LinkedIn:' Requires an authorized author.',YouTube:' Requires an approved MP4 media host.'})[ch],setup);
    }
    el('p','Email, X and TikTok require manual publishing. Review each network receipt. If a delivery is marked Review, check the destination before retrying.',setup);
    el('p',data.enabled?'Only confirmed posts to configured accounts can be sent.':'Automatic delivery is off. An administrator must configure accounts and enable delivery. TikTok stays manual.',section);
    const accounts=el('div','',section);accounts.className='grid';
    for(const [name,target] of Object.entries(targets)){
      const item=el('div','',accounts);item.className='metric';
      el('strong',name,item);el('div',target?.id||'Not connected',item);
    }
    el('p','Check Review items on the network before attempting a new post. Accepted means uploaded to YouTube, with processing and visibility still to verify.',section);
    const list=data.rows.filter(j=>j.brand===brand).sort((a,b)=>{
      const rank=j=>['Manual','Review','Scheduled','Sending','Accepted'].includes(j.state)?0:1;
      return rank(a)-rank(b)||(rank(a)?b.due-a.due:a.due-b.due);
    });
    if(!list.length)el('small','No scheduled deliveries for this business.',section);
    for(const j of list){
      const row=el('article','',section);
      const outside=j.receipt==='external-schedule';
      el('strong',j.title+' • '+(outside&&j.state==='Accepted'?'Scheduled externally':j.state),row);
      if(outside&&j.state==='Accepted'){
        el('p','Recorded by an executive. Verify changes on the network. MEDTells will not send another copy.',row);
        if(j.due<=Date.now()/1000)button('Record published',row,()=>{
          if(confirm('Did you verify this post was published on '+j.target+'?'))update({id:j.id,action:'externalPublished',confirm:true});
        });
        button('Record cancellation',row,()=>{
          if(confirm('Did you cancel this post on '+j.target+'? This only updates the MEDTells record and permits scheduling again.'))update({id:j.id,action:'externalCancelled',confirm:true});
        }).className='secondary';
      }
      el('p',j.channel+' · '+j.target+' · '+dateText(j.due),row);
      if(j.receipt&&!outside)el('p','Network receipt '+j.receipt,row);
      if(j.media)el('p',j.media,row);
      if(['Scheduled','Manual'].includes(j.state))button('Cancel delivery',row,()=>{if(confirm('Cancel this queued delivery?'))update({action:'cancel',id:j.id})}).className='secondary';
      if(j.state==='Manual'){
        const c=db.campaigns.find(x=>x.id===j.campaign);
        button('Download calendar reminder',row,()=>{
          const stamp=ms=>new Date(ms).toISOString().replace(/[-:]/g,'').split('.')[0]+'Z';
          const text=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//MEDTells//Campaigns//EN','BEGIN:VEVENT',
            'UID:'+j.id+'@medtells.com','DTSTAMP:'+stamp(Date.now()),'DTSTART:'+stamp(j.due*1000),
            'DTEND:'+stamp((j.due+900)*1000),'SUMMARY:Manual '+j.channel+' task in MEDTells','CLASS:PRIVATE',
            'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Review marketing queue','TRIGGER:-PT15M','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n');
          download('marketing-task.ics',text,'text/calendar');
        });
        el('p',(j.due<=Date.now()/1000?'Due now. ':'Upcoming. ')+'Post manually on '+j.channel+' and confirm only after verifying delivery.',row);
        if(c)button('Copy caption',row,async()=>{try{await navigator.clipboard.writeText(c.content);notify('Caption copied.')}catch{alert('Copy the caption from the saved campaign.')}});
        button('Mark manually posted',row,()=>{if(confirm('Have you verified delivery on '+j.channel+'?'))update({action:'complete',id:j.id})});
      }
    }
  };
  window.offerDelivery=(n,c)=>{
    button('Copy caption',n,async()=>{
      try{await navigator.clipboard.writeText(c.content);notify('Caption copied.')}
      catch{const field=el('textarea','',n);field.value=c.content;field.readOnly=true;field.select();notify('Copy the selected caption.')}
    }).className='secondary';
    if(!data)return;
    const existing=data.rows.find(j=>j.campaign===c.id&&!['Cancelled','Expired','Blocked'].includes(j.state));
    if(existing){
      const outside=existing.receipt==='external-schedule';
      const label=outside&&existing.state==='Accepted'?'Scheduled externally':existing.state;
      el('p',label+' • '+existing.target+' • '+dateText(existing.due),n);
      if(outside)el('small','Check the network before making changes. Editing this draft does not change the external post.',n);
      return;
    }
    const reminder=el('details','',n);
    el('summary','Plan manual posting • no automatic send',reminder);
    el('p','Choose a time from one minute to 90 days ahead. This adds a manual task to the queue. Import the calendar file for a device alert. Changes here do not sync to downloaded calendars.',reminder);
    const clockInput=el('input','',el('label',c.date+' • Pacific time, 5-minute increments',reminder));
    clockInput.type='time';clockInput.step='300';clockInput.required=true;clockInput.value=c.suggestedTime||'08:00';
    button('Add manual task',reminder,async()=>{
      if(!clockInput.reportValidity())return;
      if(confirm('Add a manual '+c.channel+' task for '+c.date+' at '+clockInput.value+' Pacific? No automatic posting.'))
        await update({action:'remind',id:c.id,confirm:true,revision,time:clockInput.value});
    });
    if(Object.hasOwn(data.targets[brand],c.channel)){
      const manualPanel=el('details','',n);
      el('summary','Record an external schedule',manualPanel);
      el('p','Only use this after '+c.channel+' confirms a scheduled post. This records the destination and prevents a duplicate delivery. It does not publish.',manualPanel);
      if(c.channel==='Facebook'&&c.brand===0){
        const link=el('a','View MEDTells, Inc. Facebook schedule',manualPanel);
        link.href='https://business.facebook.com/latest/posts/scheduled_posts?asset_id=1533072333220260';
        link.target='_blank';link.rel='noopener noreferrer';
      }
      const entry=el('form','',manualPanel);
      const page=el('input','',el('label','Confirmed page or account name',entry));
      page.required=true;page.maxLength=100;page.autocomplete='off';
      const when=el('input','',el('label',c.date+' • Pacific time',entry));
      when.type='time';when.step='300';when.required=true;when.value=c.suggestedTime||'08:00';
      const submit=el('button','Record confirmed schedule',entry);submit.type='submit';
      entry.onsubmit=async e=>{
        e.preventDefault();
        if(!page.value.trim()||!confirm('Record this confirmed schedule without sending?\n\n'+[c.title,c.channel,page.value.trim(),c.date+' '+when.value+' Pacific'].join('\n')))return;
        submit.disabled=true;
        await update({action:'recordExternal',confirm:true,id:c.id,revision,time:when.value,target:page.value.trim()});
      };
    }
    const target=data.targets[brand][c.channel],manual=c.channel==='TikTok';
    if(manual)return;
    if(!target||(!manual&&!data.enabled)){
      el('p',!Object.hasOwn(data.targets[brand],c.channel)?'Manual export only.':!target?'Account not connected.':'Automatic delivery is off.',n);
      return;
    }
    const panel=el('details','',n);
    el('summary',manual?'Review manual reminder':'Review delivery',panel);
    const form=el('form','',panel);
    el('p',businesses[brand][0]+' • '+c.channel+' • '+target.id,form);
    const clock=el('input','',el('label','Pacific time • 5-minute increments',form));
    clock.type='time';clock.step='300';clock.required=true;clock.value=c.suggestedTime||'08:00';
    let media;
    if(target.mediaHost){
      el('p','Use an immutable public '+(c.channel==='YouTube'?'MP4':'JPEG')+' up to 24 MiB on '+target.mediaHost+'. The filename must end in the SHA-256 digest before the extension.',form);
      media=el('input','',el('label','Media URL',form));media.type='url';media.required=true;
    }
    el('p','Choose any date within 90 days, at least one minute ahead. The scheduler checks every five minutes.',form);
    const approve=el('button',manual?'Schedule manual reminder':'Authorize public post',form);
    form.onsubmit=async e=>{
      e.preventDefault();
      const asset=media?.value.trim()||'';
      const details=[businesses[c.brand][0],c.channel,target.id,c.date+' '+clock.value+' Pacific',c.title,c.content,asset].filter(Boolean).join('\n\n');
      if(!confirm((manual?'Add a manual reminder?':'Authorize this public post?')+'\n\n'+details))return;
      approve.disabled=true;
      await update({id:c.id,action:'authorize',confirm:true,revision,target:target.id,time:clock.value,media:asset});
    };
  };
  refreshDelivery();
})();


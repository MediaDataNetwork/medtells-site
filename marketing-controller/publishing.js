(()=>{
  if(!shared)return;
  const section=document.createElement('section');
  section.id='outbox';
  document.querySelector('.panes').after(section);

  const library=document.createElement('section');
  section.before(library);
  let libraryGeneration=0, previewUrls=[];
  const openLibrary=()=>new Promise((resolve,reject)=>{
    const req=indexedDB.open('medtells-marketing-media-v1',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('media',{keyPath:'id'});
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  });
  const mediaOperation=async(mode,operation)=>{
    const database=await openLibrary();
    try{return await new Promise((resolve,reject)=>{
      const tx=database.transaction('media',mode),req=operation(tx.objectStore('media'));
      tx.oncomplete=()=>resolve(req.result);tx.onabort=tx.onerror=()=>reject(tx.error||req.error);
    })}finally{database.close()}
  };
  const renderLibrary=async()=>{
    const generation=++libraryGeneration, selectedBrand=brand;
    previewUrls.forEach(u=>URL.revokeObjectURL(u));previewUrls=[];
    library.replaceChildren();
    el('h2','Media library • '+businesses[selectedBrand][0],library);
    const driveFolders=['1YxyRWUdD4qJssUi24wIlJJO77ljV4KMq','14QFoo4P0VTph9V2gWHAxqLXjTPFPggbq','1Dkun9OCY0Ekw6_r54D2pPSrHiRxtrV3L','1S7sVokyq86Cv34wGVEog_zqDxnMGLlEE','1xFHJvlfwKg-SV8YVFoTdvb4DolvkIhgL'];
    el('p','Google Drive is the primary media library. Open your business folder to upload, preview or download originals using your Google account. No additional MEDTells file size limit applies in Drive. Do not add patient or confidential information.',library);
    const drive=el('a','Open '+businesses[selectedBrand][0]+' Google Drive media',library);
    drive.href='https://drive.google.com/drive/folders/'+driveFolders[selectedBrand];drive.target='_blank';drive.rel='noopener noreferrer';
    const master=el('p','',library);
    const all=el('a','Open all business media folders',master);
    all.href='https://drive.google.com/drive/folders/1GIJJDjaeTqe6VSYQCh2u_EOQ_3XElfiD';all.target='_blank';all.rel='noopener noreferrer';
    el('p','Optional local copies below remain on this device only and are subject to browser storage capacity. Drive files are not automatically attached to campaigns or published.',library);
    const picker=el('input','',el('label','Add media from your device',library));
    picker.type='file';picker.accept='image/jpeg,image/png,image/webp,video/mp4';picker.multiple=true;
    const status=el('p','',library);status.setAttribute('role','status');
    const items=el('div','',library);
    picker.onchange=async()=>{
      const files=Array.from(picker.files);picker.disabled=true;
      let saved=0,failed=0;
      for(const file of files){
        if(!['image/jpeg','image/png','image/webp','video/mp4'].includes(file.type)||!file.size){failed++;continue}
        try{await mediaOperation('readwrite',store=>store.put({id:crypto.randomUUID(),brand:selectedBrand,name:file.name,type:file.type,file,created:Date.now()}));saved++}catch{failed++}
      }
      if(generation===libraryGeneration){await renderLibrary();const current=library.querySelector('[role=status]');if(current)current.textContent=saved+' saved; '+failed+' rejected or failed. Check file format and available browser storage. Use Google Drive for large originals.'}
    };
    try{
      const records=await mediaOperation('readonly',store=>store.getAll());
      if(generation!==libraryGeneration)return;
      for(const item of records.filter(x=>x.brand===selectedBrand).sort((a,b)=>b.created-a.created)){
        const row=el('article','',items);
        el('strong',item.name,row);el('p',(item.file.size/1048576).toFixed(2)+' MiB',row);
        const url=URL.createObjectURL(item.file);previewUrls.push(url);
        if(item.type==='video/mp4'){const video=el('video','',row);video.src=url;video.controls=true;video.preload='metadata';video.width=240}
        else{const img=el('img','',row);img.src=url;img.alt=item.name;img.width=160;img.loading='lazy'}
        const download=el('a','Download for manual posting',row);download.href=url;download.download=item.name;
        button('Remove from this device',row,async()=>{if(!confirm('Remove this local media file?'))return;try{await mediaOperation('readwrite',store=>store.delete(item.id));if(generation===libraryGeneration)renderLibrary()}catch{notify('Media could not be removed.')}}).className='secondary';
      }
      if(!items.children.length)el('p','No media saved for this business on this device.',items);
    }catch{if(generation===libraryGeneration)status.textContent='Local media storage unavailable in this browser.'}
  };
  const hint=document.querySelector('#queue').previousElementSibling;
  hint.textContent='Monday, Wednesday and Friday • Pacific time. Save and approve, then review delivery. Edits cancel queued posts. Sending cannot be recalled.';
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
  let releaseVideo=()=>{};
  window.showDelivery=()=>{
    releaseVideo();
    renderLibrary();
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
        'Page saved. Automatic posting requires a matching MEDTells Page authorization.',card);
      const review=el('details','',card);
      el('summary','Review Autism 360 Reel • 30 seconds',review);
      el('p','Choose MEDTells_Autism360_Test.mp4 from your device. Playback stays in this browser. No upload or Facebook login is required.',review);
      const picker=el('input','',el('label','Choose saved Reel',review));
      picker.type='file';picker.accept='video/mp4';
      const status=el('p','',review);status.setAttribute('role','status');
      const player=el('video','',review);
      player.width=260;player.controls=true;player.playsInline=true;player.hidden=true;
      let url=null;
      releaseVideo=()=>{
        if(url){
          player.pause();player.removeAttribute('src');player.load();
          URL.revokeObjectURL(url);url=null;
        }
        player.hidden=true;
      };
      player.onerror=()=>{if(url)status.textContent='This video could not play. Choose the original MP4.'};
      picker.onchange=async()=>{
        releaseVideo();
        const file=picker.files[0];status.textContent='';
        if(!file)return;
        if(file.size!==891537){status.textContent='Choose the original 30-second Autism 360 MP4.';return}
        try{
          const hash=await crypto.subtle.digest('SHA-256',await file.arrayBuffer());
          if(!review.isConnected||picker.files[0]!==file)return;
          if(Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')!=='fa3cfd6e05abbdcaa0edf8100250f1c1291d2310a9b9e4b344fa93a57df7a9a7'){
            status.textContent='File differs from the original Reel. Check the download.';return;
          }
          url=URL.createObjectURL(file);player.src=url;player.hidden=false;
          status.textContent='Original video verified. Press Play to review.';
        }catch{status.textContent='Unable to check this file. Open the downloaded MP4 directly.'}
      };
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
    el('p',data.enabled?'Only confirmed posts to configured accounts can be sent.':'Automatic delivery is off. An administrator must configure accounts and enable delivery. TikTok stays manual.',section);
    const accounts=el('div','',section);accounts.className='grid';
    for(const [name,target] of Object.entries(targets)){
      const item=el('div','',accounts);item.className='metric';
      el('strong',name,item);el('div',target?.id||'Not connected',item);
    }
    el('p','Check Review items on the network before attempting a new post. Accepted means uploaded to YouTube, with processing and visibility still to verify.',section);
    const list=data.rows.filter(j=>j.brand===brand);
    if(!list.length)el('small','No scheduled deliveries for this business.',section);
    for(const j of list){
      const row=el('article','',section);
      el('strong',j.title+' • '+j.state,row);
      el('p',j.channel+' · '+j.target+' · '+dateText(j.due),row);
      if(j.receipt)el('p','Network receipt '+j.receipt,row);
      if(j.media)el('p',j.media,row);
      if(['Scheduled','Manual'].includes(j.state))button('Cancel delivery',row,()=>{if(confirm('Cancel this queued delivery?'))update({action:'cancel',id:j.id})}).className='secondary';
      if(j.state==='Manual'){
        const c=db.campaigns.find(x=>x.id===j.campaign);
        el('p','Publish in TikTok yourself, then mark this item complete.',row);
        if(c)button('Copy caption',row,async()=>{try{await navigator.clipboard.writeText(c.content);notify('Caption copied.')}catch{alert('Copy the caption from the saved campaign.')}});
        button('Mark manually posted',row,()=>{if(confirm('Have you posted this in TikTok?'))update({action:'complete',id:j.id})});
      }
    }
  };
  window.offerDelivery=(n,c)=>{
    if(!data)return;
    const target=data.targets[brand][c.channel],manual=c.channel==='TikTok';
    if(!target||(!manual&&!data.enabled)){
      el('p',!Object.hasOwn(data.targets[brand],c.channel)?'Manual export only.':!target?'Account not connected.':'Automatic delivery is off.',n);
      return;
    }
    if(data.rows.some(j=>j.campaign===c.id&&!['Cancelled','Expired','Blocked'].includes(j.state))){
      el('p','See delivery queue below.',n);return;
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
    el('p','Choose a Monday, Wednesday or Friday within 90 days, at least one minute ahead. The scheduler checks every five minutes.',form);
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

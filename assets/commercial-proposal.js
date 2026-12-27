'use strict';
(() => {
  const choices=[...document.querySelectorAll('#combined-proposal input[data-offering]')];
  const email=document.getElementById('combined-email');
  const status=document.getElementById('proposal-selection');
  if(!email||!status||!choices.length)return;
  function update(){
    const selected=choices.filter(box=>box.checked).map(box=>box.dataset.offering);
    status.textContent=selected.length?selected.length+' service'+(selected.length===1?'':'s')+' selected: '+selected.join(', ')+'.':'No services selected. You can also request a general proposal.';
    const subject='MEDTells combined proposal';
    const body=['Hello MEDTells,','', 'I would like a proposal for the following services:',...(selected.length?selected.map(name=>'- '+name):['- Please help me choose the appropriate services.']),'','Organization:','Contact name:','Preferred contact method:','Project goals:','','Please confirm scope, pricing and implementation.'].join('\n');
    email.href='mailto:team@medtells.com?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body);
  }
  for(const choice of choices)choice.addEventListener('change',update);
  update();
})();

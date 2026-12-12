'use strict';
const $=id=>document.getElementById(id);
const money=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD'});
function gift(){
 const mode=document.querySelector('input[name="frequency"]:checked').value;
 const choice=document.querySelector('input[name="amount"]:checked').value;
 $('custom').disabled=choice!=='custom';
 if(choice!=='custom')$('custom').value=choice;
 const value=choice==='custom'?Number($('custom').value):Number(choice);
 const valid=Number.isFinite(value)&&value>=1&&value<=100000&&Math.abs(value*100-Math.round(value*100))<0.000001;

 $('donate-link').setAttribute('aria-disabled',String(!valid));
 if(valid){const params=new URLSearchParams({amount:value.toFixed(2),goal:mode});$('donate-link').href='/autism-family-support/donate/?'+params.toString();}
 if(!valid){$('gift-total').textContent='Choose a valid amount';$('gift-detail').textContent='Enter $1 to $100,000 in dollars and cents.';$('gift-split').textContent='';return;}
 $('gift-total').textContent=money(value)+(mode==='monthly'?' per month':' one time');
 $('gift-detail').textContent=mode==='monthly'?money(value*12)+' over 12 months.':'One-time contribution.';
 const cents=Math.round(value*100),family=Math.round(cents*0.9),admin=cents-family;
 $('gift-split').textContent=money(family/100)+' family assistance · '+money(admin/100)+' administration'+(mode==='monthly'?' per month.':'.');

}
function impact(){const n=Number($('donors').value);$('donor-count').textContent=n.toLocaleString('en-US');$('monthly').textContent=money(n*14);$('annual').textContent=money(n*14*12);$('family-funds').textContent=money(n*12.6);$('admin-funds').textContent=money(n*1.4);$('family-count').textContent=Math.floor(n*1260/10000).toLocaleString('en-US');}
document.querySelectorAll('input[name="frequency"],input[name="amount"]').forEach(el=>el.addEventListener('change',gift));
$('custom').addEventListener('input',gift);$('donors').addEventListener('input',impact);gift();impact();

$('donate-link').addEventListener('click',event=>{if(event.currentTarget.getAttribute('aria-disabled')==='true'){event.preventDefault();$('custom').focus();}});
$('copy-designation').addEventListener('click',async()=>{const field=$('gift-designation');try{await navigator.clipboard.writeText(field.value);$('copy-status').textContent='Designation copied. Paste it in Additional Information on the donation form.';}catch{field.focus();field.select();$('copy-status').textContent='Designation selected. Press Ctrl+C or use your device’s Copy command.';}});

/* PWAMobile accessibility preferences. No external services. */
(function(){
"use strict";
var key="medtells_mobile_apps_hub_accessibility_v1",state={large:false,contrast:false,reduce:false};
try{var saved=JSON.parse(localStorage.getItem(key)||"{}");["large","contrast","reduce"].forEach(function(k){state[k]=saved[k]===true})}catch(e){}
function apply(){var h=document.documentElement;h.classList.toggle("pwa-a11y-large",state.large);h.classList.toggle("pwa-a11y-contrast",state.contrast);h.classList.toggle("pwa-a11y-reduce",state.reduce);try{localStorage.setItem(key,JSON.stringify(state))}catch(e){}}
apply();
function init(){
if(!document.body)return;
var btn=document.createElement("button");btn.type="button";btn.className="pwa-a11y-launch";btn.textContent="Accessibility";btn.setAttribute("aria-controls","pwa-accessibility-panel");btn.setAttribute("aria-expanded","false");
var panel=document.createElement("section");panel.id="pwa-accessibility-panel";panel.className="pwa-a11y-panel";panel.hidden=true;panel.setAttribute("aria-label","Accessibility preferences");
panel.innerHTML='<h2>Accessibility settings</h2><p>Adjust your view on this device.</p><label><input type="checkbox" data-setting="large"> Larger text</label><label><input type="checkbox" data-setting="contrast"> High contrast</label><label><input type="checkbox" data-setting="reduce"> Reduce motion</label><p><a href="/mobile-apps/help/">Accessibility statement and help</a></p><button type="button" id="pwa-a11y-reset">Reset settings</button> <button type="button" id="pwa-a11y-close">Close</button>';
document.body.appendChild(btn);document.body.appendChild(panel);
function close(){panel.hidden=true;btn.setAttribute("aria-expanded","false");btn.focus()}
function sync(){panel.querySelectorAll("input[data-setting]").forEach(function(input){input.checked=state[input.dataset.setting]})}
btn.addEventListener("click",function(){panel.hidden=!panel.hidden;btn.setAttribute("aria-expanded",String(!panel.hidden));if(!panel.hidden){sync();panel.querySelector("input").focus()}});
panel.addEventListener("change",function(ev){var k=ev.target.dataset.setting;if(k&&Object.prototype.hasOwnProperty.call(state,k)){state[k]=ev.target.checked;apply()}});
panel.querySelector("#pwa-a11y-close").addEventListener("click",close);
panel.querySelector("#pwa-a11y-reset").addEventListener("click",function(){state={large:false,contrast:false,reduce:false};apply();sync()});
document.addEventListener("keydown",function(ev){if(ev.key==="Escape"&&!panel.hidden)close()});
var footer=document.querySelector(".pwa-footer-bottom, .pwa-site-footer");
if(footer&&!footer.querySelector('a[href="/mobile-apps/help/"]')){var link=document.createElement("a");link.href="/mobile-apps/help/";link.textContent="Accessibility & ADA assistance";footer.appendChild(link)}
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
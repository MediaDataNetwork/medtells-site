'use strict';
(()=>{
const $=id=>document.getElementById(id);
const scenes={
 learner:[
  ['Arrive','Where would you like to sit?','Choose a place that works for you.',['By the window','At the quiet desk']],
  ['Choose a task','How would you like to start?','The first activity is drawing. You can ask for a change.',['Try the drawing activity','Ask for a different activity']],
  ['Ask for support','What would help right now?','You can point to a card or use words. Both are welcome.',['Please show me one step','I would like quiet time']],
  ['Finish','You chose what works for you.','Practice again, or show a teacher how you prefer to ask for help.',['Start again','Try educator mode']]
 ],
 teacher:[
  ['Welcome','A learner pauses at the door.','Offer a choice without requiring an immediate answer.',['Show two seating options','Offer time to look around']],
  ['Listen','A learner points to a break card.','Acknowledge the request. No spoken explanation is needed.',['Offer a quiet space','Ask if they want company']],
  ['Return','The learner is ready to return.','Invite them back at their own pace.',['Offer one visual step','Let them choose a new task']],
  ['Reflect','What felt supportive?','Ask about preferences. The learner can change their mind.',['Start again','Try learner mode']]
 ]
};
let role='learner',step=0,paused=false,ended=false,previous='',session=null,space=null,layer=null,gl=null,draw=null;
function state(){
 if(ended)return ['Finished','Practice has ended.','Start again whenever you want.',['Start again']];
 if(paused)return ['Quiet break','Take your time.','There is nothing you need to do right now.',['Return when ready','End practice']];
 const [name,title,hint,choices]=scenes[role][step];
 return [(step+1)+' / 4   '+name,title,hint,[...choices,'Take a break']];
}
function choose(i,source){
 if(ended){reset();return}
 if(paused){if(i===1){end();return}paused=false;paint();return}
 if(i===2){paused=true;paint();return}
 if(step===3){if(i===1)role=role==='learner'?'teacher':'learner';reset();return}
 previous=state()[3][i];step++;paint();
 if($('touch').checked)pulse(source);
}
function reset(){step=0;paused=false;ended=false;previous='';$('role').value=role;paint()}
function end(){previous='';ended=true;paused=false;step=0;$('touch').checked=false;$('test').disabled=true;$('status').textContent='Practice ended. Vibration is off.';paint();session?.end().catch(()=>{})}
async function pulse(source){
 if(!$('touch').checked||paused||ended)return;
 const pad=source?.gamepad;
 try{
  const actuator=pad?.hapticActuators?.[0]||pad?.vibrationActuator;
  let ok=false;
  if(actuator?.pulse)ok=await actuator.pulse(.16,45);
  else if(actuator?.playEffect)ok=(await actuator.playEffect('dual-rumble',{duration:45,weakMagnitude:.16,strongMagnitude:0}))==='complete';
  else if(!source&&navigator.vibrate)ok=navigator.vibrate(35);
  $('status').textContent=ok?'Pulse requested. Turn vibration off at any time.':'No vibration available here. Visual choices still work.';
 }catch{$('status').textContent='Vibration unavailable. Visual choices still work.'}
}
$('role').onchange=()=>{role=$('role').value;reset()};
$('touch').onchange=()=>{$('test').disabled=!$('touch').checked||ended;$('status').textContent=$('touch').checked?'Optional brief pulse after a choice, if supported.':'Vibration is off.'};
$('test').onclick=()=>pulse();$('stop').onclick=end;
const ctx=$('room').getContext('2d');
function room(){
 const c=ctx;
 function box(x,y,w,h,color,r=0){c.fillStyle=color;c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);c.fill()}
 function circle(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
 const wood='#b57850',oak='#e7b887',ink='#173f50',green='#247b6b';
 box(0,0,1040,740,'#d9ebe5');box(0,536,1040,204,'#e5d4b9');box(0,519,1040,18,'#b6c7b8');
 box(42,70,336,330,'#fdfcf2',14);box(57,86,306,292,'#b9dfeb');circle(280,157,40,'#fff3bc');
 c.save();c.beginPath();c.rect(57,86,306,292);c.clip();circle(113,399,140,'#85baa4');circle(300,442,146,'#5b9d86');c.restore();
 box(203,80,13,312,'#fffdf5');box(50,215,315,13,'#fffdf5');box(25,384,370,21,oak,5);
 box(440,67,545,310,wood,18);box(451,78,523,288,'#164f50',12);
 c.fillStyle='#c6f3df';c.font='bold 23px system-ui';c.fillText(role==='learner'?'MY PLAN':'SUPPORT PLAN',487,130);
 scenes[role].forEach(([name],i)=>{circle(506,177+49*i,13,i===step?'#f9d68b':i<step?'#8bdebd':'#669795');c.fillStyle=i===step?'#fff1c6':'#e9f7ee';c.font=(i===step?'bold ':'')+'28px system-ui';c.fillText(name,539,186+49*i)});
 box(730,426,261,146,wood,6);box(745,444,230,103,'#876142');
 for(let i=0;i<8;i++){let h=65+(i*13)%34;box(753+27*i,547-h,22,h,['#e3b36b','#93cab9','#99bcd5','#f2dfb9'][i%4],3)}
 box(113,462,167,124,'#407985',28);box(163,575,65,104,ink,4);
 box(308,498,200,142,'#267567',30);box(330,612,23,100,ink);box(459,612,23,100,ink);
 box(192,592,690,151,'#bd8257',22);box(192,573,690,143,oak,22);
 box(353,593,280,104,'#fff9e8',8);box(490,593,4,104,'#dad5be');
 for(let j=0;j<3;j++)box(373,620+21*j,94,4,'#96b9b1',2);
 circle(558,644,28,step===2?'#e9b372':green);
 box(684,598,13,90,'#145974',6);box(709,604,13,90,'#cd764f',6);
 if(ended){box(0,0,1040,740,'#d9ebe5');c.fillStyle=ink;c.font='bold 46px system-ui';c.fillText('Practice complete',300,385)}
}
const board=document.createElement('canvas');board.width=1536;board.height=1024;
const b=board.getContext('2d');
let buttons=[];
function paint(){
 const [label,title,hint,choices]=state();
 $('panel').classList.toggle('break',paused);$('label').textContent=label;$('question').textContent=title;$('hint').textContent=hint;
 $('choices').replaceChildren();$('touch').disabled=ended||paused;$('test').disabled=ended||paused||!$('touch').checked;
 choices.forEach((name,i)=>{const el=document.createElement('button');el.textContent=name;el.onclick=()=>{choose(i);$('choices').firstChild?.focus({preventScroll:true})};$('choices').append(el)});
 if(previous&&!paused&&!ended){const item=document.createElement('small');item.textContent='You chose “'+previous+'”';$('choices').append(item)}
 room();
 b.fillStyle='#ecf6f3';b.fillRect(0,0,1536,1024);
 function text(str,x,y,size,color){b.fillStyle=color;b.font='600 '+size+'px system-ui';b.fillText(str,x,y,1390)}
 text('MEDTells    /    '+role.toUpperCase()+'     •     '+label,70,95,40,'#12655d');
 text(title,70,210,64,'#153b49');text(hint,70,293,40,'#375d67');
 buttons=[...choices,'Exit VR'].map((name,i)=>{
  const y=360+154*i;
  b.fillStyle=name==='Exit VR'?'#345362':i===0?'#146b65':'#cce8e3';b.fillRect(70,y,1396,128);
  text(name,114,y+81,49,i===0||name==='Exit VR'?'white':'#163d49');
  return {name,y};
 });
 if(draw)draw.update();
}
paint();
// All lengths in meters. The menu stays fixed in the room.
const Z=-2.2,W=2.46,H=1.64,Y=-.18;
function hit(matrix){
 const t=(matrix[14]-Z)/matrix[10];if(!(t>0&&t<10))return null;
 const x=matrix[12]-matrix[8]*t,y=matrix[13]-matrix[9]*t;
 if(Math.abs(x)>W/2||Math.abs(y-Y)>H/2)return null;
 const u=(x/W+.5)*1536,v=(.5-(y-Y)/H)*1024;
 return {x,y,i:buttons.findIndex(r=>u>=70&&u<=1466&&v>=r.y&&v<=r.y+128)};
}
function renderer(g){
 const prog=g.createProgram();
 function shader(type,src){
  const s=g.createShader(type);g.shaderSource(s,src);g.compileShader(s);
  if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error('Shader unavailable');g.attachShader(prog,s);g.deleteShader(s);
 }
 shader(g.VERTEX_SHADER,'attribute vec3 p; attribute vec3 c; attribute vec2 uv; varying vec3 color; varying vec2 tex; uniform mat4 view,projection; void main(){gl_Position=projection*view*vec4(p,1.0);color=c;tex=uv;}');
 shader(g.FRAGMENT_SHADER,'precision mediump float; varying vec3 color; varying vec2 tex; uniform sampler2D panel; void main(){gl_FragColor=tex.x<0.0?vec4(color,1.0):texture2D(panel,tex);}');
 g.linkProgram(prog);if(!g.getProgramParameter(prog,g.LINK_STATUS))throw Error('Link failed');g.useProgram(prog);
 const buffer=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,buffer);
 for(const [name,n,off] of [['p',3,0],['c',3,12],['uv',2,24]]){
  const a=g.getAttribLocation(prog,name);g.enableVertexAttribArray(a);g.vertexAttribPointer(a,n,g.FLOAT,false,32,off);
 }
 const view=g.getUniformLocation(prog,'view'),projection=g.getUniformLocation(prog,'projection');
 const texture=g.createTexture();g.bindTexture(g.TEXTURE_2D,texture);
 for(const key of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,key,g.CLAMP_TO_EDGE);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);
 function update(){g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,board)}
 update();g.enable(g.DEPTH_TEST);
 let verts=[];
 function quad(a,b,c,d,color,uv=false){
  const pts=[a,b,c,d];
  for(const i of [0,1,2,0,2,3])verts.push(...pts[i],...color,...(uv?[[0,0],[1,0],[1,1],[0,1]][i]:[-1,-1]));
 }
 function box(x,y,z,w,h,l,col){
  const P=Array.from({length:8},(_,i)=>[x+(i&1?w:-w)/2,y+(i&2?h:-h)/2,z+(i&4?l:-l)/2]);
  [[4,5,7,6],[0,1,3,2],[0,4,6,2],[1,5,7,3],[2,3,7,6],[0,1,5,4]].forEach(([a,b,c,d],i)=>quad(P[a],P[b],P[c],P[d],col.map(n=>n*[.94,.94,.82,.82,1,.72][i])));
 }
 const oak=[.87,.69,.49],wall=[.82,.91,.88],teal=[.19,.49,.48];
 box(0,-1.26,0,8,.1,9,[.88,.82,.72]);box(0,2,0,8,.1,9,[.95,.97,.97]);
 for(const n of [-1,1]){
  box(n*4,.35,0,.1,3.3,9,wall);box(0,.35,n*4.5,8,3.3,.1,wall);
  for(const z of [-2.8,-.6,1.6]){
   box(n*2.2,-.58,z,1.2,.09,.65,oak);
   for(const dx of [-.5,.5])box(n*2.2+dx,-.91,z,.07,.65,.46,teal);
   box(n*2.2,-.77,z+.6,.53,.08,.5,teal);box(n*2.2,-.63,z+.84,.53,1.15,.07,teal);
  }
  box(-3.93,.42,n*1.6,.06,1.65,2.6,[.66,.85,.96]);
  box(-3.88,.42,n*1.6,.07,1.65,.07,[1,1,1]);box(-3.88,.42,n*1.6,.07,.07,2.6,[1,1,1]);
  box(n*2.8,-.45,-4,1.45,1.5,.6,oak);
  for(let i=0;i<9;i++)box(n*2.8-.58+i*.14,.46,-4,.115,.31+i%3*.05,.28,i%2?teal:[.84,.57,.42]);
 }
 const roomMesh=verts;verts=[];
 box(0,Y,Z-.055,W+.08,H+.08,.09,teal);
 quad([-W/2,Y+H/2,Z],[W/2,Y+H/2,Z],[W/2,Y-H/2,Z],[-W/2,Y-H/2,Z],[1,1,1],true);
 const menuMesh=verts;
 return {update,frame(pose,pointers){
  verts=paused?[...menuMesh]:roomMesh.concat(menuMesh);
  for(const p of pointers)box(p.x,p.y,Z+.016,.042,.042,.012,p.i<0?teal:[1,.65,.2]);
  g.bindFramebuffer(g.FRAMEBUFFER,layer.framebuffer);g.clearColor(.68,.8,.8,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
  g.bufferData(g.ARRAY_BUFFER,new Float32Array(verts),g.DYNAMIC_DRAW);
  for(const eye of pose.views){
   const v=layer.getViewport(eye);g.viewport(v.x,v.y,v.width,v.height);
   g.uniformMatrix4fv(projection,false,eye.projectionMatrix);g.uniformMatrix4fv(view,false,eye.transform.inverse.matrix);
   g.drawArrays(g.TRIANGLES,0,verts.length/8);
  }
 },dispose(){g.deleteTexture(texture);g.deleteBuffer(buffer);g.deleteProgram(prog)}};
}
function point(frame,source){
 const pose=frame.getPose(source.targetRaySpace,space);
 return pose?hit(pose.transform.matrix):null;
}
function animate(time,frame){
 if(session!==frame.session)return;
 session.requestAnimationFrame(animate);
 const pose=frame.getViewerPose(space);
 if(pose)draw.frame(pose,Array.from(session.inputSources,s=>point(frame,s)).filter(Boolean));
}
$('vr').onclick=async()=>{
 if(session)return;
 try{
  $('vr').disabled=true;
  const xr=await navigator.xr.requestSession('immersive-vr');
  session=xr;
  xr.addEventListener('end',()=>{draw?.dispose();draw=null;session=null;space=null;gl=null;layer=null;$('vr').disabled=false;$('touch').checked=false;$('test').disabled=true;$('status').textContent='Back on screen. Vibration is off.'},{once:true});
  gl=document.createElement('canvas').getContext('webgl',{xrCompatible:true,alpha:false});
  if(!gl)throw Error('WebGL unavailable');
  await gl.makeXRCompatible();
  layer=new XRWebGLLayer(xr,gl);xr.updateRenderState({baseLayer:layer});
  space=await xr.requestReferenceSpace('local');draw=renderer(gl);
  xr.addEventListener('select',event=>{
   const p=point(event.frame,event.inputSource);if(!p||p.i<0)return;
   if(buttons[p.i].name==='Exit VR')xr.end().catch(()=>{});
   else choose(p.i,event.inputSource);
  });
  xr.requestAnimationFrame(animate);
 }catch{
  if(session)await session.end().catch(()=>{});
  $('vr').disabled=false;$('availability').textContent='VR did not start. Continue on screen or try a supported headset browser.';
 }
};
$('availability').textContent='Screen mode available. VR needs a compatible headset and secure browser.';
if(navigator.xr)navigator.xr.isSessionSupported('immersive-vr').then(ok=>{
 if(ok){$('vr').disabled=false;$('availability').textContent='VR available. Point at a choice and press the trigger. Select Exit VR to return.'}
}).catch(()=>{});
window.addEventListener('pagehide',()=>{end();role='learner';reset()});
})();

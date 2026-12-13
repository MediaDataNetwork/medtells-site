(()=>{
'use strict';
const $=id=>document.getElementById(id), root=$('day'), prefix='mtDay1.', vault=prefix+'private', routine='medtells_autism_hub_v1_visual_routine';
function get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{alert(t('Cannot save on this device.','No se puede guardar en este dispositivo.'));return false}}
const prefs={es:false,sound:false,motion:false,big:false,quiet:true,...get(prefix+'prefs',{})};
// Enable the new quiet default once, including on existing devices; respect later user choices.
if(prefs.quietDefaultV2!==true){prefs.quiet=true;prefs.quietDefaultV2=true;try{localStorage.setItem(prefix+'prefs',JSON.stringify(prefs))}catch{}}
const t=(en,es)=>prefs.es?es:en, esc=s=>String(s).replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';');
const btn=(a,label,css='')=>'<button type="button" class="'+css+'" data-do="'+a+'">'+label+'</button>';
const link=(url,label)=>'<a class="link" href="'+url+'">'+label+'</a>';
const lifeNames=()=>t(['Life Skills & Independence','I Need Help','Social Stories','First–Then Board','Transition Alerts','Sensory Profile','School Connection','Appointment Preparation','Food & Meals','Sleep Center','Daily Living Skills','Adult Independence','Caregiver Wellness'],['Habilidades para la vida y autonomía','Necesito ayuda','Historias sociales','Primero y después','Avisos de transición','Perfil sensorial','Conexión escolar','Preparar una cita','Alimentos y comidas','Centro del sueño','Habilidades diarias','Autonomía adulta','Bienestar del cuidador']);
const lifeIcons=['🌱','🆘','📖','🔄','🔔','🎧','🏫','🦷','🍎','🌙','🧼','🚌','💚'];
const L=i=>lifeNames()[i-16];
const series={
18:[
['🏫 School|Escuela','🎒 I can pack my things.|Puedo preparar mi mochila.','👋 I can greet someone with a wave.|Puedo saludar con la mano.','📅 I can ask what happens next.|Puedo preguntar qué sigue.','🎧 I can ask for a quiet break.|Puedo pedir una pausa tranquila.'],
['🛒 Shopping|Compras','📝 We make a short list.|Hacemos una lista corta.','🧺 I can look for one item.|Puedo buscar un producto.','💳 We wait and pay.|Esperamos y pagamos.','🚪 We can leave if I need a break.|Podemos salir si necesito descansar.'],
['🚆 Travel|Viajar','🗺️ We look at our route.|Miramos la ruta.','🎒 I can bring a familiar item.|Puedo llevar algo familiar.','⏳ We may need to wait.|Quizás debamos esperar.','🤝 If plans change, I can ask for help.|Si cambia el plan, puedo pedir ayuda.']],
22:[['🎒 School day|Día escolar','📚 Pack materials|Preparar materiales','📅 Check the schedule|Revisar el horario','🎯 Choose a goal to practice|Elegir una meta','💬 Check in with the teacher|Hablar con el docente']],
23:[['🩺 Doctor|Consulta médica','📝 Bring questions and a comfort item.|Lleva preguntas y un objeto familiar.','🪑 Ask where to wait.|Pregunta dónde esperar.','💬 Ask what will happen before each step.|Pregunta qué pasará antes de cada paso.','✋ Show a pause signal if needed.|Indica si necesitas una pausa.','📄 Ask for written next steps.|Pide instrucciones por escrito.'],['🦷 Dentist|Dentista','👋 Agree on a stop signal.|Acuerda una señal para parar.','🪥 Ask to see the tools first.|Pide ver los instrumentos primero.','💡 Ask about the light and sounds.|Pregunta por la luz y los sonidos.','✋ Ask for a pause anytime.|Pide una pausa cuando quieras.','📝 Review the next visit.|Repasa la próxima visita.']],
25:[['🌙 Bedtime|Hora de dormir','🧸 Choose a comfort item|Elige algo reconfortante','🪥 Brush teeth|Cepíllate los dientes','👕 Put on pajamas|Ponte el pijama','📖 Read or rest quietly|Lee o descansa en silencio','💡 Adjust the lighting|Ajusta la luz']],
26:[['🧼 Wash hands|Lavarse las manos','🚰 Wet hands|Moja las manos','🧼 Apply soap|Aplica jabón','👏 Rub palms, fingers and backs|Frota palmas, dedos y dorsos','💧 Rinse|Enjuaga','🧻 Dry hands|Seca las manos'],['👕 Get dressed|Vestirse','🌤️ Check the weather|Mira el clima','🧦 Choose comfortable clothes|Elige ropa cómoda','👖 Get dressed|Vístete','🪞 Check comfort|Comprueba cómo te sientes'],['🧹 Tidy up|Ordenar','📍 Choose a small area|Elige un espacio pequeño','🧺 Gather loose items|Recoge objetos sueltos','📦 Put items away|Guarda cada cosa','⭐ Notice your progress|Reconoce tu progreso']],
27:[['💼 Work|Trabajo','📅 Confirm shift and location|Confirma turno y lugar','🚌 Plan your journey|Planea el viaje','💬 Ask about the first task|Pregunta por la primera tarea','📝 Review what went well|Repasa tus logros'],['🚌 Transportation|Transporte','📍 Choose a destination|Elige el destino','🗺️ Check route and return trip|Revisa la ida y la vuelta','🎫 Prepare fare or pass|Prepara el pago o pase','☎️ Choose a backup contact|Elige un contacto de apoyo'],['🏘️ Community|Comunidad','📚 Choose a library or community activity|Elige una actividad comunitaria','🕒 Check hours and access|Revisa horario y acceso','🤝 Decide whom to invite|Decide a quién invitar','🌿 Plan a quiet break|Planea una pausa tranquila']],
28:[['💚 Check in|Pausa personal','💭 How am I feeling right now?|¿Cómo me siento ahora?','🌿 What would help for the next ten minutes?|¿Qué me ayudaría en los próximos diez minutos?','🤝 Who can cover one task?|¿Quién puede encargarse de una tarea?','📅 Choose time for a break|Elige cuándo descansar']]
};
const tr=v=>v.split('|')[prefs.es?1:0];
let track=0,step=1,pair=[0,4],second=false,warning=false;
function journey(n){
 const options=series[n],current=options[track]||options[0];
 return '<div class="row">'+options.map((v,i)=>btn('track'+i,tr(v[0]),i===track?'primary':'')).join('')+'</div><section><progress value="'+step+'" max="'+(current.length-1)+'"></progress><output>'+step+' / '+(current.length-1)+'<br>'+tr(current[step])+'</output><div class="row">'+btn('prev',t('Back','Atrás'))+btn('next',step===current.length-1?t('Start over','Repetir'):t('Next','Siguiente'),'primary')+'</div></section>';
}
const prompts={
21:['Sounds|Sonidos','Lighting|Iluminación','Textures|Texturas','Places and helpful adjustments|Lugares y adaptaciones útiles'],
22:['IEP goal to practice|Meta del plan educativo','Support or accommodation|Apoyo o adaptación','Question for the teacher|Pregunta para el docente'],
24:['Preferred foods|Alimentos preferidos','Comfortable textures|Texturas preferidas','Breakfast|Desayuno','Lunch|Almuerzo','Dinner|Cena'],
25:['Bedtime and waking time|Hora de dormir y despertar','Sleep observations|Observaciones del sueño'],
28:['How I feel today|Cómo me siento hoy','Support I want to request|Apoyo que quiero pedir']};
function privatePlan(n){
 if(!key)return '<p>'+prompts[n].map(tr).join(' · ')+'</p>'+btn('access',t('Unlock private planner','Abrir planificador privado'));
 const values=data.plans?.[n]||[];
 return '<form id="planner"><p>'+t('Saved on this device only. Avoid identifying or medical details. Saving replaces this plan.','Solo en este dispositivo. Evita datos médicos o personales. Guardar reemplaza el plan.')+'</p>'+prompts[n].map((v,i)=>'<label>'+tr(v)+'<textarea name="p'+i+'" maxlength="300">'+esc(values[i]||'')+'</textarea></label>').join('')+submit()+'</form>'+(n===22?btn('printSchool',t('Review & print teacher note','Revisar e imprimir nota para el docente')):'')+(n===25||n===28?btn('record',t('Add saved check-in to reports','Añadir registro guardado a informes')):'');
}
function life(n){
 let s=n===16?'':btn(16,'‹ '+L(16));
 if(n===16)return '<div class="grid">'+lifeIcons.slice(1).map((v,i)=>tile(i+17,v,L(i+17))).join('')+'</div>';
 if(n===17)s+='<output>'+t('I need help. Please stay with me and help me reach someone I trust.','Necesito ayuda. Por favor, quédate conmigo y ayúdame a contactar a alguien de confianza.')+'</output>'+btn('helpSpeech',t('Speak','Hablar'))+voiceOption()+' '+link('../link/',t('Trusted contacts','Contactos de confianza'))+' '+(key?data.contacts.map(phone).join(' ')+btn(13,names()[13]):btn('access',t('Unlock caregiver numbers','Ver números de apoyo')))+'<p>'+t('No alert has been sent. In a US emergency call 911.','No se ha enviado ninguna alerta. En una emergencia en EE. UU. llama al 911.')+'</p>';
 if(series[n])s+=journey(n);
 if(n===18)s+=btn(23,L(23));
 if(n===19){
 const list=tasks().concat(t(['Play','Quiet time','Go outside','Read'],['Jugar','Descansar','Salir','Leer']));
 s+='<section>'+pair.map((v,i)=>'<label>'+t(['First','Then'],['Primero','Después'])[i]+' <select data-pair="'+i+'">'+list.map((x,j)=>'<option value="'+j+'" '+(v===j?'selected':'')+'>'+x+'</option>').join('')+'</select></label>').join('')+'<output>'+ (second?'② ':'① ')+list[+second]+'</output>'+btn('swap',second?t('Start over','Repetir'):t('First finished','Terminé lo primero'),'primary')+'</section>'+btn(20,L(20))}
 if(n===20)s+='<p>'+t('Use one countdown at a time. A visual warning appears with 30 seconds left. Keep My Day visible.','Usa un temporizador a la vez. Verás un aviso cuando falten 30 segundos. Mantén Mi día visible.')+'</p><output id="timer"></output><progress max="1" id="bar"></progress><div class="row">'+[1,3,5,10].map(v=>btn('t'+v,v+' min')).join('')+btn('cancel',t('Stop','Parar'))+'</div>';
 if(n===27)s+='<section><h2>'+t('Practice budget','Practica un presupuesto')+'</h2><form id="budget">'+t(['Available ($)','Travel ($)','Other expenses ($)'],['Disponible ($)','Transporte ($)','Otros gastos ($)']).map((x,i)=>'<label>'+x+'<input type="number" name="b'+i+'" min="0" max="1000000" required step=".01" value="'+[30,5,10][i]+'"></label>').join('')+'<button>'+t('Calculate','Calcular')+'</button></form><output id="balance"></output></section>';
 if(n===28)s+=link('https://archrespite.org/',t('ARCH respite resources','Buscar apoyo temporal en EE. UU.'))+' '+btn(13,names()[13]);
 if(prompts[n])s+=privatePlan(n);
 return s;
}

let resume=0;
const names=()=>t(['My Day','My Voice','My Schedule','My Feelings','Calm Down','Play & Learn','My Family','Reward Center','Find My Phone','Emergency ID','Caregiver dashboard','Family assistance','Display & sound','Caregiver Circle','Medication reminders','Progress reports'],['Mi día','Mi voz','Mi horario','Mis emociones','Calma','Jugar y aprender','Mi familia','Mis estrellas','Buscar mi teléfono','Tarjeta de emergencia','Panel del cuidador','Apoyo familiar','Pantalla y sonido','Círculo de apoyo','Recordatorios de medicamentos','Informes de progreso']).concat(lifeNames());
const icons=['','💬','📅','🙂','🌿','🧩','🏠','⭐','📱','🪪','🔐','🤝','⚙️','👥','⏰','📋'];
const tile=(id,i,s)=>btn(id,'<span class="icon" aria-hidden="true">'+i+'</span>'+esc(s),'tile');
const grid=ids=>'<div class="grid">'+ids.map(i=>tile(i,icons[i],names()[i])).join('')+'</div>';
const choices=(key,emoji,words)=>'<div class="grid">'+words.map((s,i)=>tile(key+i,emoji[i],s)).join('')+'</div>';
const tasks=()=>t(['Get ready','Have breakfast','Prepare for the day','Learn or work','Take a break','Have a meal','Enjoy an activity','Get ready for bed'],['Asearme','Desayunar','Preparar el día','Aprender o trabajar','Descansar','Comer','Disfrutar una actividad','Prepararme para dormir']);
const phrases=()=>t(['Yes','No','Please help me','I need water','I am hungry','Bathroom, please','I need a break','Too loud','Please stop','I need more time','I am in pain','Thank you'],['Sí','No','Ayúdame, por favor','Necesito agua','Tengo hambre','Necesito ir al baño','Necesito descansar','Hay mucho ruido','Por favor, para','Necesito más tiempo','Me duele','Gracias']);
const feelings=()=>t(['I feel happy','I feel worried','I feel sad','I feel angry','I feel tired','I am unsure'],['Estoy feliz','Siento preocupación','Estoy triste','Siento enojo','Tengo sueño','Tengo dudas']);
let page=0,phrase='',audio=null,breath=0,end=0,total=0,key=null,data=null,salt=null,version='',idle=0,epoch=0,busy=false,alarm='',reminded='';
const done=()=>Array.from(new Set([].concat(get(routine,[])).filter(n=>Number.isInteger(n)&&n>=0&&n<8)));
const stars=()=>get(prefix+'stars',0);
function resetIdle(){if(key)idle=Date.now()+300000}
function lock(){epoch++;data=key=salt=null;version='';alarm='';$('notice').textContent='';resume=0;if(page>=13||page===10||page===9)show(0)}
function stop(){if(audio)audio.close();audio=null;breath=0;window.speechSynthesis?.cancel()}
function show(n){
 stop();phrase='';if(n!==page){track=0;step=1;if(n!==10)resume=0}page=n;
 document.documentElement.lang=t('en','es');document.documentElement.className=['quiet','big'].filter(k=>prefs[k]).join(' ');
 $('lang').textContent=t('Español','English');
 $('foot').innerHTML=btn(0,names()[0])+btn(12,names()[12])+link('../privacy/',t('Hub privacy','Privacidad'));
 let s='<div class="row"><h1 tabindex="-1">'+names()[n]+'</h1>'+(n?btn(0,'‹ '+names()[0]):'')+(key?btn('lock',t('Lock','Bloquear')):'')+'</div>';
 if(n===0)s+='<p>'+t('Choose what you need right now.','Elige lo que necesitas ahora.')+'</p><section aria-label="'+t('Quick speech','Voz rápida')+'"><h2>🔊 '+t('Quick Speech / AAC','Voz rápida / CAA')+'</h2><p>'+(prefs.quiet?t('Quiet mode is on. Tap a card to display a phrase silently. Turn quiet mode off to hear speech.','El modo tranquilo está activo. Pulsa una tarjeta para mostrar una frase sin sonido. Desactívalo para escuchar la voz.'):t('Tap a phrase to speak it using your device voice.','Pulsa una frase para decirla con la voz de tu dispositivo.'))+'</p>'+btn('toggleQuiet',prefs.quiet?t('Quiet mode: ON — Turn off','Modo tranquilo: ACTIVO — Desactivar'):t('Quiet mode: OFF — Turn on','Modo tranquilo: INACTIVO — Activar'),'primary center')+'<output id="say" aria-live="polite">'+t('Choose a phrase','Elige una frase')+'</output><div class="grid">'+[2,3,4,5,6,8].map(i=>btn('q'+i,'🔊 '+esc(phrases()[i]),'tile')).join('')+'</div><div class="row">'+btn('speak','🔊 '+t('Speak again','Repetir'))+btn('clear',t('Clear','Borrar'))+'</div>'+btn(1,'💬 '+t('My Voice — All speech cards','Mi voz — Todas las tarjetas'),'primary center')+voiceOption()+btn(12,names()[12])+'</section>'+grid([1,2,3,4,5,6])+btn(16,'🌱 '+L(16),'primary center')+'<section class="row">'+btn(7,'⭐ '+stars()+' · '+names()[7])+btn(2,done().length+'/8 '+t('complete','completadas'))+'</section>'+grid([9,8,10])+link('/autism-tv/channel-3/','Autism TV')+' '+btn(11,names()[11]);
 if(n===1||n===3)s+='<output id="say">'+t('Choose a card','Elige una tarjeta')+'</output><div class="row">'+btn('speak',t('Speak','Hablar'))+btn('clear',t('Clear','Borrar'))+btn(4,names()[4])+'</div>'+(n===1?choices('p',['✅','❌','🙋','💧','🍎','🚻','⏸️','🔊','✋','⌛','🩹','💚'],phrases()):choices('f',['😊','😟','😢','😠','🥱','🤔'],feelings()))+'<p>'+t('Show a card or tap Speak to use an installed voice. No message is sent.','Muestra la tarjeta o pulsa Hablar para usar una voz instalada. No se envía ningún mensaje.')+'</p>'+voiceOption()+btn(12,names()[12]);
 if(n===2)s+='<section><strong>'+t('Time left','Tiempo restante')+'</strong><output id="timer"></output><progress id="bar" max="1"></progress><div class="row">'+[1,3,5,10].map(v=>btn('t'+v,v+' min')).join('')+btn('cancel',t('Stop','Parar'))+'</div></section>'+tasks().map((v,i)=>'<label><input type="checkbox" data-task="'+i+'" '+(done().includes(i)?'checked':'')+'> '+['🪥','🥣','🎒','📚','🌿','🍲','🎨','🌙'][i]+' '+v+'</label>').join('')+btn('reset',t('Reset checklist','Reiniciar lista'))+' '+btn(7,names()[7]);
 if(n===4)s+='<section><p>'+t('Take a quiet break. Breathe at your own pace. Stop whenever you like.','Descansa en silencio. Respira a tu ritmo. Para cuando quieras.')+'</p><output><span id="ball">●</span><br><span id="pace"></span></output><div class="row">'+btn('breathe',t('Start guide','Iniciar guía'))+btn('tone',t('Soft tone','Tono suave'))+btn('stop',t('Stop','Parar'))+'</div></section>'+btn(12,names()[12]);
 if(n===5)s+='<div class="row">'+['child','teen-tween','senior'].map((k,i)=>link('../'+k+'/games/',t(['Children','Teens','Adults'],['Infancia','Adolescentes','Adultos'])[i])).join('')+link('/autism-tv/channel-3/','Autism TV')+'</div>';
 if(n===6)s+=grid([9,8,10,13,14,15,11])+link('../link/',t('Trusted contacts','Contactos de confianza'))+' '+link('../parents/',t('Parental controls','Control parental'));
 if(n===7)s+='<output>⭐ '+stars()+'</output><p>'+t('Earn one star for each new routine step today. Keep your stars when you take a break.','Gana una estrella por cada paso nuevo de hoy. Conservas las estrellas al descansar.')+'</p>'+btn(2,names()[2])+grid([4,5]);
 if(n===8)s+='<p>'+t('With the phone owner’s permission, set this up before a phone goes missing. MEDTells does not track locations. Internet required.','Configura esto con permiso antes de perder el teléfono. MEDTells no rastrea ubicaciones. Requiere internet.')+'</p><section><h2>iPhone</h2>'+t('Enable Find My iPhone in Apple Account settings. For a child, set up Family Sharing and agree on location sharing. Adults can share voluntarily in Find My. Use the Find My app on the authorized phone or sign in as the owner.','Activa Buscar mi iPhone en la cuenta de Apple. Para menores, configura En familia y acuerda compartir la ubicación. Los adultos pueden compartir en Buscar. Usa la app autorizada o la cuenta del titular.')+'<p>'+link('https://www.icloud.com/find','Apple · Find My')+'</p></section><section><h2>Android</h2>'+t('Enable Find Hub and location in device settings. Use Family Link for a supervised child. Adults can choose location sharing in Maps. For a lost phone, the owner can sign in below.','Activa Localizador y ubicación en ajustes. Usa Family Link para menores supervisados. Los adultos pueden compartir ubicación en Maps. El titular puede iniciar sesión abajo.')+'<p>'+link('https://www.google.com/android/find/','Google · Find Hub')+'</p></section>';
 if(n===9)s+=card();
 if(n===11)s+='<p>'+t('Family applications are not open. Proposed sponsorships depend on available funds and independent approval. Do not email medical or child information.','Las solicitudes aún no están abiertas. El patrocinio propuesto depende de los fondos y la aprobación independiente. No envíes información médica ni de menores por correo.')+'</p>'+link('/autism-family-support/',t('Program and giving FAQ','Programa y donaciones'))+' '+link('mailto:team@medtells.com','team@medtells.com');
 if(n===12)s+=voiceOption()+['quiet','big','sound','motion'].map((k,i)=>'<label><input type="checkbox" data-pref="'+k+'" '+(prefs[k]?'checked':'')+'> '+t(['Sensory-friendly mode (quiet, still)','Larger text and buttons','Optional sounds and automatic speech on tap','Breathing animation'],['Modo tranquilo sin sonido ni movimiento','Texto y botones grandes','Sonidos y voz al tocar','Animación de respiración'])[i]+'</label>').join('')+'<p>'+t('Preferences, stars and checklist are shared on this browser. The caregiver area is encrypted separately. My Day works offline after caching. Links outside the Hub need internet.','Las preferencias, estrellas y tareas se comparten en este navegador. El panel se cifra por separado. Mi día funciona sin conexión después de guardarse. Los enlaces externos requieren internet.')+'</p>';
 if(n>=16)s+=life(n);else if(n===10||n>=13)s+=dashboard(n);
 root.innerHTML=s;root.querySelector('h1').focus({preventScroll:true});window.scrollTo(0,0);tick();
}

const enc=new TextEncoder(), random=n=>crypto.getRandomValues(new Uint8Array(n));
async function unlock(password,attempt){
 const raw=localStorage.getItem(vault), box=raw&&JSON.parse(raw), s=box?new Uint8Array(box.s):random(16);
 const base=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']);
 const k=await crypto.subtle.deriveKey({name:'PBKDF2',salt:s,iterations:600000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
 const d=box?JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(box.iv)},k,new Uint8Array(box.c)))):{contacts:[],notes:[],times:[],style:0};
 if(attempt!==epoch||document.hidden||raw!==localStorage.getItem(vault))return;
 key=k;data=d;salt=s;version=raw;resetIdle();if(!box){try{await persist(d)}catch(err){lock();throw err}}if(key)show(resume||10);
}
async function persist(next){
 const iv=random(12),session=epoch;
 const c=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(next)));
 if(session!==epoch)return;
 if(localStorage.getItem(vault)!==version){lock();throw Error()}
 const raw=JSON.stringify({s:[...salt],iv:[...iv],c:[...new Uint8Array(c)]});
 localStorage.setItem(vault,raw);version=raw;data=next;
}
const styles=()=>t(['Please give me time to respond.','Please use short sentences.','I communicate by pointing to pictures.','Please help me find a quiet place.'],['Dame tiempo para responder.','Usa frases cortas, por favor.','Me comunico señalando imágenes.','Ayúdame a encontrar un lugar tranquilo.']);
const phone=c=>link('tel:'+encodeURI(c.phone.replace(/[^+0-9]/g,'')),esc(c.name)+' · '+esc(c.phone));
function card(){return '<section><h2>'+t('How to help me','Cómo ayudarme')+'</h2><p>'+styles()[data?.style||0]+'</p>'+(data?.contacts.length?phone(data.contacts[0]):t('Unlock the dashboard and add a trusted contact to display their number here.','Abre el panel y añade un contacto de confianza para mostrar su número.'))+'</section>'+btn(10,names()[10])+' '+btn(1,names()[1])+' '+btn('print',t('Print card','Imprimir tarjeta'))}
const submit=()=>'<button class="primary">'+t('Save','Guardar')+'</button>';
const del=(k,i)=>btn('del-'+k+'-'+i,t('Remove','Quitar'));
function dashboard(n){
 if(!key)return '<section><h2>'+names()[10]+'</h2><p>'+t('Encrypted on this browser only. Separate from the parental PIN. No recovery if you lose the passphrase or clear site data. Locks when hidden or idle for five minutes. Use a private device.','Cifrado solo en este navegador. Es independiente del PIN. Sin recuperación si pierdes la frase o borras los datos. Se bloquea al ocultarse o tras cinco minutos sin uso. Usa un dispositivo privado.')+'</p><form id="unlock"><label>'+(get(vault,null)?t('Unlock with passphrase','Desbloquear con frase'):t('Create a passphrase (12+ characters)','Crea una frase (12 o más caracteres)'))+'<input name="pass" type="password" required minlength="12" maxlength="200"></label>'+(get(vault,null)?'':'<label>'+t('Repeat passphrase','Repite la frase')+'<input name="confirm" type="password" required></label>')+'<button>'+t('Continue','Continuar')+'</button></form></section>';
 if(n===10)return btn(16,'🌱 '+L(16),'primary center')+grid([13,14,15])+'<form id="style"><label>'+names()[9]+'<select name="mode">'+styles().map((v,i)=>'<option value="'+i+'" '+(i===data.style?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'+submit()+' '+btn(9,names()[9])+'</form><p>'+t('Emergency ID uses the first contact while unlocked. Print it if you need a separate copy.','La tarjeta muestra el primer contacto al desbloquear. Imprímela si necesitas una copia.')+'</p>'+link('../parents/',t('Parental controls','Control parental'));
 let s=btn(10,'‹ '+names()[10]);
 if(n===13)return s+'<p>'+t('Add people who agreed to be contacted. Call or prepare a general text update for review. No automatic sharing or account access.','Añade personas que dieron permiso. Llama o prepara un mensaje para revisar. No hay sincronización ni acceso automático.')+'</p>'+data.contacts.map((c,i)=>'<section>'+phone(c)+' '+link('sms:'+c.phone.replace(/[^0-9+]/g,'')+'?body='+encodeURIComponent(t('Can we review today’s routine together?','¿Podemos revisar la rutina de hoy?')),t('Draft text','Preparar mensaje'))+' '+del('contacts',i)+'</section>').join('')+'<form id="contacts"><label>'+t('Name or role','Nombre o rol')+'<input name="who" required maxlength="50"></label><label>'+t('Phone','Teléfono')+'<input type="tel" name="phone" required maxlength="24"></label>'+submit()+'</form>';
 if(n===14)return s+'<p>'+t('Daily local time. On-screen prompts only while My Day is visible and unlocked. No background alerts. Keep your usual alarms. Do not enter medication names or doses.','Hora local diaria. Avisos solo con Mi día visible y desbloqueado. Sin alertas en segundo plano. Mantén tus alarmas. No escribas medicamentos ni dosis.')+'</p>'+data.times.map((x,i)=>'<section>'+esc(x)+' '+del('times',i)+'</section>').join('')+'<form id="times"><label>'+t('Reminder time','Hora del aviso')+'<input type="time" name="time" required></label>'+submit()+'</form>';
 return s+'<section><h2>'+t('Routine snapshot','Resumen de rutina')+'</h2>'+esc(new Date().toLocaleDateString())+' · '+done().length+'/8 · ⭐ '+stars()+'<p>'+done().map(i=>tasks()[i]).join(' · ')+'</p></section><form id="notes"><label>'+t('Observation or skill practiced. Avoid names and medical details.','Observación o habilidad practicada. Evita nombres y datos médicos.')+'<textarea required name="note" maxlength="500"></textarea></label>'+submit()+'</form>'+data.notes.map((v,i)=>'<section>'+esc(v)+' '+del('notes',i)+'</section>').join('')+btn('export',t('Download private report (.txt)','Descargar informe privado (.txt)'))+'<p>'+t('Downloaded files are unencrypted. Store them privately.','Los archivos descargados no están cifrados. Guárdalos en privado.')+'</p>';
}
root.onsubmit=async e=>{
 e.preventDefault();if(busy)return;busy=true;
 const f=e.target,d=new FormData(f),k=f.id;
 try{
 if(k==='budget'){const cents=[0,1,2].map(i=>Math.round(+d.get('b'+i)*100));$('balance').textContent=t('Remaining: ','Saldo: ')+((cents[0]-cents[1]-cents[2])/100).toLocaleString(t('en-US','es-US'),{style:'currency',currency:'USD'});return}
 if(k==='unlock'){if(d.has('confirm')&&d.get('pass')!==d.get('confirm'))return alert(t('Passphrases differ','Las frases no coinciden'));f.reset();await unlock(d.get('pass'),epoch);return}
 if(!key)return;
 const next=structuredClone(data);
 if(k==='planner'){next.plans??={};next.plans[page]=prompts[page].map((_,i)=>d.get('p'+i).trim())}
 if(k==='style')next.style=Number(d.get('mode'));
 if(k==='contacts'){const phone=d.get('phone').trim(),name=d.get('who').trim();if(!name||!/^\+?[0-9 ()-]+$/.test(phone)||phone.replace(/\D/g,'').length<7)return alert(t('Check contact details','Verifica el contacto'));next.contacts.push({name,phone})}
 if(k==='times'&&!next.times.includes(d.get('time')))next.times.push(d.get('time'));
 if(k==='notes'&&d.get('note').trim())next.notes.unshift(new Date().toLocaleString()+' — '+d.get('note').trim()+' ('+done().length+'/8)');
 await persist(next);if(key){show(k==='style'?9:page);if(k==='planner')$('notice').textContent=t('Plan saved','Plan guardado')}
 }catch{alert(t('Cannot open or save. Check your passphrase and browser storage.','No se pudo abrir o guardar. Revisa la frase y el almacenamiento.'))}finally{busy=false}
};
function voiceOption(){
 return '<label><input type="checkbox" data-pref="browserVoice" '+(prefs.browserVoice?'checked':'')+'> '+t('Allow browser voice when no local voice is available','Permitir voz del navegador si no hay voz local')+'</label><p>'+t('Optional: your browser may send the selected preset phrase to its speech provider. Local voices are preferred.','Opcional: tu navegador puede enviar la frase predefinida elegida a su proveedor de voz. Se prefieren las voces locales.')+'</p>';
}
function speak(){
 const notice=$('notice'),api=window.speechSynthesis;
 if(!phrase){notice.textContent=t('Choose a phrase first.','Elige una frase primero.');return}
 if(prefs.quiet){notice.textContent=t('Quiet mode is on. Turn it off in Display & sound to hear speech. Your card is still visible.','El modo tranquilo está activo. Desactívalo en Pantalla y sonido para escuchar la voz. La tarjeta sigue visible.');return}
 if(!api||typeof SpeechSynthesisUtterance==='undefined'){notice.textContent=t('This browser does not support speech. You can still show the card.','Este navegador no admite voz. Puedes mostrar la tarjeta.');return}
 const lang=t('en','es'),voices=api.getVoices().filter(v=>v.lang.toLowerCase().split('-')[0]===lang),voice=voices.find(v=>v.localService)||(prefs.browserVoice?voices.find(v=>v.default)||voices[0]:null);
 if(!voice&&!prefs.browserVoice){notice.textContent=t('No local voice is ready. Try again or enable Allow browser voice below the speech cards.','No hay voz local disponible. Intenta de nuevo o activa Permitir voz del navegador debajo de las tarjetas.');return}
 notice.textContent='';api.cancel();const u=new SpeechSynthesisUtterance(phrase);u.lang=voice?.lang||t('en-US','es-US');if(voice)u.voice=voice;
 u.onerror=e=>{if(e.error!=='canceled'&&e.error!=='interrupted')notice.textContent=t('Speech could not play. Check device audio and voice settings, then try again. Your card remains visible.','No se pudo reproducir la voz. Revisa el audio y las voces del dispositivo e inténtalo de nuevo. La tarjeta sigue visible.')};
 api.speak(u);
}
window.speechSynthesis?.getVoices();
function tick(){
 const now=Date.now();if(key&&now>=idle)lock();
 if(end&&!warning&&end>now&&end-now<=30000){warning=true;$('notice').textContent=t('30 seconds or less until the change','Quedan 30 segundos o menos para el cambio')}
 if(end&&now>=end){end=0;$('notice').textContent=t('Timer complete','Tiempo cumplido')}
 if($('timer')){const sec=Math.max(0,Math.ceil((end-now)/1000));$('timer').textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');$('bar').value=total?sec/total:0}
 if(breath&&$('pace'))$('pace').textContent=(now-breath)%8000<4000?t('Breathe in','Inhala'):t('Breathe out','Exhala');
 const date=new Date(),hm=date.toTimeString().slice(0,5),id=date.toDateString()+hm;
 if(key&&!document.hidden&&data.times.includes(hm)&&reminded!==id){reminded=id;$('notice').textContent=t('Medication reminder. Check your plan.','Recordatorio de medicamentos. Revisa tu plan.')}
}

document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.id==='lang'){prefs.es=!prefs.es;save(prefix+'prefs',prefs);show(page);return}
 const a=b.dataset.do;if(!a)return;
 if(a==='toggleQuiet'){prefs.quiet=!prefs.quiet;save(prefix+'prefs',prefs);$('notice').textContent='';show(page);return}
 if(/^\d+$/.test(a)){if(+a===0&&key)lock();return show(+a)}
 if(/^q\d+$/.test(a)&&page===0){phrase=phrases()[+a.slice(1)];$('say').textContent=phrase;if(!prefs.quiet)speak();return}
 if(/^[pf]\d+$/.test(a)){phrase=(a[0]==='p'?phrases():feelings())[+a.slice(1)];$('say').textContent=phrase;if(prefs.sound&&!prefs.quiet)speak();return}
 if(/^t\d+$/.test(a)){warning=false;total=+a.slice(1)*60;end=Date.now()+total*1000;$('notice').textContent='';tick()}
 if(a==='cancel'){end=0;$('notice').textContent='';tick()}
 if(a==='access'){resume=page;show(10)}
 if(a==='helpSpeech'){phrase=t('I need help. Please stay with me and help me reach someone I trust.','Necesito ayuda. Por favor, quédate conmigo y ayúdame a contactar a alguien de confianza.');speak()}
 if(a.startsWith('track')){track=+a.slice(5);step=1;show(page)}
 if(a==='next'||a==='prev'){step=a==='prev'?Math.max(1,step-1):step%(series[page][track].length-1)+1;show(page)}
 if(a==='swap'){second=!second;show(page)}
 if(a==='record'&&key&&!busy){
 const rows=data.plans?.[page];if(!rows?.some(Boolean))return alert(t('Save your check-in first','Guarda el registro primero'));
 const entry=new Date().toLocaleString()+' — '+L(page)+' — '+rows.join(' / ');
 busy=true;try{await persist({...data,notes:[entry,...data.notes]});if(key)show(15)}catch{alert(t('Unable to save','No se pudo guardar'))}finally{busy=false}}
 if(a==='printSchool'&&key){
 const values=new FormData($('planner'));
 root.innerHTML='<h1>'+L(22)+'</h1>'+prompts[22].map((v,i)=>'<section><strong>'+tr(v)+'</strong><p>'+esc(values.get('p'+i))+'</p></section>').join('')+btn('print',t('Print','Imprimir'))+' '+btn(22,t('Back to saved plan','Volver al plan guardado'))+' '+btn('lock',t('Lock','Bloquear'))}
 if(a==='speak')speak();
 if(a==='clear'||a==='stop')show(page);
 if(a==='breathe'){breath=Date.now();$('ball').className=prefs.motion&&!prefs.quiet?'pulse':'';tick()}
 if(a==='tone'){
 if(!prefs.sound||prefs.quiet||!window.AudioContext)return alert(t('Enable sound and turn off quiet mode on a supported device.','Activa el sonido y desactiva el modo tranquilo en un dispositivo compatible.'));
 if(audio)audio.close();audio=new AudioContext();const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=220;g.gain.value=0;g.gain.linearRampToValueAtTime(.035,audio.currentTime+1);g.gain.linearRampToValueAtTime(0,audio.currentTime+8);o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+8)}
 if(a==='reset'&&confirm(t('Clear completed steps?','¿Borrar pasos completados?'))){save(routine,[]);show(2)}
 if(a==='lock'){lock();show(0)}
 if(a==='print')window.print();
 if(a.startsWith('del-')&&key&&!busy&&confirm(t('Remove this entry?','¿Quitar esta entrada?'))){
 const [,k,i]=a.split('-');const next=structuredClone(data);next[k].splice(+i,1);busy=true;try{await persist(next);if(key)show(page)}catch{alert(t('Cannot save','No se puede guardar'))}finally{busy=false}}
 if(a==='export'&&key){
 const report=['MEDTells · '+new Date().toLocaleString(),done().length+'/8 · ⭐ '+stars(),...done().map(i=>tasks()[i]),...data.notes].join('\n');
 const file=document.createElement('a');file.href=URL.createObjectURL(new Blob([report],{type:'text/plain'}));file.download='My-Day.txt';file.click();setTimeout(()=>URL.revokeObjectURL(file.href),10000)}
});
root.onchange=e=>{
 const x=e.target;
 if(x.dataset.pair!==undefined){pair[+x.dataset.pair]=+x.value;second=false;show(19)}
 if(x.dataset.pref){prefs[x.dataset.pref]=x.checked;save(prefix+'prefs',prefs);if(x.dataset.pref!=='browserVoice')show(12);else $('notice').textContent='';}
 if(x.dataset.task!==undefined){
 const i=+x.dataset.task,list=new Set(done());x.checked?list.add(i):list.delete(i);
 if(!save(routine,[...list])){x.checked=!x.checked;return}
 const d=new Date().toDateString(),old=get(prefix+'earned',{}),earned=old.date===d?old.steps:[];
 if(x.checked&&!earned.includes(i)&&save(prefix+'earned',{date:d,steps:[...earned,i]})){save(prefix+'stars',stars()+1);$('notice').textContent='⭐ '+stars()}
 }
};
for(const e of ['pointerdown','keydown'])document.addEventListener(e,()=>{if(key&&Date.now()>=idle)lock();else resetIdle()},true);
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();if(key||page===10)lock();if(page===4)show(4)}});
window.addEventListener('pagehide',()=>{stop();lock()});
window.addEventListener('storage',e=>{if(e.key===vault||!e.key)lock()});
$('notice').onclick=()=>{$('notice').textContent=''};
setInterval(tick,1000);show(0);
if('serviceWorker' in navigator)navigator.serviceWorker.register('../sw.js').catch(()=>{$('notice').textContent=t('Offline setup unavailable','Sin acceso sin conexión')});
})();
export const objectives={
 awareness:{name:'Raise awareness',cta:'Learn more',metrics:['Qualified program views','Visits to the official resource page','Resource shares or downloads']},
 donations:{name:'Support a giving campaign',cta:'Visit the official giving page',metrics:['Visits to the authorized giving page','Completed donations reported by the charity','Verified aggregate funds received (reported by the charity)']},
 volunteers:{name:'Recruit volunteers',cta:'Explore volunteer opportunities',metrics:['Volunteer page visits','Qualified inquiries reported by the organization','Confirmed volunteer registrations']},
 education:{name:'Promote education and resources',cta:'Explore resources and training',metrics:['Educational program views','Resource page visits','Completed training or resource requests reported by the organization']}
};
const clean=(v,n)=>typeof v==='string'&&v.trim().length<=n?v.trim():'';
export function generate(input){
 const org=clean(input.org,100),mission=clean(input.mission,220),story=clean(input.story,900),goal=clean(input.goal,180),objective=objectives[input.objective];
 let destination;try{const u=new URL(input.destination);if(u.protocol!=='https:'||u.username||u.password||u.href.length>500)throw Error();destination=u.href}catch{throw Error('Use an authorized public HTTPS destination.')}
 if(!org||!mission||!story||!objective)throw Error('Complete the organization, mission, objective and verified message.');
 const action=objective.cta+': '+destination;
 return {org,objective:objective.name,destination,goal,spot:org+' — '+mission+'\n\n'+story+'\n\n'+objective.cta+' at '+destination+'.\n\n[Review timing, captions and disclosures before recording. Include only verified facts.]',social:org+' | '+mission+'\n\n'+story+'\n\n'+action,email:'Subject: Discover the mission of '+org+'\n\nHello,\n\n'+mission+'\n\n'+story+'\n\n'+action+'\n\nThank you for learning about '+org+'.',plan:['Week 1 · Introduce the mission: review the TV spot, publish only after approval, and share the organization introduction.','Week 2 · Educate: feature a verified story or resource and direct viewers to the authorized destination.','Week 3 · Invite action: repeat the invitation through approved social and newsletter copy.','Week 4 · Report: collect aggregate results from the organization, compare with the stated goal and revise the next campaign.'].join('\n\n'),metrics:(goal?'Stated goal: '+goal+'\n\n':'')+objective.metrics.map(x=>'• '+x).join('\n')+'\n\nRecord actuals only. No results are guaranteed.'};
}
export function exportKit(kit){return ['MEDTells Mission-to-Impact campaign kit','Organization: '+kit.org,'Objective: '+kit.objective,'Destination: '+kit.destination,'Review status: locally reviewed; separate distribution approval required','\nTV SPOT\n'+kit.spot,'\nSOCIAL\n'+kit.social,'\nEMAIL\n'+kit.email,'\nFOUR-WEEK PLAN\n'+kit.plan,'\nIMPACT MEASURES\n'+kit.metrics].join('\n')}

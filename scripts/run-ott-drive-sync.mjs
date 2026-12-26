import {buildPublication} from './ott-broadcast-import.mjs';
import {discoverMedia} from './ott-drive-inventory.mjs';
import {writeFile} from 'node:fs/promises';
import {createSign} from 'node:crypto';
const {OTT_DRIVE_SERVICE_ACCOUNT_JSON,OTT_DRIVE_FOLDER_ID,RUNNER_TEMP}=process.env;
if(!OTT_DRIVE_SERVICE_ACCOUNT_JSON||!OTT_DRIVE_FOLDER_ID||!RUNNER_TEMP)throw new Error('Required configuration: OTT_DRIVE_SERVICE_ACCOUNT_JSON and OTT_DRIVE_FOLDER_ID');
let account;try{account=JSON.parse(OTT_DRIVE_SERVICE_ACCOUNT_JSON)}catch{throw new Error('Invalid service account JSON')}
if(account.type!=='service_account'||!account.client_email||!account.private_key)throw new Error('Invalid service account credentials');
const encode=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
const now=Math.floor(Date.now()/1000);
const payload=encode({alg:'RS256',typ:'JWT'})+'.'+encode({iss:account.client_email,scope:'https://www.googleapis.com/auth/drive.readonly',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600});
const assertion=payload+'.'+createSign('RSA-SHA256').update(payload).sign(account.private_key,'base64url');
const response=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion})});
if(!response.ok)throw new Error('Service account authorization failed: '+response.status);
const {access_token}=await response.json();
if(!access_token)throw new Error('Missing access token');
const inventory=await discoverMedia({folderId:OTT_DRIVE_FOLDER_ID,accessToken:access_token});
await writeFile(RUNNER_TEMP+'/ott-private-inventory.json',JSON.stringify({scannedAt:new Date().toISOString(),inventory}),{mode:0o600});
console.log('Private scan complete; videos: '+inventory.length+'; duration available: '+inventory.filter(x=>x.durationSeconds!==null).length);

await buildPublication({rootId:OTT_DRIVE_FOLDER_ID,token:access_token,inventory}).catch(()=>{console.error('Approved broadcast publication preparation failed');process.exitCode=1;});

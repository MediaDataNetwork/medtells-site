import {join} from 'node:path';
import {applyPublication} from './ott-broadcast-import.mjs';
if(!process.env.RUNNER_TEMP)throw Error('Temporary directory required');
await applyPublication({bundle:join(process.env.RUNNER_TEMP,'ott-public-broadcast')});

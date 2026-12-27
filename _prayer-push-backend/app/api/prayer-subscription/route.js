import {start} from 'workflow/api';
import {handler} from '../../../lib/api.mjs';
import {personalPrayerReminders} from '../../../lib/reminder-workflow.mjs';
import {fetchOfficialEvents} from '../../../lib/calendar.mjs';
import {owner} from '../../../lib/firebase-owner.mjs';
import {privateStore} from '../../../lib/blob-store.mjs';
import {seal} from '../../../lib/envelope.mjs';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const store={read:()=>privateStore().read(),update:f=>privateStore().update(f)};
function handle(req){
 const env=process.env;
 return handler({
  origin:env.PRAYER_PUSH_ORIGIN||'https://mgmdov.github.io',
  enabled:env.PRAYER_PUSH_ENABLED==='1'&&Date.now()<Number(process.env.PRAYER_PUSH_PILOT_UNTIL)&&!!(env.PRAYER_PUSH_WRAP&&env.PRAYER_PUSH_BLOB_TOKEN&&env.PRAYER_PUSH_SUBJECT&&env.PRAYER_PUSH_PRIVATE),
  key:env.PRAYER_PUSH_PUBLIC,clock:Date.now,authenticate:owner,store,
  events:fetchOfficialEvents,
  seal:(sub,installation)=>seal(sub,env.PRAYER_PUSH_WRAP,installation),
  begin:revision=>start(personalPrayerReminders,[revision])
 })(req);
}
export {handle as GET,handle as PUT,handle as DELETE,handle as OPTIONS};

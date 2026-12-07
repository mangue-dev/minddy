/** Source-backed controls with localized, exact-match demonstration prose in GET responses. */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { openPage, shoot, CAPTURE, CAPTURE_LOCALES } from '../../lib/browser.mjs';
import { PREVIEW_AURORA_PROJECT_ID } from '../../lib/config.mjs';
import { captureDocumentationControl, settleDocumentationPage } from '../../lib/documentation-frame.mjs';
import { catalog } from '../../lib/messages.mjs';
import { demoProse, translateDemo } from '../../lib/demo-prose.mjs';
// The preview and production demo worlds give Aurora different ids. A local
// candidate reads the preview database: its Aurora is the default.
const project=process.env.DOC_CAPTURE_PROJECT??PREVIEW_AURORA_PROJECT_ID;
if(!['localhost','127.0.0.1'].includes(new URL(CAPTURE.baseUrl).hostname))throw new Error('Use a local candidate for documentation captures.');
const sourceCommit=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const captureDate=new Date().toISOString().slice(0,10);
const path=`output/documentation-captures/work-control-captures-${captureDate}.json`;let records=[];try{records=JSON.parse(await readFile(path,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
const requested=process.env.DOC_CAPTURE_SCREENS?.split(',');
/** Notification examples are rendered by the real Inbox using response-only demo data. */
function inboxDemoNotifications(fixture) {
 const titles=['Add keyboard shortcuts to the command palette','Rework the onboarding checklist','Dark mode flickers on first paint','Cache avatar lookups on the members endpoint','Public roadmap page','Slack notifications for mentions'];
 // Every row reads actor, sentence with the issue pill, then the issue title as context (MIN-975).
 return titles.map((title,index)=>({
  id:`documentation-notification-${index}`,type:['mention','assigned','comment'][index%3],
  created_at:`${captureDate}T${['10:15','09:45','08:30','08:15','08:00','07:45'][index]}:00.000Z`,
  read_at:index%3===2?`${captureDate}T09:00:00.000Z`:null,
  issue_id:fixture.issueId,issue_number:[2,3,1,4,11,10][index],issue_title:fixture.mapping[title],
  issue_status:['in_progress','todo','in_review','backlog','todo','in_progress'][index],
  objective_id:null,objective_name:null,feedback_post_id:null,feedback_title:null,routine_id:null,routine_title:null,
  pull_request_id:null,pull_request_number:null,pull_request_title:null,pull_request_provider:null,
  page_id:null,page_title:null,block_id:null,comment_excerpt:null,numo_note_title:null,numo_note_body:null,
  issue_count:null,project_name:null,via_automation:false,api_key_agent:null,api_key_name:null,
  project_id:project,project_key:'AUR',actor_name:['Alice','Tom','Camille'][index%3],
  actor_avatar_seed:['alice','tom','camille-aurora'][index%3],from_numo:false,via_mcp:false,via_smart_assign:index===1,
 }));
}
const base=`/projects/${project}`;
async function issue(p){await p.getByText('AUR-2',{exact:true}).first().click();await p.getByRole('dialog').first().waitFor();}
const screens=[
 ['navigation',base,null,p=>p.locator('body')],
 ['bulk-actions',base,async(p,m)=>{for(const key of ['AUR-2','AUR-3'])await p.getByText(key,{exact:true}).first().click({modifiers:['Shift']});await p.getByRole('button',{name:m.BulkActions.actions,exact:true}).click();},p=>p.getByRole('dialog')],
 // The relation type is a dropdown; its targets open in the command palette
 // (MIN-844), with the relation's question as placeholder, left visible on purpose.
 ['dependencies',base,async(p,m)=>{await issue(p);await p.getByRole('button',{name:m.Relations.addRelationAria,exact:true}).click();await p.locator('[data-radix-popper-content-wrapper]').last().getByText(m.Relations.blocked_by,{exact:true}).click();await p.getByPlaceholder(m.Relations.pick_blocked_by,{exact:true}).waitFor();await p.getByText('AUR-3',{exact:true}).last().waitFor();},(p,m)=>p.getByRole('dialog').filter({has:p.getByPlaceholder(m.Relations.pick_blocked_by,{exact:true})})],
 // Sub-issues are created from the section's split button (no inline field any more).
 ['sub-issues',base,async(p,m)=>{await issue(p);await p.getByRole('dialog').first().getByRole('button',{name:m.IssueUI.createSubIssue,exact:true}).scrollIntoViewIfNeeded();},p=>p.getByRole('dialog').first()],
 ['implementation-plan',base,async p=>{await issue(p);await p.getByRole('dialog').first().getByRole('tab').nth(1).click();await p.getByRole('dialog').first().getByRole('tabpanel').getByText('2/6',{exact:true}).first().waitFor();},p=>p.getByRole('dialog').first()],
 ['resources',base,async(p,m)=>{await issue(p);await p.getByRole('button',{name:m.Resources.add,exact:true}).click();await p.getByText(m.Resources.addLink,{exact:true}).last().click();await p.getByPlaceholder(m.Resources.linkPlaceholder,{exact:true}).fill('https://example.org/contact');},p=>p.getByRole('dialog').last()],
 ['view-filters',base,async(p,m)=>{await p.getByRole('button',{name:m.Common.filters,exact:true}).click();},p=>p.locator('[data-radix-popper-content-wrapper]').last()],
 ['share-view',base,async(p,m)=>{await p.getByRole('button',{name:m.Board.viewOptions.replace('{name}',m.Board.defaultViewName),exact:true}).click();await p.getByText(m.Board.shareView,{exact:true}).last().click();},p=>p.getByRole('dialog').last()],
 ['search',base,async p=>{await p.keyboard.press('ControlOrMeta+k');await p.getByRole('dialog').waitFor();await p.getByRole('dialog').locator('input').fill('AUR-2');},p=>p.getByRole('dialog')],
 ['inbox','/home',async(p,m)=>{await p.getByRole('button',{name:m.Nav.inbox,exact:true}).click();await p.locator('#inbox-popover').waitFor();await p.locator('#inbox-popover [data-inbox-sheet-bar]').getByRole('tab',{name:new RegExp('^'+m.Inbox.filterAll)}).click();await p.locator('#inbox-popover').getByText('AUR-2',{exact:false}).first().waitFor();},p=>p.locator('#inbox-popover')],
 ['task-notebook',base,async(p,m)=>{await p.getByRole('button',{name:new RegExp('^'+m.Scratchpad.openAria.split('(')[0].trim())}).first().click();await p.getByRole('dialog',{name:m.Scratchpad.title,exact:true}).waitFor();// The editor's block gutter stays on the first block after opening; it is a hover affordance.
await p.addStyleTag({content:`[role=dialog] div:has(> button[aria-label="${m.Pages.insertBlock}"]){visibility:hidden!important}[role=dialog] div:has(> button[aria-label="${m.Pages.insertBlock}"]) *{visibility:hidden!important}`});},p=>p.getByRole('dialog')],
 ['statistics','/settings',async(p,m)=>{await p.getByRole('region',{name:m.Stats.yearStory,exact:true}).first().waitFor();},p=>p.locator('main')],
 ['trash','/trash',null,p=>p.locator('main')],
];
for(const locale of(process.env.CAPTURE_LOCALES?.split(',')??CAPTURE_LOCALES)){
 const m=await catalog(locale);const fixture=JSON.parse(await readFile(new URL(`./${locale}/fixture.json`,import.meta.url),'utf8'));for(const name of ['Toutes','All','Alle','Todos','Tutti'])fixture.mapping[name]=m.Board.defaultViewName;const prose=demoProse(fixture.mapping);
 for(const [screen,routePath,action,target]of screens){if(requested&&!requested.includes(screen))continue;if(process.env.DOC_CAPTURE_RESUME==='1'&&records.some(record=>record.locale===locale&&record.screen===screen&&record.padding===24&&record.src))continue;
 const {browser,context,page}=await openPage({locale,theme:'light',frozenNow:`${captureDate}T10:30:00.000Z`,viewport:{width:1440,height:screen==='implementation-plan'?1400:1080}});page.setDefaultTimeout(60000);const displayAdaptation=[],blockedWrites=[];
 try{
 await context.route('**/api/**',async route=>{const r=route.request(),url=new URL(r.url());if(r.method()!=='GET'){if(url.pathname.startsWith('/api/me/app-tabs'))return route.fallback();blockedWrites.push(url.pathname);return route.abort('blockedbyclient');}
 // The demo account's tab strip drifts with every capture session: the navigation figure shows the board's own tab only.
 if(screen==='navigation'&&url.pathname==='/api/me/app-tabs'){const response=await route.fetch();const tabs=await response.json();displayAdaptation.push('Tab strip limited to the project board tab; no tab was closed.');return route.fulfill({response,json:tabs.filter(tab=>tab.href.split('?')[0]===`/projects/${project.slice(0,8)}`)});}
 if(screen==='inbox'&&url.pathname==='/api/notifications'){displayAdaptation.push('Local demonstration notifications; no events or notifications were written.');return route.fulfill({json:inboxDemoNotifications(fixture)});}if(!url.pathname.startsWith(`/api/projects/${project}/`)&&!url.pathname.startsWith('/api/documents/')&&url.pathname!=='/api/me/scratchpad'&&!/^\/api\/me\/(search-index|issues|board|cycle)(\/|$)/.test(url.pathname))return route.fallback();const response=await route.fetch().catch(()=>null);if(!response)return;if(!response.ok())return route.fulfill({response});let body;try{body=await response.json();}catch{return route.fulfill({response});}const localized=translateDemo(body,prose);if(JSON.stringify(body)!==JSON.stringify(localized))displayAdaptation.push(url.pathname);return route.fulfill({response,json:localized});});
 await page.goto(CAPTURE.baseUrl+routePath,{waitUntil:'load'});if(routePath===base)await page.getByText('AUR-2',{exact:true}).first().waitFor();else await page.locator('main').waitFor();await settleDocumentationPage(page,locale);await page.waitForTimeout(600);if(action)await action(page,m);await page.mouse.move(8,8);await page.waitForTimeout(600);await settleDocumentationPage(page,locale);
 const control=target(page,m).first();await control.waitFor();
 // Dialogs and pickers can grow while their data loads: wait for a stable size.
 for(let last=null,i=0;i<20;i+=1){const box=await control.boundingBox();const size=box&&`${Math.round(box.width)}x${Math.round(box.height)}`;if(size&&size===last)break;last=size;await page.waitForTimeout(400);}
const bounds=await control.boundingBox();if(!bounds||bounds.width<100||bounds.height<40)throw new Error('Capture control is not visible.');const out=`public/documentation/${locale}/work-${screen}.png`;await mkdir(`public/documentation/${locale}`,{recursive:true});const framed=screen==='navigation'?null:await captureDocumentationControl(page,control,out);if(screen==='navigation')await shoot(page,out);
 const record={locale,screen,src:out.slice('public'.length),sourceCommit,candidateVersion:'0.11.1',date:captureDate,route:routePath,theme:'light',initialBrowserViewport:[1440,screen==='implementation-plan'?1400:1080],viewport:framed?.viewport??[Math.round(bounds.width),Math.round(bounds.height)],padding:framed?.padding??0,displayAdaptation,blockedWrites,submitted:false,reviewed:false,limitation:'Actual controls only, without a saved action outcome. Exact demo prose translations preserve identifiers and state.'};records=records.filter(r=>r.locale!==locale||r.screen!==screen);records.push(record);console.log(`${locale}/${screen}: captured`);
 }catch(e){console.error(`${locale}/${screen}: ${e.message}`);records=records.filter(r=>r.locale!==locale||r.screen!==screen);records.push({locale,screen,error:e.message,reviewed:false});}finally{await browser.close();const latest=JSON.parse(await readFile(path,'utf8').catch(e=>{if(e.code==='ENOENT')return '[]';throw e;}));const current=records.filter(r=>r.locale===locale&&r.screen===screen);await mkdir('output/documentation-captures',{recursive:true});await writeFile(path,JSON.stringify([...latest.filter(r=>r.locale!==locale||r.screen!==screen),...current],null,2)+'\n');}
 }
}

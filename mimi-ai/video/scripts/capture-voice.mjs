/** Prerecorded Gia Huy -> virtual microphone -> real STT/LLM/TTS/UI.
 * Only the microphone device is supplied by the harness. No mock backend,
 * no injected transcript, AI response, tool action or application state.
 */
import {chromium} from '../../node_modules/playwright/index.mjs';
import {readFile,mkdir,writeFile,copyFile} from 'node:fs/promises';
import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const fixture=JSON.parse(await readFile(path.join(root,'../fixtures/production-demo.json'),'utf8'));
const mode=process.env.MIMI_VOICE_CASE||'cinema';
const names=mode==='cinema'?['customer-cinema','customer-refine','customer-accept']:[`customer-${mode}`];
const files=await Promise.all(names.map(async name=>({name,data:(await readFile(path.join(root,`public/audio/voice/requests/${name}-16k.wav`))).toString('base64')})));
// A failed take must never replace a previously validated recording.
const publish=path.join(root,'public/voice-proof',`voice-${mode}`);
const out=path.join(root,'out/voice-takes',`${mode}-${Date.now()}`);await mkdir(path.join(out,'raw'),{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const ctx=await browser.newContext({viewport:{width:1440,height:1000},deviceScaleFactor:1,locale:'vi-VN',timezoneId:'Asia/Ho_Chi_Minh',recordVideo:{dir:path.join(out,'raw'),size:{width:1440,height:1000}}});
await ctx.addInitScript(({profile,files})=>{
 if(!sessionStorage.getItem('production-profile')){
  sessionStorage.setItem('production-profile','1');localStorage.setItem('mimi.demo.signedIn','true');
  localStorage.setItem('mimi.demo.profile',JSON.stringify({...profile,area:'TP. Hồ Chí Minh',ready:true,addresses:[{id:'home',label:'Nhà',detail:'Địa chỉ thử nghiệm',area:'TP. Hồ Chí Minh'}],defaultAddressId:'home',consent:{version:'2026-11-23',acceptedAt:'2026-11-23T00:00:00Z'}}));
 }
 const queue=[...files];
 navigator.mediaDevices.getUserMedia=async()=>{
  const context=new AudioContext({sampleRate:48000});await context.resume();
  const destination=context.createMediaStreamDestination();const file=queue.shift();
  if(file){
   const binary=atob(file.data);const bytes=Uint8Array.from(binary,c=>c.charCodeAt(0));
   const buffer=await context.decodeAudioData(bytes.buffer);const source=context.createBufferSource();
   source.buffer=buffer;source.connect(destination);source.start(context.currentTime+.4);
   window.dispatchEvent(new CustomEvent('production-mic-source',{detail:{name:file.name,seconds:buffer.duration}}));
  }
  destination.stream.getAudioTracks()[0].addEventListener('ended',()=>void context.close());
  return destination.stream;
 };
},{profile:fixture.profile,files});
const page=await ctx.newPage();const events=[];const pcm=new Map();const ended=[];const errors=[];let context;let ready=false;
const started=Date.now();const at=()=>Date.now()-started;
page.on('pageerror',e=>errors.push(e.message));
page.on('websocket',ws=>{
 if(!ws.url().includes('/api/session'))return;
 ws.on('framesent',({payload})=>{const p=JSON.parse(String(payload));if(p.type==='ui.context')context=p;events.push({direction:'sent',at:at(),...p,...(p.type==='audio.chunk'?{data:undefined,pcmBytes:Buffer.from(p.data,'base64').length}:{})});});
 ws.on('framereceived',({payload})=>{
  const p=JSON.parse(String(payload));if(p.type==='session.ready')ready=true;
  if(p.type==='audio.chunk')pcm.set(p.turnId,[...(pcm.get(p.turnId)||[]),Buffer.from(p.data,'base64')]);
  if(p.type==='turn.end'){ended.push(p.turnId);console.log(JSON.stringify({turn:ended.length,transcript:events.find(e=>e.turnId===p.turnId&&e.type==='transcript.final')?.text,reply:events.find(e=>e.turnId===p.turnId&&e.type==='assistant.final')?.text,state:context?.state.step}));}
  if(p.type==='error')errors.push(p.code);
  events.push({direction:'received',at:at(),...p,...(p.type==='audio.chunk'?{data:undefined,pcmBytes:Buffer.from(p.data,'base64').length}:{})});
 });
});
try{
 await page.goto('http://127.0.0.1:5173/?ai=local#voice');
 for(let i=0;i<120&&!ready;i++)await page.waitForTimeout(250);
 await page.getByRole('button',{name:'Bắt đầu cuộc nói chuyện',exact:true}).click();
 const begin=Date.now();while(ended.length<names.length&&errors.length===0&&Date.now()-begin<240000)await page.waitForTimeout(250);
 await page.waitForTimeout(1800);
 // Validate the observed outcome, never supply an answer or an action.
 const state=context?.state;
 const localToday=await page.evaluate(()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()));
 const expectedDate=(offset)=>new Date(Date.parse(`${localToday}T12:00:00Z`)+offset*86400000).toISOString().slice(0,10);
 if(mode==='cinema'){
  if(state?.date!==expectedDate(fixture.cinema.dayOffset))errors.push('PROOF_EXPECTATION_CINEMA_DATE');
  if(state?.movieId!==fixture.cinema.movieId||state?.branchId!==fixture.cinema.branchId||state?.time!==fixture.cinema.time)errors.push('PROOF_EXPECTATION_CINEMA_CONTEXT');
  const proposals=events.filter(e=>e.direction==='received'&&e.type==='ui.action'&&e.patch?.suggestedSeats).map(e=>e.patch.suggestedSeats);
  const original=proposals[0],refined=proposals.at(-1);
  if(!original||!refined||refined[0].charCodeAt(0)!==original[0].charCodeAt(0)+1||JSON.stringify(state?.seats)!==JSON.stringify(refined))errors.push('PROOF_EXPECTATION_SEAT_REFINEMENT');
 }
 if(mode==='bus'&&(state?.date!==expectedDate(fixture.bus.dayOffset)||state?.origin!==fixture.bus.origin||state?.destination!==fixture.bus.destination||state?.step!=='trips'))errors.push('PROOF_EXPECTATION_BUS_CONTEXT');
 if(mode==='drink'){
  const line=state?.lines?.find(l=>l.productId===fixture.drink.productId);
  if(state?.storeId!==fixture.drink.storeId||!['menu','review'].includes(state?.step)||!line||['size','ice','sugar'].some(key=>line[key]!==fixture.drink[key]))errors.push('PROOF_EXPECTATION_DRINK_OPTIONS');
 }
 if(process.env.MIMI_CAPTURE_UI==='1')await page.screenshot({path:path.join(out,'result.png'),animations:'allow'});
}finally{
 const video=page.video();await ctx.close();const raw=await video.path();await copyFile(raw,path.join(out,'recording.webm'));await browser.close();
 const writeWav=async(file,samples)=>{const h=Buffer.alloc(44);h.write('RIFF');h.writeUInt32LE(samples.length+36,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);h.writeUInt32LE(48000,24);h.writeUInt32LE(96000,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(samples.length,40);await writeFile(file,Buffer.concat([h,samples]));};
 for(const [i,id]of ended.entries())await writeWav(path.join(out,`response-${i+1}.wav`),Buffer.concat(pcm.get(id)||[]));
 await writeFile(path.join(out,'evidence.json'),JSON.stringify({mode,names,source:'Gia Huy prerecorded WAV supplied as virtual microphone; actual local PhoWhisper, DeepSeek, d3 and applied UI acknowledgements',started,events,errors,completed:ended.length,finalContext:context},null,2));
}
if(errors.length||ended.length!==names.length)throw Error(`Voice proof incomplete: ${ended.length} turns, ${errors.join(',')}`);
await mkdir(publish,{recursive:true});
for(const name of ['recording.webm','evidence.json',...ended.map((_,i)=>`response-${i+1}.wav`),...(process.env.MIMI_CAPTURE_UI==='1'?['result.png']:[])])await copyFile(path.join(out,name),path.join(publish,name));

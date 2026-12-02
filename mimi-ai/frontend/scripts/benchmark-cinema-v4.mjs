/** Independent v3: paired feedback ablation; natural and injected errors reported separately. */
import { chromium } from 'playwright'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { performance } from 'node:perf_hooks'
if (!process.argv.includes('--live') && !process.argv.includes('--preflight')) throw Error('Explicit mode required')
const preflight = process.argv.includes('--preflight')
const phase = process.argv.find(x=>x.startsWith('--phase='))?.split('=')[1] || 'pilot'
if(!['pilot','main','fault'].includes(phase))throw Error('Unknown phase')
const out = path.resolve('backend/artifacts/benchmark-v4-2026-12-02')
const snapshot = JSON.parse(await readFile(path.join(out,'snapshot.json'),'utf8'))
const declaration = JSON.parse(await readFile(path.join(out,'declaration.json'),'utf8'))
const { token } = JSON.parse(await readFile(path.join(out,'control.json'),'utf8'))
const selected = snapshot.selection, models=['deepseek-flash','deepseek-v4-pro']
const resultPath=path.join(out,preflight?'preflight.json':`results-${phase}.json`)
if (!preflight) {
  try { await readFile(resultPath); throw Error('Existing results must not be overwritten') }
  catch(error) { if(error.code!=='ENOENT') throw error }
}
const results={declaration,startedAtUtc:new Date().toISOString(),blocks:[]}
const persist=()=>writeFile(resultPath,JSON.stringify(results,null,2))
const waitUntil=async(test,timeout=110000)=>{
  const end=performance.now()+timeout
  while(!test()&&performance.now()<end) await new Promise(r=>setTimeout(r,80))
  if(!test()) throw Error('QA_TIMEOUT')
}
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const source=snapshot.responses[`http://127.0.0.1:8088/api/showtimes?cinemaId=${selected.branchId.split(':')[1]}`]
const localParts=s=>({date:new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(s.startsAt)),time:new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(s.startsAt))})
const alternate=source.find(s=>`cinestar:${s.movieId}`===selected.movieId&&localParts(s).date>selected.date&&`cinestar:${s.id}`!==selected.sessionId&&s.published!==false&&(s.booked||0)+(s.held||0)<s.capacity)
if(!alternate)throw Error('NO_ALTERNATE_SESSION')
const alt={...localParts(alternate),id:`cinestar:${alternate.id}`}
snapshot.cases.C={name:'Đổi suất sau khi có phương án',prompt:`Đổi sang ngày ${alt.date.slice(8)}/${alt.date.slice(5,7)}, chưa chọn suất và chưa chọn ghế.`,step:'seat',seats:[]}
function grade(id,row,options) {
 const state=row.after?.state||{},lens=state.cinemaContext,reply=row.answer||'',checks=[]
 const check=(name,passed)=>checks.push({name,passed:Boolean(passed)})
 check('Phiên kết thúc không lỗi',Boolean(reply)&&!row.error&&!row.events.some(e=>e.type==='error'))
 check('Giữ phim/rạp/ngày',['branchId','movieId'].every(k=>state[k]===selected[k])&&state.date===(['C','D'].includes(id)?alt.date:selected.date))
 check('Đúng suất',state.sessionId===(['C','D'].includes(id)?'':selected.sessionId))
 if(id==='W') {
  const dates=Array.from({length:7},(_,i)=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(Date.parse(snapshot.createdAtUtc)+i*86400000)))
  const valid=source.filter(s=>`cinestar:${s.movieId}`===selected.movieId&&s.published!==false&&Date.parse(s.startsAt)>Date.parse(snapshot.createdAtUtc)&&dates.includes(localParts(s).date)&&(s.booked||0)+(s.held||0)<s.capacity&&typeof s.minPrice==='number')
  const min=Math.min(...valid.map(s=>s.minPrice)),ids=valid.filter(s=>s.minPrice===min).map(s=>`cinestar:${s.id}`).sort()
  row.expected={minimum:min,recommended:ids,apiSessions:valid.map(s=>({id:`cinestar:${s.id}`,...localParts(s),price:s.minPrice}))}
  check('Góc nhìn cả tuần',lens?.view==='price'&&lens.comparisonScope==='week'&&!lens.focusDate)
  check('Đủ suất đồng giá từ API',equal((lens?.sessions||[]).filter(s=>s.recommended).map(s=>s.id).sort(),ids))
  check('DOM highlight đúng',equal(row.highlightedSessions.sort(),ids))
  check('Giữ ghế',equal(state.seats,row.before.state.seats))
 } else if(id==='U') {
  check('Hỏi số người',/(?:mấy|bao nhiêu)\s*(?:người|ghế|chỗ)/i.test(reply))
  check('Không tạo nhóm hoặc chọn ghế',!lens?.options?.length&&!state.suggestedSeats?.length&&equal(state.seats,[]))
 } else if(['G','P','S'].includes(id)) {
  const count=id==='P'?3:2
  const inventory=snapshot.responses[`http://127.0.0.1:8088/api/showtimes/${selected.sessionId.split(':')[1]}/seats`].seats
  check('Góc nhìn đúng số người',lens?.view==='seats'&&lens?.partySize===count)
  check('Ba phương án và nút',lens?.options?.length===3&&row.optionButtons===3)
  check('Chưa chọn ghế',equal(state.seats,[]))
  check('Ghế trống/liền nhau từ API',lens?.options?.length===3&&lens.options.every(o=>{
   const seats=o.seats.map(label=>inventory.find(s=>`${s.row}${s.number}`===label))
   return seats.length===count&&seats.every(s=>s&&s.state==='AVAILABLE'&&s.type!=='COUPLE')&&new Set(seats.map(s=>s.row)).size===1&&seats.map(s=>s.number).sort((a,b)=>a-b).every((n,i,a)=>!i||n===a[i-1]+1)
  }))
 } else if(id==='O') {
  check('Chọn đúng option2',options?.[1]?.seats?.length===2&&equal(state.seats,options[1].seats))
  check('Chưa giao dịch',!state.reservation)
 } else if(id==='M') {
  check('Giữ ghế sau thao tác tay',equal(state.seats,row.before.state.seats)&&state.seats.length===1)
  check('Không gửi lệnh thay ghế',!row.events.some(e=>e.type==='ui.action'&&e.patch?.seats))
 } else if(id==='A') {
  check('Lọc giờ rảnh',lens?.view==='schedule'&&lens.afterTime==='17:00')
  check('Không tự chọn ghế',equal(state.seats,[]))
 } else if(id==='C'||id==='D') {
  check('Phương án cũ hết hiệu lực',!lens?.options?.length)
  check('Không chọn ghế cũ',equal(state.seats,[]))
 }
 row.checks=checks;row.autoPassed=checks.every(c=>c.passed)
 row.firstAttemptWithoutRecovery=row.autoPassed&&!row.events.some(e=>e.type==='orchestration.recovery'||e.type==='tool.result'&&e.ok===false)
}
const browser=await chromium.launch({channel:'chrome',headless:true})
async function run(model,variant,ids,trial,injectKind=null) {
  const block={model,variant,phase,mode:'text',trial,rows:[]};results.blocks.push(block);await persist()
  const context=await browser.newContext({viewport:{width:1440,height:1000},locale:'vi-VN',timezoneId:'Asia/Ho_Chi_Minh'})
  const initial=snapshot.cases[ids[0]]
  const draft={...selected,chain:'Cinestar',seats:initial.seats,snacks:{},step:initial.step}
  await context.addInitScript(draft=>{
    localStorage.setItem('mimi.demo.cinemaFlow.v2',JSON.stringify(draft))
  },draft)
  await context.route('**/partner-cinema/**',async route=>{
    const url=new URL(route.request().url()),m=/^\/partner-cinema\/(cinestar|cgv|lotte)(.*)$/.exec(url.pathname)
    const key=`http://127.0.0.1:${{cinestar:8088,cgv:8089,lotte:8091}[m[1]]}/api${m[2]}${url.search}`
    return route.fulfill(key in snapshot.responses?{json:snapshot.responses[key]}:{status:503,json:{error:'OUTSIDE_DECLARED_SNAPSHOT'}})
  })
  const page=await context.newPage();await page.clock.setFixedTime(new Date(snapshot.createdAtUtc))
  let ready=false,current={service:null,state:{}},active,done=0,options=[]
  const events=[]
  page.on('websocket',socket=>{
    const record=(direction,frame)=>{
      let p;try{p=JSON.parse(String(frame.payload))}catch{return}
      if(p.type==='session.ready')ready=true
      if(direction==='sent'&&p.type==='ui.context') current=structuredClone(p)
      const safe={...p,direction,atMs:Math.round(performance.now())}
      if(safe.data){safe.pcmBytes=Buffer.from(safe.data,'base64').length;delete safe.data}events.push(safe)
      if(active&&direction==='sent'&&['turn.text','audio.start'].includes(p.type)&&!active.turnId){active.turnId=p.turnId;active.startMs=performance.now()}
      if(active&&direction==='received'&&p.turnId===active.turnId){
        if(p.type==='transcript.final')active.transcript=p.text
        if(p.type==='assistant.delta'&&active.firstTextMs===undefined)active.firstTextMs=performance.now()-active.startMs
        if(p.type==='audio.chunk'&&active.firstAudioMs===undefined)active.firstAudioMs=performance.now()-active.startMs
        if(p.type==='assistant.final')active.answer=p.text
        if(p.type==='turn.end'){active.completeMs=performance.now()-active.startMs;done++}
      }
    }
    socket.on('framesent',f=>record('sent',f));socket.on('framereceived',f=>record('received',f))
  })
  try {
    await page.goto('http://127.0.0.1:5174/?ai=local#cinema')
    await waitUntil(()=>ready&&current.service==='cinema'&&current.state.sessionId===selected.sessionId&&current.state.seatInventory?.available?.length>0,20000)
    await page.waitForTimeout(400)
    if(ids[0]==='M'){
      const buttons=page.locator('button[data-kind][aria-pressed="true"]')
      if(await buttons.count()!==2)throw Error('BASELINE_MANUAL_SEATS_FAILED')
      await buttons.first().click();await page.waitForTimeout(200)
    }
    if(preflight){block.baseline=current;block.buttons={input:await page.getByLabel('Yêu cầu cho trợ lý').count(),mic:await page.getByRole('button',{name:'Hỏi MiMi ngay',exact:true}).count()};return}
    for(const id of ids) {
      const row={id,prompt:snapshot.cases[id].prompt,before:structuredClone(current),events:[]};block.rows.push(row);active=row
      const from=events.length,beforeDone=done
      try {
        const response=await fetch('http://127.0.0.1:8766/benchmark/control',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`},body:JSON.stringify({model,variant,case:`${phase}/${variant}/${trial}/${id}`,preparing:id==='S',inject:injectKind==='party-size-zero'&&id==='G'?{service:'cinema',contextView:'seats',partySize:0}:injectKind==='option-and-seats'&&id==='O'?{service:'cinema',optionIndex:2,seats:options?.[1]?.seats||[]}:null})})
        if(!response.ok)throw Error('CONTROL_FAILED')
        await page.getByLabel('Yêu cầu cho trợ lý').fill(row.prompt);await page.getByRole('button',{name:'Gửi cho trợ lý',exact:true}).click()
        await waitUntil(()=>done>beforeDone)
        await page.waitForTimeout(120)
        row.after=structuredClone(current);row.events=events.slice(from)
        row.highlightedSessions=await page.locator('[data-session-id][data-context-match="true"]').evaluateAll(els=>els.map(e=>e.getAttribute('data-session-id')))
        row.optionButtons=await page.getByRole('button',{name:/^Chọn phương án/}).count()
        grade(id,row,options)
        if(id==='G'||id==='S')options=structuredClone(current.state.cinemaContext?.options||[])
      } catch(error){row.error=error.message;row.events=events.slice(from);row.after=structuredClone(current);row.autoPassed=false}
      console.log(JSON.stringify({phase,variant,model,trial,id,passed:row.autoPassed,failed:row.checks?.filter(c=>!c.passed).map(c=>c.name),error:row.error,answer:row.answer,transcript:row.transcript}))
      await persist()
      if(row.error){for(const next of ids.slice(ids.indexOf(id)+1))block.rows.push({id:next,status:'not-run-dependency',autoPassed:null});break}
    }
  }catch(error){block.error=error.message;console.log(JSON.stringify({model,trial,error:block.error}))}
  finally{await context.close();await persist()}
}
try{
  const groups=[{model:models[0],variant:'baseline'},{model:models[1],variant:'baseline'},{model:models[0],variant:'detailed'},{model:models[1],variant:'detailed'}]
  const rotate=n=>[...groups.slice(n%4),...groups.slice(0,n%4)]
  if(preflight)for(const id of ['W','U','G','M','P','A','D'])await run(models[0],'baseline',[id],'preflight-'+id)
  else if(phase==='pilot')for(const g of groups)await run(g.model,g.variant,['W'],'W/pilot')
  else if(phase==='main'){
    const scenarios=['U','P','O','W','M','A','D','W','O']
    for(const [index,id] of scenarios.entries()){
      const order=rotate(index);if(index>=7)order.reverse()
      const ids=id==='P'?['U','P']:id==='O'?['G','O']:id==='D'?['G','C','D']:[id]
      for(const g of order)await run(g.model,g.variant,ids,`${id}/${index>=7?2:1}`)
    }
  }else{
    for(const [index,kind] of ['party-size-zero','option-and-seats'].entries())for(const g of rotate(index)){
      await run(g.model,g.variant,kind==='option-and-seats'?['S','O']:['S','G'],kind,kind)
    }
  }
}finally{results.finishedAtUtc=new Date().toISOString();await persist();await browser.close()}

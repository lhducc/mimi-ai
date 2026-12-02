"""Independent v3 evidence ZIP, explicit allowlist and hash verification."""
from pathlib import Path
import hashlib,io,json,subprocess,sys,zipfile
sys.stdout.reconfigure(encoding='utf-8')
ROOT=Path(__file__).resolve().parents[2];DATA=ROOT/'backend/artifacts/benchmark-v3-2026-12-02';OUT=ROOT/'output/benchmark-v3'
load=lambda name:json.loads((DATA/name).read_text(encoding='utf-8'))
manifest=load('source-manifest.json');analysis=load('analysis.json');declaration=load('declaration.json')
files={};digest=lambda b:hashlib.sha256(b).hexdigest()
for name in ('declaration.json','snapshot.json','source-manifest.json','requests.json','injections.json','results-pilot.json','results-main.json','results-fault.json','preflight.json','pilot-decision.json','analysis.json','semantic-review.json'):
 files['evidence/'+name]=(DATA/name).read_bytes()
assert digest(files['evidence/snapshot.json'])==declaration['snapshotSha256']
for file in sorted((DATA/'payloads').glob('*.json')):files['evidence/payloads/'+file.name]=file.read_bytes()
for request in load('requests.json')['requests']:
 raw=files[f'evidence/payloads/{request["index"]:03}.json'];assert digest(raw)==request['payloadSha256']
for name,expected in manifest.items():
 raw=(ROOT/name).read_bytes();assert digest(raw)==expected,name
 files['measured-source/'+name]=raw
for name in ('backend/requirements.lock.txt','backend/requirements.txt','package.json','package-lock.json','frontend/package.json','backend/config.example.env'):
 files['environment/'+name]=(ROOT/name).read_bytes()
for name in ('analyze_benchmark_v3.py','review_benchmark_v3.py','report_benchmark_v3.py','package_benchmark_v3.py'):
 files['analysis-tools/'+name]=(ROOT/'backend/scripts'/name).read_bytes()
for name in ('test_benchmark_v3.py',):files['tests/'+name]=(ROOT/'backend/tests'/name).read_bytes()
for file in OUT.glob('*'):
 if file.suffix in ('.pdf','.csv'):files['report/'+file.name]=file.read_bytes()
for phase,n in (('pilot',4),('main',32),('fault',8)):
 result=load(f'results-{phase}.json');assert result.get('finishedAtUtc') and len(result['blocks'])==n
assert len(load('injections.json'))==8
assert len(analysis['records'])==56
assert len(load('requests.json')['requests'])==103
base=subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT).decode().strip()
initial=analysis['initialInputComparisons']
audit={
 'baseGitCommit':base,'measuredSourceFiles':len(manifest),'sourceShaVerified':True,'snapshotAndPayloadShaVerified':True,
 'scheduledSessions':{'pilot':4,'main':32,'fault':8},'recordedTurnsIncludingSetup':56,'injectedCalls':8,'paidRequests':103,
 'inputComparison':{'same':sum(x['sameFirstInput'] for x in initial),'compared':len(initial),'exceptions':[x for x in initial if not x['sameFirstInput']],
 'meaning':'First model input before feedback is byte-identical within same-model variant pairs for clean starts. O differs because G history/tool IDs/replies vary; this is a confound, not hidden.'},
 'liveInvocationLimits':{'money':None,'requestQuota':None,'unchangedSessionRounds':7,'unchangedTurnSeconds':60,'outputTokens':2048},
 'providerErrors':analysis['payloadErrors'],'missingUsage':sum(c['missingUsageRequests'] for c in analysis['costs'].values()),
 'interventionOnlyInBenchmarkProvider':True,'productionEntrypointsUnchanged':True,
 'validation':'Backend157 tests passed; npm run check passed. These local checks are not model quality observations.',
 'notes':['No paid retry replaces a recorded result. All preflight failures absent in final preflight; all pilot/main/fault sessions recorded.',
          'Pilot decision-file first write failed because Windows default text decoding; corrected and timestamped after main started. Pilot inspected before main. No protocol or scoring changed.',
          'Vite logs ECONNABORTED when each fresh browser session closes its WebSocket. Recorded turns completed; no provider HTTP failures or turn error events.',
          'No waveform/microphone/voice latency measured. Sandbox HTTP replay and frozen UI clock; server uses current same Vietnam calendar date.',
          'No output truncation observed; no USD/request cap. Normal Session rounds/timeouts remained. No turn reached them.',
          'Manual semantic review by Codex is separate from unchanged automatic scores; not blinded multi-reviewer assessment.']}
(DATA/'audit-notes.json').write_text(json.dumps(audit,ensure_ascii=False,indent=2),encoding='utf-8')
files['evidence/audit-notes.json']=(DATA/'audit-notes.json').read_bytes()
readme='''MiMi BENCHMARK V3 - ĐỌC TỪ ĐÂU?

1. report/MiMi-Benchmark-v3-Bao-cao.pdf: báo cáo độc lập, dễ đọc.
2. report/MiMi-Benchmark-v3-tung-luot.csv: mọi lượt và lời đáp đầy đủ.
3. evidence/analysis.json: mẫu số và số liệu tổng hợp.
4. evidence/semantic-review.json: nhận xét lời đáp, không sửa điểm tự động.

Phần chính:32 phiên đích (4 tình huống x2 lần x4 nhóm).
Pilot4 phiên để kiểm phương pháp, không tính vào điểm chính.
Lỗi chủ động8 phiên riêng, không coi lệnh tiêm vào là lỗi tự nhiên của model.
Tổng56 lượt kể cả12 lượt gợi ý chuẩn bị;103 request trả phí và8 lệnh tiêm
không gọi model. Mọi lượt chuẩn bị đều có trong CSV và được tính chi phí.

Mục tiêu là đối chứng phản hồi lỗi hiện tại với phản hồi cụ thể hơn cho
Flash và Pro. Không có quota request/trần USD benchmark cắt tác vụ.
Giới hạn Session7 vòng/60giây, HTTP45giây vẫn như nhau cho bốn nhóm.
Không có ca nào chạm giới hạn này hoặc bị cắt output.

Kết quả chính tự động: Flash hiện tại5/8, Flash lỗi rõ hơn7/8;
Pro8/8 ở cả hai cấu hình. Lỗi chủ động: cả bốn nhóm2/2.
Không coi điểm tự động là toàn bộ chất lượng: có lỗi lời nói bị bỏ sót.
Ca chuỗi G→O có lịch sử do model sinh, không hoàn toàn giống hệt giữa nhóm.
Không quy toàn bộ chênh lệch về riêng phản hồi lỗi hoặc toàn kiến trúc.

evidence/declaration.json: khai báo trước request trả phí đầu tiên.
evidence/requests.json: mọi request API, usage, calls, changes và timing.
evidence/payloads/: đúng dữ liệu gửi model, không có header/API key.
evidence/results-*.json: sự kiện UI, state trước/sau và tiêu chí từng lượt.
evidence/injections.json: lệnh chủ động, không tính là request trả phí.
evidence/snapshot.json: dữ liệu nghiệp vụ đóng băng, replay HTTP.
evidence/source-manifest.json: SHA-256 mã nguồn tại thời điểm đo.
evidence/audit-notes.json: kiểm tra và các giới hạn phương pháp.

measured-source/ chỉ là nguồn đã ghi trong manifest, không phải source ZIP
toàn sản phẩm. Để tái tạo cần checkout baseGitCommit trong audit-notes,
áp dụng các file measured-source, cài theo environment và chuẩn bị cấu hình
local riêng. Không cần chạy prepare để tạo lại dữ liệu vì snapshot và khai
báo đã có; script prepare gốc tham chiếu một bản chụp dữ liệu có sẵn ở máy.
Khôi phục evidence vào backend/artifacts/benchmark-v3-2026-12-02 để phân tích
lại; server/harness cố tình từ chối ghi đè kết quả trả phí đã tồn tại.
Không tự chạy --live: có thể phát sinh phí; dùng lượt khai báo mới nếu cần đo.

analysis-tools/ tách khỏi measured-source vì được viết để phân tích/xuất sau
khi đo. Giá API được dẫn trong PDF; chi phí từ usage/cache là ước tính,
không phải hóa đơn đã đối soát. Không gộp kết quả lượt khác vào v3.

ZIP-MANIFEST.json cho mã băm từng file trong ZIP (trừ chính nó).
Không kèm control token, .env, cookie, database hoặc dữ liệu người dùng thật.
'''
files['README.txt']=readme.encode('utf-8-sig')
# Explicit secret and archive-entry checks, never print secret values.
secrets=[load('control.json')['token'].encode()]
for directory in (ROOT.parent,ROOT/'backend',ROOT/'frontend'):
 for env in directory.glob('.env*'):
  if not env.is_file() or env.name.endswith('.example'):continue
  for line in env.read_text(encoding='utf-8').splitlines():
   key,sep,value=line.partition('=');value=value.strip().strip('\"\'')
   if sep and len(value)>=20 and any(k in key.upper() for k in ('KEY','TOKEN','SECRET','PASSWORD')):secrets.append(value.encode())
for name,raw in files.items():
 assert not any(s in raw for s in secrets),'Known secret detected'
 assert not name.endswith('control.json') and not Path(name).name.startswith('.env')
index={name:{'sha256':digest(raw),'bytes':len(raw)} for name,raw in sorted(files.items())}
files['ZIP-MANIFEST.json']=json.dumps(index,ensure_ascii=False,indent=2).encode()
target=OUT/'MiMi-Benchmark-v3-Minh-chung.zip'
with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED) as archive:
 for name,raw in sorted(files.items()):archive.writestr(name,raw)
with zipfile.ZipFile(target) as archive:
 assert archive.testzip() is None
 for name,entry in index.items():assert digest(archive.read(name))==entry['sha256']
print(json.dumps({'file':str(target),'files':len(files),'bytes':target.stat().st_size,'verified':True},ensure_ascii=False))

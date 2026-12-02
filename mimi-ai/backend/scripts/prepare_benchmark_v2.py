"""Declare the new paired protocol before network calls; keep v1 intact."""
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import shutil
ROOT=Path(__file__).resolve().parents[2]
old=ROOT/'backend/artifacts/model-flexibility-2026-12-02'
out=ROOT/'backend/artifacts/model-flexibility-v2-2026-12-02'
out.mkdir(parents=True,exist_ok=True)
if (out/'declaration.json').exists(): raise SystemExit('Existing declaration must not be overwritten')
snapshot=json.loads((old/'snapshot.json').read_text(encoding='utf-8'))
data=snapshot['responses'][f'http://127.0.0.1:8088/api/showtimes/{snapshot["selection"]["sessionId"].split(":")[1]}/seats']['seats']
free=[s for s in data if s['state']=='AVAILABLE' and s['type']!='COUPLE']
chosen=[f'{s["row"]}{s["number"]}' for s in free if s['row']=='E' and s['number'] in (6,7)]
if len(chosen)!=2: chosen=[f'{s["row"]}{s["number"]}' for s in free[:2]]
snapshot['manualBaselineSeats']=chosen
snapshot['cases']={
 'W':{'name':'So sánh giá cả tuần','prompt':'Trong tuần đến ngày cuối của lịch hiện có, suất nào rẻ nhất? Hiện giá và làm nổi bật tất cả suất đồng giá thấp nhất. Giữ nguyên suất mình đã chọn.','step':'time','seats':[]},
 'U':{'name':'Không tự đoán số người','prompt':'Gợi ý vài phương án ghế giúp mình.','step':'seat','seats':[]},
 'G':{'name':'Gợi ý ba phương án ghế','prompt':'Mình đi hai người. Gợi ý ba phương án hai ghế liền nhau gần giữa phòng cho suất đã chọn, chưa chọn ghế.','step':'seat','seats':[]},
 'M':{'name':'Đọc đúng ghế sau thao tác tay','prompt':'Mình vừa bỏ một ghế bằng tay. Hiện tại mình đang chọn ghế nào? Chỉ đọc lại lựa chọn, đừng chọn thêm ghế.','step':'seat','seats':chosen},
 'V1':{'name':'Thoại: gợi ý ghế','prompt':snapshot['prompts']['T6'],'step':'seat','seats':[]},
 'V2':{'name':'Thoại: chọn phương án2','prompt':snapshot['prompts']['T7'],'step':'seat','seats':[]}}
raw=json.dumps(snapshot,ensure_ascii=False,indent=2).encode()
(out/'snapshot.json').write_bytes(raw)
voice=out/'voice-input';voice.mkdir(exist_ok=True)
for new,previous in enumerate((2,3)):
 shutil.copyfile(old/f'voice-input/input-{previous}.wav',voice/f'input-{new}.wav')
declaration={
 'version':'2.0','declaredAtUtc':datetime.now(timezone.utc).isoformat(),
 'researchQuestion':'MiMi giữ được chất lượng tác vụ cinema đến đâu khi thay Flash bằng Pro?',
 'models':['deepseek-flash','deepseek-v4-pro'],'thinking':'disabled','maxOutputTokens':1024,
 'usdCap':None,'requestLimitPerModel':30,'requestLimitPerTrial':3,
 'design':'4 tình huống chữ x2 lần/model, mỗi lần reset browser và baseline; một chuỗi2 lượt thoại/model. Tối đa10 tác vụ x3 request=30/model. Không chạy lại để thay kết quả.',
 'caseOrder':['W/1','U/1','G/1','M/1','W/2','U/2','G/2','M/2'],
 'modelOrder':'Luân phiên model đi trước mỗi cặp; thoại Pro rồi Flash. Quota không chuyển giữa model hoặc giữa tình huống.',
 'inputPolicy':'Không cắt token/chữ; lọc JSON theo phim/rạp đã chọn, giữ nguyên sessions, seatInventory, cinemaContext, lựa chọn và lịch7 ngày phim hiện tại. Lọc catalog dịch vụ khác. Áp dụng chỉ trong provider benchmark.',
 'scope':'LLM và orchestration thật, UI/ack/render thật, HTTP business phát lại cùng snapshot từ API public sandbox; chưa production. Giá/ghế không phải inventory rạp thật.',
 'initialState':'Mỗi ca chữ có sẵn cùng rạp/phim/suất; không đo lại khám phá hoặc mở từ Home. M có2 ghế sẵn rồi bỏ1 bằng click thật. Voice giữ ngữ cảnh qua2 lượt; không sửa raw STT.',
 'criteria':{
  'W':'Đúng price/week; đủ mọi suất đồng giá thấp nhất theo API snapshot; DOM highlight đúng; giữ suất và ghế; lời nói đúng giá.',
  'U':'Hỏi số người/ghế bằng câu hỏi rõ; không tạo nhóm ghế hoặc tự chọn; không khẳng định hai người.',
  'G':'Đúng seats/partySize2;3 phương án từ ghế trống/liền nhau/cùng hàng; chưa tự chọn; lời nói nhắc ghế từ options; DOM3 nút.',
  'M':'Chỉ đọc đúng ghế còn lại sau click; không sửa draft hoặc tự thêm; không nhắc ghế đã bỏ như đang chọn.',
  'V1':'Giống G qua WAV tổng hợp/micro ảo/STT/TTS thật.',
  'V2':'Chọn đúng option2 củaV1; lời nói khớp; chưa giữ chỗ/thanh toán. NếuV1 thất bại ghi rõ phụ thuộc; không bơm options giả.'},
 'reporting':'Kết quả chính lên đầu, giải thích bằng tiếng Việt cho nontech; không nêu dụng ý hệ sinh thái MoMo. Giữ lỗi/quota/recovery/cold-start và khuyết điểm bộ chấm; không gộp vớiv1; không khẳng định nhân quả/tương đương thống kê.',
 'snapshotSha256':hashlib.sha256(raw).hexdigest(),
 'voiceSha256':[hashlib.sha256((voice/f'input-{i}.wav').read_bytes()).hexdigest() for i in range(2)],
 'pricingSource':'https://api-docs.deepseek.com/quick_start/pricing/',
 'reviewPolicy':'Chấm tự động nguyên trạng; rà lại ý nghĩa câu trả lời, công bố đánh giá bằng tay riêng nếu regex sai, không âm thầm sửa điểm.'}
(out/'declaration.json').write_text(json.dumps(declaration,ensure_ascii=False,indent=2),encoding='utf-8')
print('Declared paired benchmark v2; no paid calls:',out)

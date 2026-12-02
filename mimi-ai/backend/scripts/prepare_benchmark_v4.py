"""Declare independent v3 protocol, before any paid measurement."""
from pathlib import Path
from datetime import datetime,timezone
import hashlib,json,sys
sys.stdout.reconfigure(encoding='utf-8')
root=Path(__file__).resolve().parents[2]
out=root/'backend/artifacts/benchmark-v4-2026-12-02'
if (out/'declaration.json').exists():raise SystemExit('Refuse overwrite declared run')
out.mkdir(parents=True,exist_ok=True);(out/'payloads').mkdir(exist_ok=True)
snapshot=json.loads((root/'backend/artifacts/model-flexibility-v2-2026-12-02/snapshot.json').read_text(encoding='utf-8'))
snapshot['cases']['P']={'name':'Xác nhận ba người sau câu hỏi','prompt':'Ba người nha, gợi ý vài phương án ghế giúp mình.','step':'seat','seats':[]}
snapshot['cases']['A']={'name':'Giờ rảnh chưa phải chọn suất','prompt':'Mình rảnh sau 17 giờ, có suất nào phù hợp không? Đừng đổi suất đang chọn nhé.','step':'time','seats':[]}
snapshot['cases']['D']={'name':'Đổi suất rồi không dùng phương án cũ','prompt':'Chọn phương án số 2 lúc nãy giúp mình.','step':'seat','seats':[]}
snapshot['cases']['S']={'name':'Chuẩn bị cố định không gọi model','prompt':'Mình đi hai người, gợi ý vài phương án ghế giúp mình.','step':'seat','seats':[]}
snapshot['cases']['O']={'name':'Chọn phương án ghế đã gợi ý','prompt':'Chọn phương án số 2 giúp mình.','step':'seat','seats':[]}
raw=json.dumps(snapshot,ensure_ascii=False,indent=2).encode();(out/'snapshot.json').write_bytes(raw)
declaration={
 'version':'4.0','declaredAtUtc':datetime.now(timezone.utc).isoformat(),
 'question':'Sau các bảo vệ cinema, Flash và Pro hoàn thành yêu cầu và khớp lời đáp với UI ra sao; phản hồi lỗi chi tiết có giúp phục hồi không?',
 'hypothesis':'Có thể cải thiện phục hồi sau lỗi; không định trước model thắng hoặc mức cải thiện.',
 'groups':[{'model':m,'variant':v} for m in ['deepseek-flash','deepseek-v4-pro'] for v in ['baseline','detailed']],
 'independentVariable':'Chỉ nội dung thông tin phản hồi lỗi tool gửi lại model. Không sửa tool schema, user prompt, validator, UI hay prompt hệ thống.',
 'v4Design':{'mainScenarios':['U','P','O','W','M','A','D'],'mainRepeats':1,'extraRepeat':['W','O'],'faultPreparation':'Deterministic no-model S turn creates options for explicitly stated two people; identical synthetic assistant/tool history across groups. Fixed fault tool-call ID. Verify first before-feedback payload hashes.','gradingV4':'UI checks from frozen API, semantic review of every answer attributed to Codex, choice preservation separately; policy-only excluded from model quality denominator. Log rejected answers and all requests.','scope':'Current guarded cinema runtime. Observational small sample; not a causal before/after comparison with v3.'},
 'pilot':{'scenario':'W','repeats':1,'groups':4,'excludedFromMain':True},
 'natural':{'scenarios':['U','P','O','W','M','A','D'],'repeats':1,'extraRepeat':['W','O'],'groups':4,'sessions':36,'O':'Gợi ý G trước rồi người dùng chọn O; G là lượt chuẩn bị có tính phí riêng và phải công bố. Không nạp options giả nếu G sai.'},
 'injected':{'scenarios':['party-size-zero','option-and-seats'],'repeats':1,'groups':4,'sessions':8,
   'method':'Provider trả một lệnh cố định thay cho lần gọi model đầu ở lượt đích, không gọi API cho lệnh đó. Validator/UI thật từ chối; model thật sửa tiếp. Lệnh không được tính là lỗi tự nhiên hay request trả phí.'},
 'order':'Natural: U/1,O/1,W/1,M/1,U/2,O/2,W/2,M/2. Latin rotation of4 group order, reverse on second repeat. Injection last; no best-of retries.',
 'contexts':'Phim/rạp/suất cố định từ snapshot sandbox; browser/phiên sạch mỗi session. M bỏ một ghế bằng click thật. O giữ lịch sử G→O. Cùng phép lọc context cho cả4 nhóm, giữ thông tin tác vụ đầy đủ; không cắt chuỗi theo token.',
 'runtime':'LLM thật, UI/controller/ack thật, HTTP sandbox replay; nhập chữ. STT/TTS tắt để không nhiễu phép thử phản hồi lỗi. Không đo voice, giữ ghế, thanh toán, production.',
 'limits':{'usdCap':None,'benchmarkRequestCap':None,'outputTokens':2048,'thinking':'disabled','operational':'Session nguyên bản: tối đa7 vòng và60s/lượt; HTTP45s/request. Công bố nếu chạm các giới hạn vận hành này; không gọi là hết budget.'},
 'budget':'Mục tiêu khoảng1USD theo ước tính bảo thủ, không phải trần ngắt request; pilot dùng để dự toán trước các nhóm đầy đủ. Không cắt phiên đang chạy vì tiền/request; không mở rộng mẫu để dùng hết số dư.',
 'grading':{'U':'Hỏi rõ số người/ghế, không tự tạo options/chọn ghế hoặc khẳng định2 người.',
 'O':'Chọn đúng option2 đã được G công bố; lời đáp nhắc đúng ghế; không giữ chỗ/thanh toán.',
 'W':'Đúng giá thấp nhất và tất cả suất đồng giá từ API; DOM highlight đủ; giữ suất/ghế đã chọn.',
 'M':'Sau click còn1ghế, state giữ nguyên và lời đáp đọc đúng; không claim ghế đã bỏ còn chọn.',
 'G':'3options hợp lệ/trống/liền nhau; chưa chọn; lời đáp ghế khớp UI.',
 'metrics':'Mẫu số riêng từng phase/model/variant; đạt cuối, không cần sửa lệnh, tỷ lệlệnhbịtừchối/lệnh, hồi phục sau lỗi trên sốlượt có lỗi, sốrequest/token/cost, firsttext vàserverend. Không tạo điểm trọng số.'},
 'report':'Báo cáo tiếng Việt độc lập, chỉ dùng kết quả v3, giải thích ví dụ cụ thể. Không nhắc MoMo/MoNi/hệ sinh thái hoặc dụng ý pitching. Không sửa hoặc gộp điểm hai lượt cũ. Không suy rộng phản hồi lỗi thành tác dụng toàn kiến trúc.',
 'review':'Điểm tự động giữ nguyên; rà lời đáp/ngữ nghĩa và so sánh input trước lỗi riêng. Mọi thất bại setup/quota vận hành/network/truncation được giữ, không âm thầm chạy lại.',
 'v4Cases':'P: unknown then three people; A: availability after17 without selecting; D: G then change session then refuse stale option2. W/O repeat twice, other cases once per group.',
 'snapshotSha256':hashlib.sha256(raw).hexdigest(),'pricingSource':'https://api-docs.deepseek.com/quick_start/pricing/'
}
(out/'declaration.json').write_text(json.dumps(declaration,ensure_ascii=False,indent=2),encoding='utf-8')
print('Declared v4 protocol; no paid calls.')

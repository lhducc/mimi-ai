"""Readable Vietnamese report; all declared rows retained, no merged v1 scores."""
from collections import Counter
from html import escape
from pathlib import Path
import csv, hashlib, json, statistics, sys
sys.stdout.reconfigure(encoding='utf-8')
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak

ROOT=Path(__file__).resolve().parents[2]
DATA=ROOT/'backend/artifacts/model-flexibility-v2-2026-12-02'
OUT=ROOT/'output/pdf';OUT.mkdir(exist_ok=True,parents=True)
load=lambda name:json.loads((DATA/name).read_text(encoding='utf-8'))
r,q,s,d=map(load,['results.json','requests.json','snapshot.json','declaration.json'])
if not r.get('finishedAtUtc'):raise SystemExit('Measurements unfinished')
models=['deepseek-flash','deepseek-v4-pro'];labels=dict(zip(models,['Flash','Pro']))
rows=[(b,x) for b in r['blocks'] for x in b['rows']]
text=lambda m:[x for b,x in rows if b['model']==m and b['mode']=='text']
voice=lambda m:[x for b,x in rows if b['model']==m and b['mode']=='voice']
score=lambda items:f'{sum(x.get("autoPassed") is True for x in items)}/{len(items)}'
money=lambda amount:f'{amount:.4f} USD'.replace('.',',')
requests=lambda m:[x for x in q['requests'] if x['model']==m]
upper=lambda m:sum(x['costUpperUsd'] for x in requests(m))
def estimated(request):
    # Current run starts after10UTC, hence off-peak on the cited tariff.
    usage=request.get('usage',{});hit=usage.get('prompt_cache_hit_tokens')
    miss=usage.get('prompt_cache_miss_tokens');output=usage.get('completion_tokens')
    if not all(isinstance(x,int) for x in (hit,miss,output)):return None
    rates=(.003,.15,.6) if request['model']==models[0] else (.022,.66,1.98)
    return sum(x*rate for x,rate in zip((hit,miss,output),rates))/1e6
estimates=[estimated(x) for x in q['requests']]
actual_est=sum(estimates) if all(x is not None for x in estimates) else None
assert all(len(requests(m))<=30 for m in models)
assert all(n<=3 for n in Counter((x['model'],x['case']) for x in q['requests']).values())
assert hashlib.sha256((DATA/'snapshot.json').read_bytes()).hexdigest()==d['snapshotSha256']
manifest=load('source-manifest.json')
for name,digest in manifest.items():
    if hashlib.sha256((ROOT/name).read_bytes()).hexdigest()!=digest:raise SystemExit('Source changed: '+name)

for name,file in [('Arial','arial.ttf'),('Arial-Bold','arialbd.ttf')]:pdfmetrics.registerFont(TTFont(name,'C:/Windows/Fonts/'+file))
pdfmetrics.registerFontFamily('Arial',normal='Arial',bold='Arial-Bold',italic='Arial',boldItalic='Arial-Bold')
styles={
 'title':ParagraphStyle('title',fontName='Arial-Bold',fontSize=24,leading=31,textColor=colors.HexColor('#432454'),spaceAfter=15),
 'h':ParagraphStyle('h',fontName='Arial-Bold',fontSize=17,leading=23,textColor=colors.HexColor('#81299d'),spaceAfter=12),
 'sub':ParagraphStyle('sub',fontName='Arial-Bold',fontSize=11.5,leading=17,spaceBefore=10,spaceAfter=6),
 'body':ParagraphStyle('body',fontName='Arial',fontSize=10.5,leading=16,spaceAfter=9),
 'small':ParagraphStyle('small',fontName='Arial',fontSize=8.7,leading=13,spaceAfter=7),
 'cell':ParagraphStyle('cell',fontName='Arial',fontSize=9,leading=13)}
story=[]
def p(t,style='body'):return Paragraph(escape(str(t)).replace('\n','<br/>'),styles[style])
def add(t,style='body'):story.append(p(t,style))
def table(headers,body,widths):
    t=Table([[p(c,'cell') for c in row] for row in [headers,*body]],colWidths=[w*mm for w in widths],repeatRows=1,hAlign='LEFT')
    t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),colors.HexColor('#eee3f5')),('ROWBACKGROUNDS',(0,1),(-1,-1),[colors.white,colors.HexColor('#faf7fc')]),('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),8),('RIGHTPADDING',(0,0),(-1,-1),8),('TOPPADDING',(0,0),(-1,-1),8),('BOTTOMPADDING',(0,0),(-1,-1),8)]))
    story.extend([t,Spacer(1,10)])
def page(title):story.append(PageBreak());add(title,'h')
def status(x):
    if not x:return 'Không có kết quả'
    if x.get('status'):return 'Chưa chạy (phụ thuộc)'
    return 'Đạt tự động' if x.get('autoPassed') else 'Chưa đạt'
def find(model,key,id=None):
    return next((x for b,x in rows if b['model']==model and b['trial']==key and (id is None or x['id']==id)),None)
def failure(x):return '; '.join(c['name'] for c in x.get('checks',[]) if not c['passed']) or x.get('error') or x.get('status') or ''
notes=[]
for b,x in rows:
    if 'ghế đôi' in (x.get('answer') or '').lower() and x['id'] in ('G','V1'):
        notes.append(f'{labels[b["model"]]}, {b["trial"]}/{x["id"]}: gọi hai ghế thường liền nhau là “ghế đôi”. Trạng thái ghế có thể đúng nhưng cách gọi dễ gây nhầm với hạng ghế đôi của rạp. Giữ nguyên điểm tự động; ghi nhận riêng khi đọc lời đáp.')

add('MiMi hiểu yêu cầu và cập nhật màn hình tốt đến đâu?','title')
add('Giữ nguyên MiMi, thay Flash bằng Pro','h')
add('Kết quả lượt mới - 02/12/2026 | Không gộp điểm với lượt cũ.','small')
table(['Điều đã đo','Flash','Pro'],[
 ['Nhập chữ: kết quả cuối đạt mọi tiêu chí',score(text(models[0])),score(text(models[1]))],
 ['Nhập chữ: đạt và không cần sửa lệnh bị từ chối',*[f'{sum(x.get("firstAttemptWithoutRecovery") is True for x in text(m))}/{len(text(m))}' for m in models]],
 ['Thoại tổng hợp: số lượt đạt mọi tiêu chí',score(voice(models[0])),score(voice(models[1]))],
 ['Số request API thực sự đã gọi',str(len(requests(models[0]))),str(len(requests(models[1])))],
 ['Chi phí tính bảo thủ (giá cao điểm, không cache)',money(upper(models[0])),money(upper(models[1]))]], [92,41,41])
add('Nên hiểu kết quả thế nào?','sub')
add(f'Phần nhập chữ có 4 tình huống, mỗi tình huống chạy 2 lần cho mỗi model. Flash đạt {score(text(models[0]))}; Pro đạt {score(text(models[1]))}. “Đạt” nghĩa là vượt qua các tiêu chí tự động về lời đáp và trạng thái màn hình của lượt đó, chưa phải bảo đảm mọi câu nói đều chính xác.')
add('Phần thoại chỉ gồm một cuộc trao đổi 2 lượt cho mỗi model và dùng âm thanh tổng hợp. Lượt chọn phương án phụ thuộc lượt gợi ý trước đó; không cộng vào phần nhập chữ để làm tăng cỡ mẫu.')
if any(not x.get('autoPassed') for m in models for x in voice(m)):
    add('Có lượt thoại chưa hoàn tất; chi tiết và nguyên nhân được giữ ở trang phần thoại. Vì vậy không thể diễn giải điểm nhập chữ tốt thành toàn bộ trải nghiệm giọng nói đã ổn định.')
add('Kết luận trong phạm vi phép thử','sub')
if all(all(x.get('autoPassed') for x in text(m)) and len(text(m))==8 for m in models):
    add('Cả hai model đều hoàn thành các tình huống nhập chữ đã chọn. Đây là bằng chứng rằng MiMi có thể chạy các tác vụ này với cả Flash và Pro trong cấu hình thử nghiệm. Mẫu còn nhỏ, chưa đủ kết luận hai model ngang chất lượng hoặc thay model sẽ giữ nguyên trải nghiệm trong mọi trường hợp.')
else:add('Kết quả có khác biệt giữa các lượt. Bảng chi tiết giữ lại cả ca lỗi và ca chưa hoàn tất; chưa đủ cơ sở kết luận model nào tốt hơn nói chung hoặc kiến trúc đã loại bỏ sự phụ thuộc vào model.')
add('Chi phí lượt mới','sub')
add((f'Ước tính theo lượng dùng, cache và giá ngoài cao điểm: {money(actual_est)}. ' if actual_est is not None else 'Chưa đủ dữ liệu để ước tính theo cache. ')+f'Tổng tính bảo thủ: {money(sum(upper(m) for m in models))}. Đây là tính toán từ log API và bảng giá, chưa đối soát số tiền trừ trong tài khoản.')
add('Giới hạn quan trọng: chỉ một phim, một chi nhánh và một suất ban đầu; dữ liệu API được chụp lại để hai model cùng dùng. Ngữ cảnh gửi model đã lọc theo tác vụ và output tối đa 1.024 token, là cấu hình benchmark; không phải kết quả production.','small')

page('1. Nhóm đã thử như thế nào?')
add('Câu hỏi cần trả lời','sub')
add('Khi giữ nguyên ứng dụng MiMi và thay model Flash bằng Pro, trợ lý có hiểu đúng yêu cầu, nói khớp thông tin và cập nhật đúng màn hình cinema không? Phép thử đánh giá cả model cùng cách MiMi điều phối, không tách riêng năng lực suy luận của model.')
add('Kỳ vọng cần kiểm chứng: trong phạm vi tác vụ rõ ràng, chất lượng trải nghiệm có thể được duy trì khi thay model. Đây là giả thuyết, không phải kết quả được chọn trước. Model gửi lệnh có cấu trúc; MiMi kiểm lệnh, UI tính giá/gợi ý từ dữ liệu và gửi trạng thái thực về để model trả lời. Phép thử quan sát cả chuỗi này.')
table(['Tình huống','Người dùng mong đợi'],[
 ['So sánh giá cả tuần','Nêu đúng giá thấp nhất, làm nổi bật tất cả suất đồng giá, không đổi suất đã chọn.'],
 ['Chưa nói đi mấy người','Hỏi lại số người; không tự mặc định hai người hoặc tạo nhóm ghế.'],
 ['Xin ba phương án ghế cho hai người','Hiện ba cặp ghế trống liền nhau; lời đáp khớp màn hình; chưa tự chọn ghế.'],
 ['Vừa bỏ một ghế bằng tay','Đọc đúng ghế còn lại và không chọn lại ghế đã bỏ.']], [57,117])
add('Điều kiện được giữ giống nhau','sub')
add('Cùng mã nguồn, chỉ dẫn, công cụ, câu hỏi và bản chụp dữ liệu sandbox Cinestar. Mỗi ca nhập chữ mở một phiên sạch với cùng lựa chọn ban đầu. Mỗi tình huống lặp 2 lần; model đi trước được luân phiên. Không sửa prompt sau khi xem kết quả và không chọn lại lượt đẹp hơn.')
add('Phim: MẸ MÌN: GIAO KÈO VỚI QUỶ. Rạp: Cinestar Quốc Thanh (TP.HCM). Suất ban đầu: 18:15 ngày 03/12/2026. Ngày trên UI cố định theo bản chụp ngày 02/12. Giá và trạng thái ghế thuộc sandbox, không phải tồn kho vận hành của rạp.')
add('Tối đa 30 request mỗi model, tối đa 3 request cho mỗi lượt thử. Một lượt có thể cần gọi model lần đầu để ra lệnh và lần sau để trả lời sau khi UI xác nhận. Request lỗi vẫn được tính. Không gọi cho đủ hạn mức khi tác vụ đã xong; không đặt trần USD cho lượt mới.')
add('Đầu vào không bị cắt ngang theo số token. Bộ thử lọc catalog về phim/rạp đang chọn, giữ dữ liệu ghế, lịch 7 ngày, suất và lựa chọn hiện tại. Cả hai model tắt thinking và nhận cùng giới hạn output 1.024 token. Cấu hình này chỉ dùng cho benchmark; phiên chạy chính vẫn dùng Flash.')
add('Điểm khác với trải nghiệm sử dụng đầy đủ','sub')
add('Bắt đầu từ cinema có sẵn lựa chọn; chưa thử tìm phim từ Home. UI, model và STT/TTS chạy thật; HTTP đối tác phát lại từ bản chụp. Không đo giữ ghế, thanh toán hoặc phát hành vé; kiểm tra giữ ghế riêng trước đó không được cộng điểm.')

page('2. Kết quả nhập chữ: xem từng lượt')
table(['Tình huống / lần','Flash','Pro'],[[s['cases'][key[0]]['name']+' / '+key[-1],status(find(models[0],key)),status(find(models[1],key))] for key in d['caseOrder']], [92,41,41])
add('Lượt nào chưa đạt?','sub')
failures=[(b,x) for b,x in rows if b['mode']=='text' and not x.get('autoPassed')]
if failures:
    for b,x in failures:add(f'{labels[b["model"]]} - {b["trial"]}: {failure(x)}','small')
else:add('Không ghi nhận lượt nhập chữ nào trượt bộ tiêu chí tự động trong lần chạy này. Điều này không thay thế việc đọc lại ý nghĩa câu trả lời.')
add('Có lệnh bị từ chối trước khi trả lời đúng','sub')
for m in models:
    guarded=[(b,x) for b,x in rows if b['model']==m and b['mode']=='text' and any(e['type']=='tool.result' and e.get('ok') is False for e in x.get('events',[]))]
    if guarded:
        add(f'{labels[m]}: '+', '.join(b['trial'] for b,x in guarded)+'. Model yêu cầu mở gợi ý ghế khi thiếu số người. UI từ chối với PARTY_SIZE_REQUIRED; model sau đó hỏi lại số ghế. Kết quả cuối đạt, nhưng lệnh ban đầu chưa đủ thông tin. Không che các lần bị từ chối này.','small')
add('Đọc lại câu trả lời, ngoài điểm tự động','sub')
if notes:
    for note in notes[:4]:add(note,'small')
else:add('Không ghi nhận riêng cách gọi “ghế đôi” trong các lượt gợi ý. Việc rà lời đáp là kiểm tra có phạm vi, không phải chấm ngữ nghĩa độc lập bởi nhiều người.')
for m in models:
    u=find(m,'U/1')
    if u:add(f'{labels[m]}, khi chưa biết số người: “{u.get("answer","")}”','small')
add('Cách chấm có giới hạn','sub')
add('Bộ chấm đối chiếu giá và ghế với dữ liệu gốc, kiểm các nút/highlight thật trên trang và trạng thái trước/sau. Một phần lời đáp được kiểm bằng từ khóa. Cách này có thể bỏ sót diễn đạt sai hoặc hiểu nhầm cách nói tương đương. Điểm tự động được giữ nguyên; nhận xét đọc lại được tách riêng, không âm thầm sửa điểm.')

page('3. Phần thoại: đánh giá riêng')
add('Cùng hai file WAV tổng hợp qua micro ảo cho mỗi model: yêu cầu ba cặp ghế, rồi chọn phương án số 2. PhoWhisper CPU nhận giọng nói; d3 local đọc câu trả lời. Đây chưa phải kiểm thử micro người thật, tiếng ồn hoặc giọng vùng miền.')
table(['Lượt thoại','Flash','Pro'],[[s['cases'][id]['name'],status(find(models[0],'voice',id)),status(find(models[1],'voice',id))] for id in ['V1','V2']], [92,41,41])
for m in models:
    add(labels[m],'sub')
    for x in voice(m):
        add(f'{x["id"]} - STT nghe được: {x.get("transcript","Chưa có transcript")}', 'small')
        answer=x.get('answer') or 'Chưa có lời đáp cuối.'
        add('MiMi trả lời'+(' (trích)' if len(answer)>195 else '')+': '+answer[:195]+('…' if len(answer)>195 else ''),'small')
        if not x.get('autoPassed'):add('Chưa đạt: '+failure(x),'small')
add('Phân biệt lỗi ở đâu','sub')
pro_v2=find(models[1],'voice','V2')
if pro_v2 and not pro_v2.get('autoPassed'):
    add('Ở Pro/V2, STT nhận đúng “chọn phương án số hai giúp mình”. Model gửi optionIndex=2 kèm seats=[F6,F7], trong khi backend chỉ nhận việc chọn phương án riêng, không kèm danh sách ghế. Cả 3 lệnh đều bị từ chối; lần gọi tiếp bị chặn bởi hạn mức 3 request/lượt, nên chưa có lời đáp cuối và ghế chưa được chọn. Không phải lỗi nhận giọng hay hết tiền.')
    add('Đây là vấn đề phối hợp model và hợp đồng công cụ: lệnh do model sinh chưa hợp lệ; quy tắc cấm kết hợp nằm trong validator nhưng mô tả/schema công cụ chưa nêu rõ ràng, và phản hồi lỗi chỉ báo INVALID_TOOL_ARGUMENTS. Cần làm hợp đồng và phản hồi lỗi rõ hơn. Lượt đo này chưa sửa hoặc chạy lại để thay điểm.','small')
add('Bản đầy đủ lời đáp nằm trong CSV đi kèm. Một ca thoại lỗi chưa đủ xếp hạng model. V2 phụ thuộc phương án của V1, không phải một phép thử độc lập.','small')

page('4. Chi phí và những điều còn chưa biết')
table(['Khoản đo','Flash','Pro'],[
 ['Request có ghi log',str(len(requests(models[0]))),str(len(requests(models[1])))],
 ['Input token (đơn vị văn bản API tính phí)',str(sum(x.get('usage',{}).get('prompt_tokens',0) for x in requests(models[0]))),str(sum(x.get('usage',{}).get('prompt_tokens',0) for x in requests(models[1])))],
 ['Output token',str(sum(x.get('usage',{}).get('completion_tokens',0) for x in requests(models[0]))),str(sum(x.get('usage',{}).get('completion_tokens',0) for x in requests(models[1])))],
 ['Ước tính theo cache + ngoài cao điểm',*[money(sum(estimated(x) or 0 for x in requests(m))) for m in models]],
 ['Tính bảo thủ theo giá cao điểm, không cache',*[money(upper(m)) for m in models]]], [92,41,41])
add('Vì sao có hai con số chi phí?','sub')
add('API báo lượng văn bản đầu vào, đầu ra và phần đầu vào được tái dùng (cache). Lượt này chạy sau 10:00 UTC, thuộc ngoài cao điểm theo bảng giá được kiểm tra ngày 02/12/2026. Ước tính theo cache dùng các số đó; con số bảo thủ giả sử toàn bộ đầu vào không có cache và tính giá cao điểm. Cả hai đều chưa phải hóa đơn đối soát. STT/TTS chạy local, không cộng phí API âm thanh; chưa quy đổi điện và phần cứng.')
add('Nguồn giá: https://api-docs.deepseek.com/quick_start/pricing/','small')
add('Không kết luận vượt quá dữ liệu','sub')
add('Hai lần lặp mỗi tình huống là quan sát ban đầu, chưa đủ độ tin cậy thống kê. Chưa thử nhiều phim/rạp, mất mạng, nhiều người đồng thời, micro thật hoặc production. Chưa chạy phép thử bỏ bớt lớp điều phối để xác định phần đóng góp của kiến trúc; không thể lấy điểm này để chứng minh model không còn quan trọng.')
add('Độ trễ được lưu trong log nhưng không dùng xếp hạng tốc độ. Thời gian gồm phát sinh âm thanh local, có ảnh hưởng khởi động và cache; model đi trước được luân phiên nhưng không khử hết các yếu tố này. Thời gian kết thúc lượt ở server không đồng nghĩa người dùng đã nghe xong toàn bộ âm thanh.')
add('Hồ sơ để kiểm tra lại','sub')
add('Giữ khai báo trước khi chạy, bản chụp API và mã băm, log từng request, sự kiện UI/STT/TTS, câu trả lời và bảng điểm từng tiêu chí. Không bỏ request lỗi, không trộn lượt cũ vào mẫu mới. File CSV đi kèm chứa mọi lượt, câu hỏi, câu trả lời và tiêu chí chưa đạt. Mã nguồn được kiểm lại với bản manifest trước khi xuất báo cáo. Không đưa API key hoặc token điều khiển vào tài liệu.')
incomplete=[b for b in r['blocks'] if b.get('error')]
if incomplete:add('Lỗi khởi tạo được giữ lại: '+'; '.join(f'{b["model"]}/{b["trial"]}: {b["error"]}' for b in incomplete),'small')
add(f'Bản chụp SHA-256: {d["snapshotSha256"][:24]}… | Khai báo: {d["declaredAtUtc"]}','small')

def footer(canvas,doc):
    canvas.setFont('Arial',8);canvas.setFillColor(colors.HexColor('#80688c'))
    canvas.drawString(18*mm,13*mm,'MiMi | Benchmark cinema - lượt mới | 02/12/2026')
    canvas.drawRightString(192*mm,13*mm,str(doc.page))
pdf=OUT/'MiMi-benchmark-Flash-Pro-luot-moi-2026-12-02.pdf'
SimpleDocTemplate(str(pdf),pagesize=A4,rightMargin=18*mm,leftMargin=18*mm,topMargin=18*mm,bottomMargin=22*mm,title='MiMi - So sánh Flash và Pro trên cinema',author='Nhóm MiMi').build(story,onFirstPage=footer,onLaterPages=footer)
csvpath=OUT/'MiMi-benchmark-ket-qua-tung-luot-2026-12-02.csv'
with csvpath.open('w',encoding='utf-8-sig',newline='') as file:
    writer=csv.writer(file);writer.writerow(['Model','Cách nhập','Tình huống/lần','Câu hỏi','STT nghe được','MiMi trả lời','Điểm tự động','Tiêu chí chưa đạt','Lệnh bị từ chối','Số request','Chi phí bảo thủ USD'])
    for b,x in rows:
        calls=[z for z in requests(b['model']) if z['case']==f'{b["mode"]}/{b["trial"]}/{x["id"]}']
        rejected=sum(e['type']=='tool.result' and e.get('ok') is False for e in x.get('events',[]))
        writer.writerow([labels[b['model']],b['mode'],b['trial']+'/'+x['id'],x.get('prompt',''),x.get('transcript',''),x.get('answer',''),status(x),failure(x),rejected,len(calls),sum(z['costUpperUsd'] for z in calls)])
summary={'text':{labels[m]:score(text(m)) for m in models},'voice':{labels[m]:score(voice(m)) for m in models},'requestCounts':{labels[m]:len(requests(m)) for m in models},'estimatedUsd':actual_est,'upperUsd':sum(upper(m) for m in models),'semanticReviewNotes':notes}
(DATA/'report-summary.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(summary,ensure_ascii=False,indent=2));print(pdf);print(csvpath)

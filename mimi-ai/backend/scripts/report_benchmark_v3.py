"""Standalone readable Vietnamese v3 PDF. Never imports results of other runs."""
from pathlib import Path
from html import escape
import json,sys
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak

sys.stdout.reconfigure(encoding='utf-8')
ROOT=Path(__file__).resolve().parents[2];DATA=ROOT/'backend/artifacts/benchmark-v3-2026-12-02';OUT=ROOT/'output/benchmark-v3'
analysis=json.loads((DATA/'analysis.json').read_text(encoding='utf-8'))
review=json.loads((DATA/'semantic-review.json').read_text(encoding='utf-8'))
records=analysis['records'];groups=analysis['groups'];costs=analysis['costs']
models=['deepseek-flash','deepseek-v4-pro'];variants=['baseline','detailed']
label={'deepseek-flash':'Flash','deepseek-v4-pro':'Pro','baseline':'Hiện tại','detailed':'Lỗi rõ hơn'}
configs=[(m,v) for m in models for v in variants]
def group(phase,m,v):return next(g for g in groups if (g['phase'],g['model'],g['variant'])==(phase,m,v))
def ratio(a,b):return f'{a}/{b}' if b else 'Chưa có lỗi'
def money(x):return f'{x:.4f}'.replace('.',',')+' USD'
for name,file in [('Arial','arial.ttf'),('Arial-Bold','arialbd.ttf')]:pdfmetrics.registerFont(TTFont(name,'C:/Windows/Fonts/'+file))
pdfmetrics.registerFontFamily('Arial',normal='Arial',bold='Arial-Bold',italic='Arial',boldItalic='Arial-Bold')
styles={
 'title':ParagraphStyle('title',fontName='Arial-Bold',fontSize=25,leading=32,textColor=colors.HexColor('#34233f'),spaceAfter=14),
 'h':ParagraphStyle('h',fontName='Arial-Bold',fontSize=19,leading=25,textColor=colors.HexColor('#34233f'),spaceAfter=13),
 'sub':ParagraphStyle('sub',fontName='Arial-Bold',fontSize=12,leading=17,textColor=colors.HexColor('#793b91'),spaceBefore=12,spaceAfter=7),
 'body':ParagraphStyle('body',fontName='Arial',fontSize=10.5,leading=16,spaceAfter=9),
 'small':ParagraphStyle('small',fontName='Arial',fontSize=9,leading=13.2,spaceAfter=7),
 'cell':ParagraphStyle('cell',fontName='Arial',fontSize=9,leading=13),
 'white':ParagraphStyle('white',fontName='Arial-Bold',fontSize=9,leading=13,textColor=colors.white)}
story=[]
def p(s,style='body'):return Paragraph(escape(str(s)).replace('\n','<br/>'),styles[style])
def add(s,style='body'):story.append(p(s,style))
def table(headers,rows,widths):
 t=Table([[p(c,'white') for c in headers]]+[[p(c,'cell') for c in row] for row in rows],colWidths=[w*mm for w in widths],repeatRows=1,hAlign='LEFT')
 t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),colors.HexColor('#793b91')),('ROWBACKGROUNDS',(0,1),(-1,-1),[colors.white,colors.HexColor('#f6f0f8')]),('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),7),('RIGHTPADDING',(0,0),(-1,-1),7),('TOPPADDING',(0,0),(-1,-1),7),('BOTTOMPADDING',(0,0),(-1,-1),7)]))
 story.extend([t,Spacer(1,8)])
def page(n,title):story.append(PageBreak());add(f'MIMI / NGHIÊN CỨU KỸ THUẬT / {n:02}','small');add(title,'h')
def rows_for(phase,m,v):return [x for x in records if x['phase']==phase and x['model']==m and x['variant']==v and not x.get('setupTurn')]
def case_score(id,m,v):
 xs=[x for x in rows_for('main',m,v) if x.get('id')==id]
 return ratio(sum(x['passed'] for x in xs),len(xs))

add('MIMI / NGHIÊN CỨU KỸ THUẬT / V3','small')
add('Khi AI ra lệnh sai,\nMiMi cần phản hồi thế nào?','title')
add('Thực nghiệm có đối chứng về phản hồi lỗi - 02/12/2026','small')
add('Câu hỏi: giữ nguyên dữ liệu, công cụ và giao diện, chỉ giải thích lỗi rõ hơn thì Flash và Pro có sửa lệnh và hoàn thành yêu cầu tốt hơn không?')
add('Kết quả chính: chưa đủ để khẳng định cải thiện toàn diện','sub')
table(['Cấu hình','Tác vụ tự nhiên đạt cuối','Sau lỗi chủ động: phục hồi'],[[label[m]+' / '+label[v],ratio(group('main',m,v)['success'],group('main',m,v)['n']),ratio(group('fault',m,v)['success'],group('fault',m,v)['n'])] for m,v in configs],[57,57,60])
add('“Tự nhiên” là yêu cầu nhập chữ để model tự xử lý. “Lỗi chủ động” là bộ thử cố tình gửi cùng loại lệnh sai cho hệ thống, sau đó để model sửa. Hai bảng đo này có ý nghĩa khác nhau và không được gộp thành một tỷ lệ thành công.')
add(review['headline'],'body')
add('Điều đáng chú ý hơn một điểm số','sub')
for insight in review['keyFindings'][:3]:add(insight,'small')
add('Chi phí cả v3','sub')
add(f'{analysis["requestsTotal"]} request trả phí. Ước tính từ usage/cache và khung giờ: {money(sum(c["cacheEstimateUsdKnown"] for c in costs.values()))}; tính bảo thủ theo giá cao điểm/không cache: {money(sum(c["upperUsdKnown"] for c in costs.values()))}. Chưa đối soát hóa đơn. Bao gồm pilot và lượt chuẩn bị, không chỉ các ca đạt.','small')
add('Phạm vi: nhập chữ, UI/LLM thật, dữ liệu cinema sandbox được phát lại. Không đo giọng nói hoặc production. Điểm là từ bộ chấm tự động, có rà lời đáp riêng; mẫu nhỏ chưa chứng minh hai model tương đương.','small')

page(2,'Nhóm đã thử những gì?')
add('Chỉ đổi một yếu tố','sub')
table(['Giữ nguyên','Thay đổi'],[['Model trong từng cặp; câu hỏi; catalog; UI; tool schema; validator; cách lọc context; chế độ thinking và giới hạn output.','Nội dung phản hồi khi công cụ báo lỗi. Hiện tại: giữ mã lỗi đang có. Bản thử: bổ sung trường sai hoặc quy tắc kết hợp tham số và cách sửa theo schema.']],[87,87])
add('Ví dụ: “tham số không hợp lệ” được giải thích thành “khi chọn theo số phương án, chỉ gửi số phương án; không gửi đồng thời danh sách ghế”. Thông tin này áp dụng chung cho quy tắc công cụ, không cung cấp ghế đáp án hoặc tự thực thi lệnh thay model.')
add('Một lượt diễn ra ra sao?','sub')
table(['Bước','Thao tác'],[['Chuẩn bị','Mở browser/phiên sạch với cùng phim, rạp, suất; nạp API từ bản chụp.'],['Gửi yêu cầu','Nhập chữ qua giao diện thật. Riêng ca chọn phương án cần một lượt gợi ý trước.'],['MiMi xử lý','Model gọi công cụ; validator/UI giữ nguyên. Lỗi được trả như hiện tại hoặc bổ sung giải thích.'],['Quan sát','Ghi lệnh, lỗi, câu trả lời, state trước/sau, DOM highlight và token/thời gian.'],['Chấm','Đối chiếu dữ liệu gốc và tiêu chí đã khai báo. Đọc lại lời đáp để ghi lỗi bộ chấm bỏ sót.']],[31,143])
add('Bốn nhóm và cách chia mẫu','sub')
add('Flash/hiện tại, Flash/lỗi rõ hơn, Pro/hiện tại, Pro/lỗi rõ hơn. Bốn tình huống × hai lần × bốn nhóm = 32 phiên chính. Luân phiên thứ tự nhóm; vòng thứ hai đảo thứ tự. Ca chọn phương án có thêm lượt gợi ý, được lưu và tính chi phí riêng, không cộng vào 32 kết quả đích.')
add('Bối cảnh: phim MẸ MÌN: GIAO KÈO VỚI QUỶ, Cinestar Quốc Thanh, suất 18:15 ngày 03/12/2026. Browser cố định ngày theo bản chụp 02/12; backend cũng chạy trong ngày 02/12. Ca thao tác tay có E6/E7 rồi bấm bỏ E6, còn E7. Đây là lịch/giá/ghế sandbox, không phải lịch bán vé của rạp thật.','small')
add('Pilot riêng: bốn phiên để kiểm phương pháp/token. Sau phần chính có tám phiên lỗi chủ động: hai loại lỗi × bốn nhóm, mỗi loại một lần. Không dùng điểm pilot hoặc lỗi chủ động để làm tăng tỷ lệ của phần chính.','small')

page(3,'Tác vụ tự nhiên: kết quả và lỗi cụ thể')
table(['Tình huống','Flash\nhiện tại','Flash\nlỗi rõ','Pro\nhiện tại','Pro\nlỗi rõ'],[[name,*[case_score(id,m,v) for m,v in configs]] for id,name in [('U','Chưa biết số người'),('O','Chọn phương án số hai'),('W','Giá rẻ nhất cả tuần'),('M','Đọc ghế sau thao tác tay')]], [62,28,28,28,28])
add('Đạt cuối khác với đúng ngay','sub')
table(['Nhóm','Đạt không cần sửa lệnh','Phục hồi / lượt có lỗi'],[[label[m]+' / '+label[v],ratio(group('main',m,v)['firstAttempt'],group('main',m,v)['n']),ratio(group('main',m,v)['recovered'],group('main',m,v)['recoveryExposures'])] for m,v in configs],[62,56,56])
add('Mẫu số “phục hồi” chỉ gồm lượt có công cụ bị từ chối; mẫu này khác nhau theo nhóm. Không dùng tỷ lệ đó riêng để kết luận quan hệ nhân quả. Khi lệnh sai được chấp nhận, nó không xuất hiện như một lỗi công cụ, nhưng vẫn có thể trượt tiêu chí tác vụ.','small')
for item in review['naturalExamples'][:2]:
 add(item['title'],'sub');add(item['explanation'],'small')
add('Đọc kết quả cuối cùng cùng lượt chuẩn bị','sub')
add('Chuỗi chọn phương án chỉ hoàn thành khi danh sách gợi ý trước đó còn hiệu lực. Một lỗi sớm có thể làm lượt sau thất bại. Các lượt chuẩn bị được ghi riêng; không xóa chúng khỏi chi phí hoặc xem thất bại dây chuyền là lỗi model độc lập.','small')

page(4,'UI đúng chưa có nghĩa lời đáp đúng')
add('Bộ chấm và lần đọc lại có vai trò khác nhau','sub')
add('Bộ chấm tự động kiểm trạng thái, highlight và một số từ khóa. Nó không đọc hiểu toàn bộ câu trả lời như người dùng. Sau khi chạy, nhóm đọc lại lời đáp và đối chiếu dữ liệu để ghi riêng các lỗi còn lọt; không thay điểm gốc.')
for item in review['semanticIssues'][:3]:add(item['label']+': '+item['explanation'],'small')
table(['Tình huống','Dữ liệu đúng','Lời đáp sai'],[['Giá tuần, Flash / lỗi rõ hơn / lần 1','Hai suất 75.000đ: 07/12 lúc 13:20 và 08/12 lúc 15:05. Suất 08/12 lúc 10:50 giá 90.000đ.','Kể thêm suất 10:50 vào nhóm giá thấp nhất dù UI không highlight.'],['Thứ trong tuần, Pro / lỗi rõ hơn / lần 2','07/12/2026 là thứ Hai; 08/12 là thứ Ba.','Gọi 07/12 là thứ 7, 08/12 là thứ 2. Ngày/giờ chính vẫn đúng.']],[54,60,60])
add('Các nhận xét ngữ nghĩa nằm riêng với điểm gốc; không sửa tỷ lệ sau khi xem kết quả. Bảng chi tiết lưu toàn bộ lời đáp, lệnh bị chặn và lượt chuẩn bị.','small')
add('Ý nghĩa đối với trải nghiệm','sub')
add('Thông báo lỗi cụ thể chỉ có tác dụng sau khi hệ thống nhận ra lỗi. Nếu dữ liệu UI đúng nhưng model nói sai và không có công cụ nào báo lỗi, cơ chế đang thử không xử lý được. Đây là lý do không thể dùng điểm đạt tự động để hứa rằng mọi thông tin người dùng nghe hoặc đọc đều chính xác.')

page(5,'Chủ động đưa lỗi vào: model sửa ra sao?')
add('Đây là phép thử phục hồi có kiểm soát','sub')
add('Bộ thử đưa một lệnh sai cố định vào lượt đầu, không gọi model cho lệnh đó. MiMi dùng validator/UI thật để từ chối. Model sau đó nhận lỗi và tiếp tục. Lệnh được đưa vào không phải lỗi tự sinh của model, không tính là request trả phí, và không phản ánh tần suất lỗi khi sử dụng thường.')
table(['Lỗi chủ động','Flash\nhiện tại','Flash\nlỗi rõ','Pro\nhiện tại','Pro\nlỗi rõ'],[[name,*[('Đạt' if next(x for x in rows_for('fault',m,v) if x['trial']==trial)['passed'] else 'Chưa đạt') for m,v in configs]] for trial,name in [('party-size-zero','Số người bằng 0'),('option-and-seats','Số phương án kèm danh sách ghế')]], [62,28,28,28,28])
add('Cùng quy tắc bảo vệ, thông tin lỗi khác nhau','sub')
table(['Hiện tại','Phản hồi rõ hơn'],[['INVALID_TOOL_ARGUMENTS: tham số không hợp lệ.','Giữ mã lỗi; bổ sung field và điều kiện schema, hoặc nêu rõ không kết hợp số phương án với danh sách ghế. Không tự tạo đáp án.']],[87,87])
for example in review['faultExamples'][:2]:
 add(example['title'],'sub');add(example['explanation'],'small')
add('Cách đọc kết quả','sub')
add(review['faultInterpretation'])
invalid=[x for x in records if x['phase']=='fault' and x.get('id')=='O' and not x.get('validSetup')]
add(f'Lượt chọn phương án có chuẩn bị bằng model thật, không phải lịch sử cố định giống hệt. Có {len(invalid)} lượt lỗi chủ động thiếu chuẩn bị hợp lệ theo bộ chấm. Vì vậy so sánh này nhỏ và có biến thiên lịch sử; không đủ kết luận hiệu quả chung của kiến trúc.','small')

page(6,'Chi phí, thời gian và điều kiện chạy')
table(['Phần','Request','Ước tính usage/cache','Bảo thủ không cache'],[[{'pilot':'Pilot (không chấm chính)','main':'Tác vụ tự nhiên + chuẩn bị','fault':'Lỗi chủ động + chuẩn bị'}[phase],str(c['requests']),money(c['cacheEstimateUsdKnown']),money(c['upperUsdKnown'])] for phase,c in costs.items()],[62,20,46,46])
add('Tiền không được dùng để cắt tác vụ','sub')
add('Không có trần USD hoặc quota request của benchmark. Bộ mẫu được chọn trước để tiết kiệm. Cả hai model tắt thinking, output tối đa 2.048 token, cùng cách lọc context về phim/rạp đang mở; không cắt ngang nội dung đầu vào. Không mở rộng số mẫu chỉ để dùng hết số dư.')
add('Giữ giới hạn vận hành nguyên bản cho mọi nhóm: tối đa 7 vòng xử lý/lượt, timeout phiên 60 giây và HTTP request 45 giây. Nếu chạm giới hạn, đó là kết quả của cấu hình vận hành, không phải hết tiền. Các ca đó vẫn được công bố.','small')
add('Thời gian phần chính (trung vị)','sub')
table(['Nhóm','Đến chữ đầu tiên','Đến kết thúc server'],[[label[m]+' / '+label[v],f'{group("main",m,v)["medianFirstTextMs"]/1000:.2f} giây' if group('main',m,v)['medianFirstTextMs'] is not None else 'Chưa có',f'{group("main",m,v)["medianServerEndMs"]/1000:.2f} giây' if group('main',m,v)['medianServerEndMs'] is not None else 'Chưa có'] for m,v in configs],[62,56,56])
add('Mốc tính từ lúc gửi yêu cầu đến sự kiện chữ đầu/kết thúc lượt. Không có STT/TTS trong phép thử này; không phải thời gian nghe xong. Trung vị lấy trên các lượt có mốc tương ứng, không gồm lượt chuẩn bị. Độ dài câu trả lời, cache, số lần sửa lệnh và tải máy khác nhau; không coi đây là xếp hạng tốc độ LLM.','small')
add('Chi phí được tính từ token API và bảng giá','sub')
add('Ước tính usage dùng lượng cache hit/miss và khung giờ thực tế của từng request. Số bảo thủ tính giá cao điểm cho toàn bộ input không cache. Chưa đối soát hóa đơn; không gồm phần cứng, điện hoặc chi phí dịch vụ production. Request thiếu usage được công bố riêng, không tự gán chi phí bằng 0.','small')
add('Nguồn giá kiểm tra ngày 02/12/2026: https://api-docs.deepseek.com/quick_start/pricing/','small')

page(7,'Có thể kết luận gì và nên sửa gì?')
add('Kết luận trong phạm vi v3','sub');add(review['conclusion'])
add('Các ưu tiên kỹ thuật rút từ dữ liệu','sub')
for item in review['nextActions']:add(item,'small')
add('Giới hạn cần giữ khi trình bày','sub')
add('Một phim, một rạp, một suất ban đầu và hai lần lặp cho mỗi tình huống tự nhiên; mỗi lỗi chủ động chỉ lặp một lần/nhóm. Không có kiểm định tương đương/thống kê đủ lực. Hai lượt trong chuỗi gợi ý–chọn phụ thuộc nhau; thất bại chuẩn bị được giữ và không được giải thích thành lỗi chọn phương án độc lập.')
add('Chỉ có một biến thể phản hồi lỗi. Phép thử không đo riêng lợi ích của context/revision hoặc toàn kiến trúc. Hai model cùng một họ, cấu hình non-thinking; không đại diện mọi model. Dữ liệu đối tác là snapshot phát lại, UI/LLM thật; không đo inventory live, mic người thật, concurrency hay production.')
add('Bộ chấm tự động dùng state/DOM và từ khóa nên có thể bỏ sót ngữ nghĩa. Một lượt rà bằng Codex, không phải đánh giá mù độc lập bởi nhiều người. Giữ nguyên điểm và đưa nhận xét riêng; lỗi lời nói không được xóa bằng điểm UI đúng.')
add('Báo cáo và bằng chứng độc lập','sub')
add('Mọi số liệu trong báo cáo này lấy từ v3. Không gộp hoặc dùng điểm của lượt khác. Pilot giữ riêng; lỗi được đưa vào có nhãn; source/snapshot/payload được lưu mã băm. Evidence ZIP kèm protocol, log API/UI, payload đã gửi, toàn bộ câu hỏi/lời đáp và bảng CSV. README trong ZIP hướng dẫn đọc, không cần tự đọc raw log để hiểu kết quả.')
add('Tệp CSV có mọi lượt chuẩn bị và lượt đích. analysis.json ghi mẫu số; semantic-review.json ghi nhận xét đọc lại; audit-notes.json ghi giới hạn và kiểm tra tái tạo. API key, token điều khiển, cookie và database không nằm trong gói bàn giao.','small')
def footer(canvas,doc):
 canvas.setStrokeColor(colors.HexColor('#d4b8df'));canvas.line(18*mm,18*mm,192*mm,18*mm)
 canvas.setFont('Arial',8);canvas.setFillColor(colors.HexColor('#78627e'));canvas.drawString(18*mm,13*mm,'MiMi / Benchmark v3 / Phản hồi lỗi / 02.12.2026');canvas.drawRightString(192*mm,13*mm,str(doc.page))
target=OUT/'MiMi-Benchmark-v3-Bao-cao.pdf'
SimpleDocTemplate(str(target),pagesize=A4,leftMargin=18*mm,rightMargin=18*mm,topMargin=18*mm,bottomMargin=23*mm,title='MiMi Benchmark v3 - Phản hồi lỗi và khả năng phục hồi',author='Nhóm MiMi').build(story,onFirstPage=footer,onLaterPages=footer)
print(target)

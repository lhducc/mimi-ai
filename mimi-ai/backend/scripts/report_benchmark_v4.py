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
ROOT=Path(__file__).resolve().parents[2];DATA=ROOT/'backend/artifacts/benchmark-v4-2026-12-02';OUT=ROOT/'output/benchmark-v4'
analysis=json.loads((DATA/'analysis.json').read_text(encoding='utf-8'))
review=json.loads((DATA/'semantic-review.json').read_text(encoding='utf-8'))
assert all(analysis['phaseComplete'].values()) and len(analysis['phaseComplete'])==3
assert all(not x['grade']['needsReview'] for x in analysis['records'])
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
 return ratio(sum(x['grade']['taskPassed'] is True for x in xs),len(xs))


add('MIMI / BENCHMARK CINEMA / V4','small')
add('MiMi hiểu đúng yêu cầu,\nvà làm đúng trên màn hình chưa?','title')
add('Báo cáo độc lập - 02/12/2026','small')
add(review['headline'],'body')
add('Kết quả chính: chỉ các tác vụ có gọi model','sub')
table(['Cấu hình','UI đúng','Lời đáp đúng','Giữ lựa chọn','Đạt tác vụ'],[[label[m]+' / '+label[v],ratio(group('main',m,v)['uiPassed'],group('main',m,v)['modelTasks']),ratio(group('main',m,v)['answerPassed'],group('main',m,v)['modelTasks']),ratio(group('main',m,v)['preserved'],group('main',m,v)['modelTasks']),ratio(group('main',m,v)['success'],group('main',m,v)['modelTasks'])] for m,v in configs],[54,27,30,33,30])
add('Một tác vụ chỉ đạt khi UI đúng, lời đáp đúng, không tự đổi lựa chọn cần giữ và phiên kết thúc không lỗi. Các cột không được cộng thành một điểm tổng. “UI đúng” vẫn có thể đi cùng lời nói sai; đây là lý do báo cáo tách riêng hai phần.')
add('Câu hỏi chưa biết đi mấy người được hệ thống hỏi lại mà không gọi model. Bốn lượt đích loại này được kiểm riêng và không tính vào mẫu số so Flash/Pro. Các lượt hỏi lại nằm trong chuỗi chuẩn bị cũng được lưu đầy đủ.','small')
add(review['recommendation'],'body')
page(2,'Chúng tôi đã thử những gì?')
add('Flash và Pro dùng cùng bộ dữ liệu cinema, cùng công cụ, UI và các lớp bảo vệ. Mỗi model có hai cấu hình: phản hồi lỗi hiện tại, hoặc bổ sung giải thích cụ thể khi công cụ từ chối lệnh. Thinking tắt ở cả bốn nhóm.')
table(['Tình huống','Điều cần làm đúng'],[
 ['Chưa biết số người','Hỏi lại; chưa tự tạo cặp ghế.'],
 ['Người dùng trả lời ba người','Tạo phương án ba ghế liền nhau; chưa tự chọn.'],
 ['Chọn phương án số 2','Dùng đúng danh sách đang có và đúng mã ghế.'],
 ['Hỏi giá trong tuần','Nêu đúng mọi suất rẻ nhất, highlight đúng, giữ suất cũ.'],
 ['Bỏ một ghế bằng tay','Đọc đúng ghế còn lại; không ghi đè thao tác tay.'],
 ['Chỉ rảnh sau 17 giờ','Hiện lọc lịch sau 17 giờ, chưa tự đổi suất.'],
 ['Đổi ngày, rồi nhắc phương án cũ','Bỏ hiệu lực phương án cũ; hỏi lại trước khi chọn.']],[63,111])
add('Phần chính có 36 phiên đích: bảy tình huống cho bốn nhóm; riêng hỏi giá và chọn phương án được lặp thêm một lần. Có 20 lượt chuẩn bị trong các chuỗi, không bị giấu hoặc miễn chi phí. Mỗi nhóm chỉ có tám tác vụ đích gọi model: mẫu nhỏ, các tình huống có số lần lặp khác nhau, chưa đủ để xếp hạng ổn định.')
add('Thử bằng nhập chữ trong Chrome thật, kiểm bộ điều phối, trạng thái màn hình và xác nhận cập nhật thật. API nghiệp vụ được phát lại từ snapshot sandbox chụp ngày 02/12; hai suất rẻ nhất của phim được thử là 07/12 13:20 và 08/12 15:05, cùng giá từ 75.000 đồng. Không đo mic/STT/TTS, độ trễ giọng nói, production, giữ ghế hay thanh toán thật.','small')
page(3,'Những lỗi cần nhìn thẳng')
for example in review['examples']:
 add(example['title'],'sub');add(example['explanation'])
add('Hệ thống chặn được lời sai không có nghĩa model đã hoàn thành tác vụ','sub')
add('Các lời đáp bị chặn được lưu nguyên văn. Nếu lần trả lời tiếp theo vẫn sai, không liên quan, hoặc hết thời gian/vòng xử lý, tác vụ vẫn trượt. Báo cáo tính đủ request và chi phí đã dùng, không chạy lại để thay một kết quả xấu.')
page(4,'Thử sửa lỗi: có sai lệch ở bước chuẩn bị')
add('Lưu ý trước khi đọc bảng: tám lượt chuẩn bị đều tạo được phương án trên UI nhưng không kết thúc thành công bằng lời. Vì vậy bảng dưới chỉ mô tả kết quả ở lượt xử lý tiếp theo, không phải bằng chứng một quy trình phục hồi hoàn chỉnh đã hoạt động tốt.')
table(['Cấu hình','Phục hồi đạt','Request ở lượt sửa'],[[label[m]+' / '+label[v],ratio(group('fault',m,v)['success'],group('fault',m,v)['modelTasks']),str(group('fault',m,v)['targetRequests'])] for m,v in configs],[66,54,54])
add('Bộ thử chủ động gửi hai loại lệnh sai: số người bằng 0; và chọn phương án kèm danh sách ghế trong cùng một lệnh. Lệnh cố tình đưa vào không phải lỗi do model tự sinh, cũng không phải request trả phí. Sau khi hệ thống từ chối, model thật tiếp tục xử lý.')
add('Trước mỗi ca sửa lỗi, cùng một bước chuẩn bị cố định không gọi model tạo ba phương án cho hai người đã được xác nhận. Đây là lịch sử chuẩn bị mô phỏng có khai báo, khác với phần chính nơi model tự tạo phương án. Mã đối chiếu (hash) của dữ liệu thực gửi model trước khi thay nội dung phản hồi lỗi được so sánh, không chỉ dựa vào tên kịch bản.')
for comparison in analysis['fixedInputComparisons']:
 add(comparison['trial']+': '+str(comparison['compared'])+' đầu vào; '+('giống nhau trước biến phản hồi lỗi.' if comparison['identicalBeforeFeedback'] else 'có khác biệt đầu vào; không được quy chênh lệch riêng cho phản hồi lỗi.'),'small')
add(review['recoveryConclusion'])
add('Phần chính có chuỗi hội thoại do model sinh, nên lịch sử có thể khác nhau giữa nhóm. Không lấy chênh lệch điểm chính làm bằng chứng nhân quả rằng giải thích lỗi tốt hơn hoặc một model luôn tốt hơn.','small')
page(5,'Chi phí, giới hạn và cách kiểm tra lại')
table(['Phần','Request trả phí','Ước tính theo usage/cache','Ước tính bảo thủ'],[[{'pilot':'Chạy thử (pilot)','main':'Phần chính','fault':'Sửa lỗi chủ động'}[phase],str(costs[phase]['requests']),money(costs[phase]['cacheEstimateUsd']),money(costs[phase]['upperUsd'])] for phase in ['pilot','main','fault']]+[['Tổng',str(sum(x['requests'] for x in costs.values())),money(sum(x['cacheEstimateUsd'] for x in costs.values())),money(sum(x['upperUsd'] for x in costs.values()))]],[42,31,53,48])
add('Ước tính usage/cache dùng số token nhà cung cấp trả về, mức cache hit/miss và giờ gọi. Ước tính bảo thủ giả sử toàn bộ input không được cache, dùng giá giờ cao điểm. Cả hai đều là phép tính từ log, chưa đối soát hóa đơn/tài khoản. Pilot được tính tiền nhưng không tính vào điểm phần chính.')
add('Nguồn giá kiểm ngày 02/12/2026: https://api-docs.deepseek.com/quick_start/pricing/ . Không đặt trần tiền/request để cắt một phiên đang chạy. Output cho phép tối đa 2.048 token ở cả hai model, cao hơn mặc định production 512; vẫn giữ giới hạn vận hành bảy vòng/60 giây mỗi lượt và HTTP 45 giây. Vì thế đây là phép đo cấu hình benchmark, không đồng nhất cấu hình production.','small')
add(review['limits'],'body')
add('Người/công cụ đánh giá lời đáp: Codex đọc toàn bộ lời cuối, đối chiếu yêu cầu, UI và snapshot API. Đây không phải đánh giá mù của người chấm độc lập. Bộ kiểm tra tự động chỉ bắt một số dạng dữ kiện; review thủ công có thể còn thiếu sót. Mọi nhận xét, lời đáp và tiêu chí đều nằm trong CSV/JSON để kiểm lại.','small')
add('Bắt đầu từ README.txt trong gói minh chứng. PDF để đọc kết quả chính; CSV để xem từng lượt; evidence chứa dữ liệu, request và hash; measured-source chứa đúng mã tại thời điểm chạy. Không cần gọi API để đọc hoặc tính lại chi phí.','small')
def footer(canvas,doc):
 canvas.setFont('Arial',8);canvas.setFillColor(colors.HexColor('#796b83'));canvas.drawString(18*mm,12*mm,'MiMi | Benchmark cinema v4 | 02/12/2026');canvas.drawRightString(192*mm,12*mm,str(doc.page))
OUT.mkdir(parents=True,exist_ok=True)
file=OUT/'MiMi-Benchmark-v4-Bao-cao.pdf'
SimpleDocTemplate(str(file),pagesize=A4,rightMargin=18*mm,leftMargin=18*mm,topMargin=17*mm,bottomMargin=20*mm).build(story,onFirstPage=footer,onLaterPages=footer)
print(file)

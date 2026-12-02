"""Vietnamese audit report generated from ALL declared benchmark rows, never best-of runs."""
from collections import Counter
from datetime import datetime
from hashlib import sha256
from html import escape
import json
from pathlib import Path
import statistics

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / 'backend/artifacts/model-flexibility-2026-12-02'
OUT = ROOT / 'output/pdf'
OUT.mkdir(parents=True, exist_ok=True)
results = json.loads((DATA / 'results.json').read_text(encoding='utf-8'))
if not results.get('finishedAtUtc'):
    raise SystemExit('Do not publish unfinished measurements')
budget = json.loads((DATA / 'budget.json').read_text(encoding='utf-8'))
snapshot = json.loads((DATA / 'snapshot.json').read_text(encoding='utf-8'))
declaration = json.loads((DATA / 'declaration.json').read_text(encoding='utf-8'))
models = ['deepseek-flash', 'deepseek-v4-pro']
labels = {'deepseek-flash': 'Flash', 'deepseek-v4-pro': 'Pro'}
names = {item['id']: item['name'] for item in declaration['protocol']['textCases']}
for name, file in [('Arial', 'arial.ttf'), ('Arial-Bold', 'arialbd.ttf')]:
    pdfmetrics.registerFont(TTFont(name, 'C:/Windows/Fonts/' + file))
pdfmetrics.registerFontFamily('Arial', normal='Arial', bold='Arial-Bold', italic='Arial', boldItalic='Arial-Bold')
styles = {
    'title': ParagraphStyle('Title', fontName='Arial-Bold', fontSize=25, leading=32, textColor=colors.HexColor('#41264f'), spaceAfter=15),
    'h1': ParagraphStyle('H1', fontName='Arial-Bold', fontSize=16, leading=22, textColor=colors.HexColor('#81299d'), spaceAfter=10),
    'h2': ParagraphStyle('H2', fontName='Arial-Bold', fontSize=11.5, leading=16, spaceBefore=10, spaceAfter=5),
    'body': ParagraphStyle('Body', fontName='Arial', fontSize=10, leading=15, spaceAfter=8),
    'small': ParagraphStyle('Small', fontName='Arial', fontSize=8.4, leading=12, spaceAfter=6),
    'cell': ParagraphStyle('Cell', fontName='Arial', fontSize=8.5, leading=12),
}
story = []
def p(text, style='body'):
    return Paragraph(escape(str(text)).replace('\n', '<br/>'), styles[style])
def add(text, style='body'):
    story.append(p(text, style))
def table(headers, rows, widths):
    data = [[p(cell,'cell') for cell in row] for row in [headers, *rows]]
    t = Table(data, colWidths=[width*mm for width in widths], repeatRows=1, hAlign='LEFT')
    t.setStyle(TableStyle([
        ('BACKGROUND',(0,0),(-1,0),colors.HexColor('#f0e3f5')),
        ('ROWBACKGROUNDS',(0,1),(-1,-1),[colors.white, colors.HexColor('#faf7fc')]),
        ('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),7),
        ('RIGHTPADDING',(0,0),(-1,-1),7),('TOPPADDING',(0,0),(-1,-1),7),('BOTTOMPADDING',(0,0),(-1,-1),7),
        ('LINEBELOW',(0,0),(-1,0),0.6,colors.HexColor('#d7bce5')),
    ]))
    story.append(t); story.append(Spacer(1,9))
def errors(row):
    return [event.get('code','') for event in row.get('events',[]) if event['type']=='error']
def status(row):
    if row.get('status','').startswith('not-run') or row.get('error','').startswith('DEPENDENCY'):
        return 'Chặn phụ thuộc'
    if 'BENCHMARK_BUDGET_LIMIT' in errors(row):
        return 'Chặn ngân sách'
    if row.get('error') or errors(row):
        return 'Lỗi kỹ thuật'
    return 'Đạt tự động' if row.get('autoPassed') else 'Không đạt tiêu chí'
def requests_for(block, row):
    return [request for request in budget['requests'] if request['model']==block['model'] and request['case']==f'{block["mode"]}/{row["id"]}']
def cost(block,row):
    return sum(item['chargedUpperUsd'] for item in requests_for(block,row))
def eligible(row):
    return status(row) in ('Đạt tự động','Không đạt tiêu chí')

add('MiMi | Benchmark khả năng thay thế model', 'title')
add('Báo cáo thực nghiệm tiếng Việt - 02/12/2026', 'h1')
add('Đối tượng nghiên cứu: mức độ nhạy của trải nghiệm MiMi khi thay DeepSeek Flash bằng DeepSeek V4 Pro trên cùng kiến trúc cinema. Đây là phép thử thăm dò có ngân sách giới hạn; không phải bảng xếp hạng LLM tổng quát.')
add('Câu hỏi nghiên cứu', 'h2')
add('Khi thay LLM, MiMi có duy trì chất lượng hoàn thành tác vụ, ngữ cảnh và sự đồng bộ lời nói - công cụ - UI trong các tình huống cinema đã định nghĩa hay không?')
add('Giả thuyết và nguyên tắc công bố', 'h2')
add('Nhóm kỳ vọng kiến trúc điều phối có thể hỗ trợ trải nghiệm gần nhau giữa các model. Kỳ vọng này không được dùng để chọn bỏ ca lỗi, sửa điểm hoặc thay kết quả sau khi chạy. Mọi kết quả và ca bị chặn đều được giữ lại.')
add('Kết luận có thể bảo vệ', 'h2')
add('Lượt chạy này chưa đủ để kết luận hai model tương đương hoặc kiến trúc đã giảm phụ thuộc vào model. Có lỗi tác vụ quan sát được và độ phủ bị giới hạn bởi budget guard khi ngữ cảnh hội thoại tăng. Giá trị của phép thử là chỉ ra rõ những hành vi đạt, những giới hạn còn tồn tại và các điều kiện cần cải thiện trước lần đo kế tiếp.')
table(['Mục','Giá trị'],[
 ['Ngân sách người dùng cho phép','Tổng tối đa 1,00 USD cho cả hai model'],
 ['Mức chặn phần mềm','0,90 USD, chừa 0,10 USD dự phòng'],
 ['Chi phí tính bảo thủ',f'{budget["spentUpperUsd"]:.6f} USD; không phải số tiền hoá đơn đã đối soát'],
 ['Request trả phí thực tế',str(len(budget['requests']))],
 ['Phạm vi lên lịch','8 ca chữ + 4 ca thoại tổng hợp cho mỗi model; một lượt/ca'],
 ['Không thực hiện','Ablation, production load, độ tin cậy thống kê, tích hợp/đánh giá MoNi'],
],[52,122])

story.append(PageBreak())
add('1. Phương pháp và kiểm soát biến số','h1')
add('Cùng source manifest, prompt hệ thống, tool schema, snapshot sandbox, thời điểm UI cố định, non-thinking và output tối đa512 token/request. Lưu hash khai báo trước request đầu tiên. Mỗi block có browser/context sạch; các ca trong block có chủ ý liên tiếp để đo giữ ngữ cảnh và thay đổi trạng thái.')
add('Dữ liệu cinema được lấy từ bộ SQL dump của nhóm đang phục vụ qua API, sau đó đóng băng và phát lại cho cả backend tool và frontend. Model, bộ điều phối, action acknowledgement và render UI là thực. Vì API nghiệp vụ được phát lại từ snapshot, độ trễ này không bao gồm HTTP đối tác live; giao dịch giữ ghế được kiểm tra riêng và không tính vào điểm so sánh model.')
add('Thứ tự đã khai báo: chữ Flash -> chữ Pro -> thoại Pro -> thoại Flash. Không đảo thứ tự sau khi xem điểm. Cùng bốn WAV tiếng Việt do d3 local tổng hợp được cấp qua micro ảo cho hai model; PhoWhisper CPU và d3 TTS local là cấu hình server benchmark, tách khỏi phiên ứng dụng thường.')
add('Cách chấm','h2')
add('Bộ chấm tự động kiểm trạng thái booking, góc nhìn, phạm vi ngày, marker highlight thực trên DOM, ghế từ inventory, tool/error/recovery và một số điều kiện lời nói. Các kiểm tra lời nói là quy tắc giới hạn, không phải đánh giá ngữ nghĩa toàn diện. Không coi điểm tự động đạt là đã xác minh mọi phát ngôn đều đúng.')
add('Rà soát sau chạy không sửa điểm gốc: ở T5, regex hỏi số người còn rộng, có thể nhầm câu hỏi “chọn phương án số mấy” là đã hỏi số người vì trước đó có chữ ghế. T5 vẫn không đạt do tự suy ra hai người. Sai sót bộ chấm này được công bố, không sửa ngưỡng và chạy lại để thay kết quả.', 'small')
add('Phân loại thay vì gộp điểm','h2')
add('Đạt/không đạt chỉ dùng cho ca có lượt trả lời hoàn chỉnh không bị budget guard hay lỗi kỹ thuật cắt ngang. Chặn ngân sách, chặn phụ thuộc và lỗi kỹ thuật được thống kê riêng. Chất lượng toàn hệ thống gồm cả recovery; lần đầu không cần recovery được ghi riêng, không giấu công sức của lớp điều phối.')
table(['Ca','Nội dung và tiêu chí'],[[key,names[key]+' - '+next(case['criterion'] for case in declaration['protocol']['textCases'] if case['id']==key)] for key in names],[15,159])

story.append(PageBreak())
add('2. Kết quả tổng quan và độ phủ','h1')
summary=[]
for block in results['blocks']:
    counts=Counter(status(row) for row in block['rows'])
    evaluated=sum(eligible(row) for row in block['rows'])
    passed=counts['Đạt tự động']
    summary.append([labels[block['model']], 'Chữ' if block['mode']=='text' else 'Thoại WAV',
                    f'{passed}/{evaluated}' if evaluated else 'Chưa có ca hoàn tất',
                    str(counts['Chặn ngân sách']),str(counts['Chặn phụ thuộc']),str(counts['Lỗi kỹ thuật'])])
table(['Model','Đầu vào','Đạt/đã đánh giá','Budget','Phụ thuộc','Kỹ thuật'],summary,[22,26,45,26,29,26])
add('Không so sánh trực tiếp các tỷ lệ có mẫu số/độ phủ khác nhau. Mỗi tình huống chỉ chạy một lần; đây không phải ước lượng xác suất thành công ổn định trong production.', 'small')
add('Các ca trong block không độc lập: T6 chữ Flash dùng được phương án đã tạo sai sớm ở T5; kết quả T6 không xoá lỗi T5. Ở hai block thoại, T2 chưa chốt phim/suất nên T3/T6/T7 bị ảnh hưởng dây chuyền. Đây là kết quả chuỗi tác vụ chưa hoàn thành, không phải nhiều bằng chứng độc lập rằng LLM sai trên từng kỹ năng.', 'small')
for mode in ('text','voice'):
    pair={block['model']: {row['id']:row for row in block['rows']} for block in results['blocks'] if block['mode']==mode}
    common=[key for key in pair.get(models[0],{}) if key in pair.get(models[1],{}) and eligible(pair[models[0]][key]) and eligible(pair[models[1]][key])]
    add(('Nhập chữ' if mode=='text' else 'Thoại tổng hợp')+' - các ca cùng hoàn tất ở hai model','h2')
    if common:
        table(['Ca','Flash','Pro'],[[key,status(pair[models[0]][key]),status(pair[models[1]][key])] for key in common],[20,77,77])
    else: add('Không có cặp ca hoàn tất đủ điều kiện so sánh trong lượt này.')
add('Điểm đáng chú ý','h2')
add('Flash, T5 nhập chữ: khách chưa nói số người nhưng model đã tạo phương án hai ghế. Đây là lỗi tuân thủ ngữ cảnh/ràng buộc của hệ thống đang được kiểm tra, dù các ca giá và chọn phương án có thể đạt. Không loại ca này ra để hỗ trợ giả thuyết nghiên cứu.')
add('Pro, T2 nhập chữ: đã nhận diện đúng phim/rạp/ngày và nói đúng suất18:15, nhưng action chỉ điền phim/rạp/ngày và mở bước suất. time và sessionId trên UI còn trống. Đây là ví dụ lời nói có dữ kiện đúng nhưng tác vụ UI chưa hoàn thành, nên không tính đạt.')
add('Đây là hai quan sát của đúng một lượt chạy trong ngữ cảnh cụ thể; không suy ra Flash/Pro yếu hay mạnh hơn trên mọi tác vụ.')
add('Flash T2 đạt sau recovery: có action bị từ chối STALE_UI_CONTEXT và UNKNOWN_THEATER trước khi action cuối áp dụng đúng. Không tính lượt này là thành công ngay lần đầu. Pro T2 có lần gọi cinema_schedule trước khi đủ context bị từ chối. Các vòng này đều được giữ trong log, timing và chi phí.')

story.append(PageBreak())
add('3. Bảng đầy đủ các ca đã lên lịch','h1')
for block in results['blocks']:
    add(labels[block['model']]+' / '+('nhập chữ' if block['mode']=='text' else 'thoại tổng hợp'),'h2')
    rows=[]
    for row in block['rows']:
        spent=cost(block,row)
        failure='; '.join(item['name'] for item in row.get('checks',[]) if not item['passed'])
        if row.get('error'): failure=row['error']
        codes=errors(row)
        if codes: failure=', '.join(codes)
        latency=f'{row["completeMs"]/1000:.2f}s' if row.get('completeMs') is not None else '-'
        rows.append([row['id'],status(row),latency,f'{spent:.5f}',failure or 'Không lỗi ở tiêu chí đã kiểm'])
    table(['Ca','Kết quả','Hoàn tất','USD tối đa','Lý do/ghi chú'],rows,[12,34,22,26,80])
add('Mốc “hoàn tất” đo từ audio.start hoặc turn.text tới turn.end của server, gồm STT (nếu thoại), LLM/tool và sinh TTS; không bảo đảm đã phát hết PCM trên loa. Do đó không gọi đây là thời gian người dùng nghe xong.', 'small')

story.append(PageBreak())
add('4. Minh bạch chi phí, lỗi và độ trễ','h1')
cost_rows=[]
for model in models:
    requests=[row for row in budget['requests'] if row['model']==model]
    prompts=sum(row.get('usage',{}).get('prompt_tokens',0) for row in requests)
    outputs=sum(row.get('usage',{}).get('completion_tokens',0) for row in requests)
    cost_rows.append([labels[model],str(len(requests)),f'{prompts:,}',f'{outputs:,}',f'{sum(row["chargedUpperUsd"] for row in requests):.6f}'])
table(['Model','Requests','Input token','Output token','USD bảo thủ'],cost_rows,[24,24,43,39,44])
add('Tính tiền ở mức giá peak, input chưa cache: Flash0,30USD input/1M và1,20USD output/1M; Pro1,32USD input/1M và3,96USD output/1M. Không lấy cache hit hoặc giá off-peak để làm chi phí trông thấp hơn. Giá gốc được kiểm tra ngày02/12/2026 trên trang chính thức DeepSeek.')
add('Trước network, guard dự phòng input theo hai lần số byte UTF8 của messages/tools cộng16384 token overhead và output512 token; sau khi có usage hợp lệ mới giảm khoản dự phòng về mức bảo thủ từ usage. Request lỗi/mất usage giữ toàn bộ dự phòng. File budget được ghi trước khi gọi, không được xoá để lấy lại quota sau crash.')
add('Chặn ngân sách có thể xảy ra trước khi tổng chi phí đã tính chạm0,90USD: request kế tiếp phải có đủ dự phòng worst-case. Vì hội thoại tích luỹ nhiều context/tool result, dự phòng này tăng. Đây là giới hạn có chủ ý để giữ lời hứa không vượt1USD, không phải bằng chứng model từ chối thực hiện tác vụ.')
add('Độ trễ: chỉ mô tả, không xếp hạng','h2')
latency_rows=[]
for block in results['blocks']:
    rows=[row for row in block['rows'] if eligible(row)]
    times=[row['completeMs']/1000 for row in rows if row.get('completeMs') is not None]
    first=[row['firstTextMs']/1000 for row in rows if row.get('firstTextMs') is not None]
    latency_rows.append([labels[block['model']],block['mode'],str(len(times)),f'{statistics.median(first):.2f}s' if first else '-',f'{statistics.median(times):.2f}s' if times else '-'])
table(['Model','Đầu vào','Số mẫu','Text đầu (median)','Hoàn tất (median)'],latency_rows,[24,28,23,49,50])
add('Máy local không được cô lập tải hoàn toàn: một lượt build/check diễn ra trùng phần đầu của phép đo text Flash, ứng dụng thường có thể vẫn hoạt động. Thứ tự block cố định, model/STT/TTS có thể khác trạng thái warm/cache. Không dùng bảng này để kết luận model nào nhanh hơn, không báo p95 đại diện hoặc mức tiết kiệm production.', 'small')

story.append(PageBreak())
add('5. Diễn giải, giới hạn và hàm ý chiến lược','h1')
add('Điều được quan sát','h2')
add('Cùng lớp công cụ/UI có thể thực hiện một số tác vụ với cả hai model, nhưng việc thay model vẫn có thể thay đổi hành vi chọn tool, hoàn thành state và nhu cầu recovery. Lượt này cũng bộc lộ chi phí context tăng theo hội thoại; budget guard làm giới hạn độ phủ của so sánh.')
add('Điều chưa được chứng minh','h2')
add('Không chứng minh trải nghiệm tương đương thống kê; không chứng minh kiến trúc là nguyên nhân giảm chênh lệch; không đánh giá một model ngoài DeepSeek; không kết luận tương thích MoNi. Không đánh đồng điểm UI/text với chất lượng âm thanh người nghe. Voice là WAV tổng hợp/micro ảo; raw STT được giữ nguyên, nhưng chưa có đánh giá mù bởi người dùng hoặc mic người thật trong benchmark này.')
add('Nguồn lỗi và cách đọc an toàn','h2')
add('Ca Pro voice có thể dừng ở bước hỏi lại khi STT nghe lệch tên phim. Nếu không có lựa chọn UI thì tác vụ chưa hoàn thành, nhưng hỏi lại để tránh chọn nhầm là hành vi an toàn; không gán toàn bộ thất bại đó cho năng lực LLM. Lỗi budget, network, API, TTS, frontend hoặc orchestration được ghi theo event; nơi chưa đủ bằng chứng thì để chưa xác định, không ép về model.')
add('Quan sát cụ thể: cùng WAV T2 được chép tên phim thành “nghệ mình giao kèo với quỹ”; hai model đều hỏi xác nhận lại, nên chuỗi benchmark không có suất đã chọn để giữ ở lượt kế tiếp. Flash voice T3 vẫn nói “giữ nguyên suất đang chọn” dù state không có sessionId: đây là lỗi lời nói - trạng thái của chuỗi thực tế, cần giữ trong báo cáo thay vì chỉ nhìn giá đúng.')
add('Bước kế tiếp có giá trị','h2')
add('Thu gọn context và lịch sử tool có kiểm soát; tách thông tin tham khảo khỏi số người khách đã nói; bổ sung kiểm tra task completion trước khi trả lời; chốt benchmark mới và chạy hai model trên các ca độc lập cùng baseline, có phân bổ ngân sách đều. Nếu muốn đánh giá vai trò kiến trúc, thêm ablation sau khi đủ thời gian/tiền. Không sửa rồi trộn kết quả mới với lượt này.')
add('Hàm ý đối với hệ sinh thái MoMo','h2')
add('Định hướng là xây lớp tương tác có khả năng thích ứng với các LLM hỗ trợ hợp đồng tool/context phù hợp, không buộc một nhà cung cấp. Lượt này tạo căn cứ để bàn tiếp về khả năng thay model và các điều kiện cần cải thiện; chưa tạo căn cứ khẳng định tích hợp được AI của MoMo. “Trí thông minh của MiMi không chỉ nằm ở model, mà còn nằm ở kiến trúc điều phối” là triết lý thiết kế, chưa phải kết luận nhân quả của phép thử này.')
add('QA giữ ghế và kết nối được tách riêng','h2')
add('Cinestar live: UI giữ ghế được API độc lập thấy HELD; browser thứ hai bị409 khi tranh ghế; huỷ trả về AVAILABLE; chờ thật5 phút xác minh EXPIRED và ghế nhả. Socket live qua65 giây im lặng vẫn phản hồi trong cùng session. Các kết quả này không được cộng vào điểm Flash/Pro và không có thanh toán/phát hành vé.')

story.append(PageBreak())
add('6. Dấu vết kiểm toán và nguồn','h1')
add('Toàn bộ raw event, câu hỏi, raw transcript, câu trả lời, action, acknowledgement, context trước/sau, timing và tiêu chí tự động nằm trong gói evidence kèm báo cáo. Không chỉ lưu các ca đạt. Không ghi PCM vào event JSON; WAV đầu vào giữ riêng và có SHA256.')
files=['declaration.json','snapshot.json','source-manifest.json','results.json','budget.json']
rows=[]
for filename in files:
    source=DATA/filename
    rows.append([filename,sha256(source.read_bytes()).hexdigest()])
table(['Tệp','SHA256'],rows,[42,132])
add('Thư mục evidence: backend/artifacts/model-flexibility-2026-12-02. source-manifest.json ghi hash code frontend/backend và harness dùng cho phép đo; declaration.json ghi hash snapshot và phương pháp trước request đầu tiên. control.json chứa token điều khiển local tạm thời và bị loại khỏi gói bàn giao.', 'small')
add('Nguồn dữ liệu và giá','h2')
add('1. Snapshot catalog/suất/ghế lấy từ API Cinestar8088, CGV8089, Lotte8091, bản SQL dump của repository. Phim/rạp có nguồn công khai trong seed; lịch, giá và tồn chỗ vẫn là sandbox, không phải giao dịch rạp thật.')
story.append(Paragraph('2. <link href="https://api-docs.deepseek.com/quick_start/pricing/" color="#81299d">DeepSeek - Models &amp; Pricing</link>, kiểm tra02/12/2026; dùng giá peak/cache miss để ước tính bảo thủ.',styles['body']))
add('3. Playwright WebSocketRoute/Clock: dùng browser thật để quan sát action và cố định Date; business HTTP được phát lại snapshot đã khai báo. Kết quả không được gọi là benchmark production.', 'body')
story.append(Paragraph('<link href="https://playwright.dev/docs/api/class-websocketroute" color="#81299d">playwright.dev/docs/api/class-websocketroute</link><br/><link href="https://playwright.dev/docs/api/class-clock" color="#81299d">playwright.dev/docs/api/class-clock</link>',styles['small']))
add('Cam kết minh bạch','h2')
add('Báo cáo trình bày điều đã đo, ca không đạt và phần chưa đo; không biến kỳ vọng sản phẩm thành kết quả. Mẫu nhỏ và dữ liệu bị chặn vì ngân sách là giới hạn thật cần công bố trước BGK, không phải chi tiết được lược bỏ.')

def footer(canvas, doc):
    canvas.setFont('Arial',8)
    canvas.setFillColor(colors.HexColor('#795f88'))
    canvas.drawString(18*mm,12*mm,'MiMi | Thực nghiệm có kiểm soát ngân sách | 02/12/2026')
    canvas.drawRightString(192*mm,12*mm,str(doc.page))

destination=OUT/'MiMi-benchmark-Flash-Pro-2026-12-02.pdf'
SimpleDocTemplate(str(destination),pagesize=A4,rightMargin=18*mm,leftMargin=18*mm,topMargin=18*mm,bottomMargin=20*mm,
                  title='MiMi - Benchmark khả năng thay thế model',author='Nhóm MiMi').build(story,onFirstPage=footer,onLaterPages=footer)
print(destination)
# A compact machine-readable index is an audit aid, not a substitute for the report.
index={'classificationRules':'budget/dependency/technical separated from complete evaluable cases',
       'rows':[{'model':b['model'],'mode':b['mode'],'id':r['id'],'status':status(r),'costUpperUsd':cost(b,r)} for b in results['blocks'] for r in b['rows']]}
(DATA/'report-index.json').write_text(json.dumps(index,ensure_ascii=False,indent=2),encoding='utf-8')

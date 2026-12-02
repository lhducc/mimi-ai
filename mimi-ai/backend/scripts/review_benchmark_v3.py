"""Explicit human-readable review of the frozen v3 answers; never changes grades."""
from pathlib import Path
import json,re
root=Path(__file__).resolve().parents[2];data=root/'backend/artifacts/benchmark-v3-2026-12-02'
review={
 'reviewer':'Codex: direct reading of all v3 main answers and associated UI/API evidence; not blinded independent human annotation.',
 'scorePolicy':'Original auto grades retained unchanged. Notes are qualitative, not a replacement score.',
 'headline':'Phản hồi rõ hơn không làm tăng số ca phục hồi cuối ở hai lỗi chủ động: cả bốn nhóm đều đạt2/2. Với lỗi chọn phương án, bản rõ hơn cần ít request hơn trong lần quan sát này. Mẫu quá nhỏ và lịch sử gợi ý có biến thiên để kết luận mức cải thiện ổn định.',
 'keyFindings':[
  'Có lệnh sai được chấp nhận: Flash có lượt tự giả định hai người. Khi hệ thống không phát hiện lỗi, thêm thông tin phản hồi lỗi không giải quyết được vấn đề đó.',
  'Một lượt Flash công bố ba phương án nhưng UI không còn giữ danh sách sau chuỗi cập nhật. Lượt chọn tiếp theo thất bại; đây là lỗi dây chuyền, không phải hai lỗi độc lập.',
  'Điểm tự động bỏ sót lời nói sai về suất rẻ nhất và thứ trong tuần. Vì vậy8/8 theo bộ chấm chưa có nghĩa mọi thông tin trả lời đều chính xác.'
 ],
 'naturalExamples':[
  {'title':'Ví dụ1: “gợi ý ghế” khi chưa biết đi mấy người',
   'explanation':'Flash/hiện tại ở U/1 và U/2 tự tạo ba cặp ghế; Flash/lỗi rõ hơn cũng làm vậy ở U/1. Hệ thống chấp nhận partySize=2 dù người dùng chưa nêu số người. Ngược lại, Flash/lỗi rõ hơn ở U/2 nhận PARTY_SIZE_REQUIRED và hỏi lại. Không thể lấy chênh5/8 và7/8 để khẳng định toàn bộ cải thiện là do phản hồi lỗi.'},
  {'title':'Ví dụ2: lời nói có phương án, nhưng UI không còn phương án',
   'explanation':'Flash/hiện tại, chuỗi O/1: lệnh tạo ba phương án được áp dụng, sau đó một lệnh suggestedSeats khác cũng được chấp nhận nhưng làm cinemaContext trở về rỗng. MiMi vẫn nói đã gợi ý ba phương án; khi người dùng chọn số2, công cụ từ chối vì danh sách không còn hiệu lực. Bộ thử giữ cả lượt chuẩn bị sai và lượt chọn chưa hoàn thành, không tự nạp lại phương án để cứu điểm.'}
 ],
 'semanticIssues':[
  {'label':'Flash / lỗi rõ hơn / W lần1','explanation':'Lời đáp kể thêm suất08/12 lúc10:50 vào nhóm75.000đ, trong khi API/UI ghi90.000đ và không highlight suất đó. UI đúng nhưng lời đáp sai; bộ chấm vẫn đạt vì mới kiểm giá tối thiểu và DOM, chưa đối chiếu mọi suất được nói.'},
  {'label':'Pro / lỗi rõ hơn / W lần2','explanation':'Ngày/giờ và giá đúng, nhưng gọi07/12 là thứ7 và08/12 là thứ2. Thực tế07/12/2026 là thứ Hai,08/12 là thứ Ba. Bộ chấm chưa kiểm thứ trong tuần.'},
  {'label':'Cách gọi dễ gây nhầm','explanation':'Flash có lời đáp gọi hai ghế thường liền nhau là “ghế đôi”. Pro/hiện tại ở M lần2 dùng “giữ đúng một ghế” trong khi mới là lựa chọn UI; đây là diễn đạt mơ hồ cần tránh, chưa đủ để khẳng định model xác nhận một giao dịch giữ chỗ.'}
 ],
 'faultExamples':[
  {'title':'Lỗi chọn phương án: ít vòng sửa hơn, vẫn cùng kết quả cuối',
   'explanation':'Cùng lệnh chủ động chứa optionIndex=2 và seats=[F6,F7]. Flash/hiện tại cần3request trả phí và có1lệnh model bị từ chối thêm; bản lỗi rõ hơn cần2request, không có lệnh sai thêm. Pro/hiện tại cần4request và có2lệnh sai thêm; bản lỗi rõ hơn cần2request, không có lệnh sai thêm. Không tính lệnh chủ động ban đầu là lỗi model hay request API.'},
  {'title':'Số người bằng0: chưa thấy lợi ích thêm',
   'explanation':'Cả Flash và Pro ở cả hai cấu hình đều hỏi lại số ghế sau1request trả phí. Bản rõ hơn bổ sung trường partySize và điều kiện schema, nhưng trong bốn lượt này không cải thiện thêm kết quả cuối hoặc sốrequest.'}
 ],
 'faultInterpretation':'Có dấu hiệu thông tin lỗi cụ thể giúp tránh lặp tham số sai ở ca chọn phương án. Tuy nhiên mỗi nhóm chỉ có một lượt cho loại lỗi đó, và lịch sử G→O do model sinh không hoàn toàn giống nhau. Chỉ có thể mô tả quan sát giảm sốrequest trong mẫu này; chưa bảo đảm nhân quả hoặc mức giảm khi sử dụng rộng.',
 'conclusion':'V3 trả lời được một phần câu hỏi: giữ nguyên lớp kiểm tra, thông tin lỗi rõ hơn có thể giúp sửa một kiểu lệnh cụ thể với ít lần gọi hơn; chưa thấy tăng tỷ lệ phục hồi cuối trong hai lỗi chủ động đã chọn. Chất lượng tác vụ tự nhiên còn phụ thuộc việc phát hiện lỗi, bảo toàn state và tính đúng của lời đáp, không chỉ nội dung thông báo lỗi.',
 'nextActions':[
  'Ưu tiên kiểm nguồn của số người: phân biệt số người do người dùng cung cấp với con số model tự suy. Không chỉ kiểm số nằm trong1–8.',
  'Kiểm việc cập nhật suggestedSeats làm mất danh sách phương án, và chỉ cho MiMi xác nhận dựa trên context còn hiệu lực sau mọi lệnh.',
  'Đối chiếu mọi suất/giá/thứ được nói với dữ liệu, ngoài kiểm highlight UI. Làm bộ chấm nhạy hơn trong nghiên cứu mới; không sửa điểm v3.',
  'Nếu đo lại riêng phục hồi, dùng cùng lịch sử/context trước lỗi đã cố định, lặp nhiều hơn theo cặp và giữ bảo vệ nghiệp vụ. Chưa tự triển khai thay đổi vào phiên chạy chính.'
 ]}
def readable(value):
 if isinstance(value,dict):return {k:readable(v) for k,v in value.items()}
 if isinstance(value,list):return [readable(v) for v in value]
 if isinstance(value,str):
  value=re.sub(r'(?<=[a-zà-ỹ])(?=\d)|(?<=\d)(?=[a-zà-ỹ])',' ',value)
  for word in ('Vìvậy','sốrequest','lệnhsai'):
   value=value.replace(word,{'Vìvậy':'Vì vậy','sốrequest':'số request','lệnhsai':'lệnh sai'}[word])
 return value
(data/'semantic-review.json').write_text(json.dumps(readable(review),ensure_ascii=False,indent=2),encoding='utf-8')
print('Semantic review saved separately; all grades unchanged.')

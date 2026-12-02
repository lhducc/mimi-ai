"""Package the declared benchmark evidence using an explicit allowlist."""
import hashlib
import json
from pathlib import Path
import sys
import zipfile

sys.stdout.reconfigure(encoding='utf-8')
root = Path(__file__).resolve().parents[2]
data = root / 'backend/artifacts/model-flexibility-v2-2026-12-02'
out = root / 'output/pdf'
manifest = json.loads((data / 'source-manifest.json').read_text(encoding='utf-8'))
declaration = json.loads((data / 'declaration.json').read_text(encoding='utf-8'))
results = json.loads((data / 'results.json').read_text(encoding='utf-8'))
if not results.get('finishedAtUtc'):
    raise SystemExit('Benchmark not finished')
files = {}
for name in ('declaration.json', 'snapshot.json', 'requests.json', 'results.json',
             'report-summary.json', 'source-manifest.json', 'preflight.json'):
    files['minh-chung/' + name] = (data / name).read_bytes()
for i, digest in enumerate(declaration['voiceSha256']):
    audio = (data / f'voice-input/input-{i}.wav').read_bytes()
    if hashlib.sha256(audio).hexdigest() != digest:
        raise SystemExit('Voice input changed')
    files[f'minh-chung/voice-input/input-{i}.wav'] = audio
if hashlib.sha256(files['minh-chung/snapshot.json']).hexdigest() != declaration['snapshotSha256']:
    raise SystemExit('Snapshot changed')
for name, digest in manifest.items():
    raw = (root / name).read_bytes()
    if hashlib.sha256(raw).hexdigest() != digest:
        raise SystemExit('Measured source changed: ' + name)
    files['ma-nguon-da-do/' + name.replace('\\', '/')] = raw
for name in ('MiMi-benchmark-Flash-Pro-luot-moi-2026-12-02.pdf',
             'MiMi-benchmark-ket-qua-tung-luot-2026-12-02.csv'):
    files['bao-cao/' + name] = (out / name).read_bytes()
for name in ('report_benchmark_v2.py', 'package_benchmark_v2.py'):
    files['cong-cu-xuat-bao-cao/' + name] = (root / 'backend/scripts' / name).read_bytes()

readme = '''GÓI MINH CHỨNG BENCHMARK MiMi - LƯỢT MỚI 02/12/2026

Đọc theo thứ tự này:
1. bao-cao/*.pdf: báo cáo tiếng Việt 5 trang, kết quả chính ở trang đầu.
2. bao-cao/*.csv: toàn bộ 20 lượt, câu hỏi, transcript, lời đáp và kết quả.
3. minh-chung/: dữ liệu chi tiết khi cần đối chiếu, không cần đọc hết.

Trong minh-chung:
- declaration.json: phương pháp và tiêu chí đã khai báo trước khi gọi model.
- snapshot.json: bản chụp API cinema dùng chung cho cả hai model.
- requests.json: mọi request trả phí, token, lệnh model và chi phí ước tính.
- results.json: sự kiện UI/STT/TTS, trạng thái trước/sau và chấm từng tiêu chí.
- preflight.json: kiểm tra baseline không gọi model trả phí.
- voice-input/: hai WAV tổng hợp dùng giống nhau cho cả hai model.
- source-manifest.json: mã băm mã nguồn tại thời điểm đo.
- report-summary.json: số liệu tổng hợp và nhận xét lời đáp.

ma-nguon-da-do/: các file trong manifest, đã kiểm tra khớp từng mã băm.
Đây là mã nguồn được ghi nhận cho phép đo, không phải bộ mã nguồn sản phẩm
đầy đủ để nộp thi hoặc gói cài đặt chạy ngay. Công cụ xuất PDF/đóng gói được
đặt riêng trong cong-cu-xuat-bao-cao/, không coi là mã runtime đã đo.

Kết quả cuối nhập chữ: Flash 8/8, Pro 8/8. Thoại tổng hợp: Flash 2/2,
Pro 1/2. Flash dùng 18 request; Pro 19. Hạn mức tối đa 30/model và 3/lượt.
Lệnh bị chặn rồi sửa lại vẫn được giữ, không coi là đúng ngay từ đầu.
Lỗi Pro chọn phương án số hai được công bố; không chạy lại để thay điểm.
Không trộn số liệu với lượt benchmark cũ. Chưa phải benchmark production.

Chi phí tính từ usage và bảng giá, chưa đối soát số tiền trừ tài khoản:
khoảng 0,0451 USD theo cache/ngoài cao điểm; 0,2829 USD tính bảo thủ.
Nguồn giá: https://api-docs.deepseek.com/quick_start/pricing/

GOI-TEP-SHA256.json liệt kê mã băm từng tệp bên trong ZIP (trừ chính nó).
Có thể dùng Get-FileHash -Algorithm SHA256 sau khi giải nén để đối chiếu.
Không kèm .env, API key, token điều khiển, cookie hoặc database local.
Không tự chạy lại script --live: thao tác đó gọi API trả phí.
'''
files['README.txt'] = readme.encode('utf-8-sig')

# Check known local secrets without printing their values.
secrets = [json.loads((data / 'control.json').read_text())['token']]
for envfile in (root / '.env', root / 'backend/.env', root / 'frontend/.env.local'):
    if not envfile.exists():
        continue
    for line in envfile.read_text(encoding='utf-8').splitlines():
        key, sep, value = line.partition('=')
        if sep and any(word in key.upper() for word in ('API_KEY', 'SECRET', 'TOKEN')):
            value = value.strip().strip('\"\'')
            if len(value) >= 16:
                secrets.append(value)
for name, raw in files.items():
    if any(secret.encode() in raw for secret in secrets):
        raise SystemExit('Secret found; archive not written: ' + name)
index = {name: {'sha256': hashlib.sha256(raw).hexdigest(), 'bytes': len(raw)}
         for name, raw in sorted(files.items())}
files['GOI-TEP-SHA256.json'] = json.dumps(index, ensure_ascii=False, indent=2).encode()
target = out / 'MiMi-benchmark-minh-chung-luot-moi-2026-12-02.zip'
with zipfile.ZipFile(target, 'w', compression=zipfile.ZIP_DEFLATED) as archive:
    for name, raw in sorted(files.items()):
        archive.writestr(name, raw)
with zipfile.ZipFile(target) as archive:
    assert archive.testzip() is None
    for name, entry in index.items():
        assert hashlib.sha256(archive.read(name)).hexdigest() == entry['sha256']
print(json.dumps({'file': str(target), 'files': len(files), 'bytes': target.stat().st_size,
                  'sourceFilesVerified': len(manifest), 'archiveVerified': True}, ensure_ascii=False))

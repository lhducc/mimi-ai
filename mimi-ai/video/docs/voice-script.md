# Voice bản đã chốt

Ba master còn dùng: mimi-launch.mp3, gia-huy-requests-v2.mp3, gia-huy-launch-opening.mp3. Giữ nguyên byte của master. Opening mới do người dùng tạo qua ElevenLabs, đọc đầy đủ script ở rebuild/gia-huy-opening-reference-25s.txt; chín đoạn được căn vào hình0–28s, không đổi tốc độ/giọng. Manifest mốc và hash tại public/audio/voice/launch-v3/manifest.json.

Gia Huy requests dùng cho câu phim/rạp/suất, đổi hàng, đồng ý, xe, nước và ba callout; script cùng ranh giới trong requests/manifest.json. MiMi launch dùng introduction, invitation, signature cùng ba đoạn tách cho journey/coffee/your-way từ master gốc; prepare-voice.py ghi rõ ranh giới. Không dùng narration hướng dẫn thao tác thủ công cũ.

MiMi ở demo là PCM d3 thực nhận của các lượt chạy, không phải ElevenLabs thay lời AI. Raw transcript/reply/action/ack tại public/voice-proof/voice-*/evidence.json; EDL mô tả cắt khoảng chờ và câu cuối. Không bịa transcript hoặc xem phân tích ASR là chứng nhận nghe chính xác từng âm.

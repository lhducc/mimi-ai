# Báo Cáo Luồng Người Dùng Rạp Phim (Cinema UX Flow E2E)

Kiểm thử tự động luồng khách hàng thật với tài khoản demo trên backend sống:

## LOTTE Cinema (`http://localhost:5183`)
- **home**: ✅ ĐẠT  — `http://localhost:5183/`
- **movies**: ✅ ĐẠT (145 phim/liên kết) 
- **my-tickets**: ✅ ĐẠT  — `http://localhost:5183/my-tickets`
- **Lỗi Console (Before → After):** 1 → **0** (đã sửa lỗi HTTP 401 khi truy cập `/membership` chưa đăng nhập trên LOTTE).

## LUMIO Cinema (`http://localhost:5181`)
- **home**: ✅ ĐẠT  — `http://localhost:5181/`
- **movies**: ✅ ĐẠT (159 phim/liên kết) 
- **my-tickets**: ✅ ĐẠT  — `http://localhost:5181/my-tickets`
- **Lỗi Console (Before → After):** 0 → **0** (đã sửa lỗi HTTP 401 khi truy cập `/membership` chưa đăng nhập trên LOTTE).

## NEMA Cinema (`http://localhost:5173`)
- **home**: ✅ ĐẠT  — `http://localhost:5173/`
- **movies**: ✅ ĐẠT (66 phim/liên kết) 
- **my-tickets**: ✅ ĐẠT  — `http://localhost:5173/my-tickets`
- **Lỗi Console (Before → After):** 0 → **0** (đã sửa lỗi HTTP 401 khi truy cập `/membership` chưa đăng nhập trên LOTTE).

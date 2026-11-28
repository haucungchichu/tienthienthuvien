# Tiên Thiên Thư Viện — nguyên tắc đồng bộ đa nền tảng (1.5.34)

- Android APK là nơi quản trị danh mục công khai. Web PC / iPhone đọc cùng API và dữ liệu, không tạo bản sao quản trị độc lập. Không phát triển EXE/IPA.
- Thêm/sửa/rút nguồn, cập nhật dữ liệu từ điển công khai, bài đăng và thông báo phải dùng dữ liệu động có revision; không build lại Web vì nội dung dữ liệu. Tính năng chưa có bộ xử lý tương thích vẫn cần cập nhật mã nguồn một lần. Không tự ý sửa kho từ điển, bộ dịch, dữ liệu truyện, khóa ký hoặc Worker hiện đang chạy.
- 1.5.34 triển khai **client đọc danh mục nguồn công khai có chữ ký**. Chưa kết nối trực tiếp dữ liệu riêng, bài đăng/bình luận hay từ điển. Danh mục được kiểm tra mỗi 60 giây khi tab hiển thị và khi quay lại tab, giữ bản xác minh trước nếu kết nối lỗi; không ghi vào APK/Worker.
- Nguồn tương thích CSS HTML cùng origin, không có quy tắc VIP hoặc phân trang đặc biệt, có thể dùng bộ đọc hiện có nếu website cho phép CORS. Các nguồn khác vẫn hiển thị danh mục nhưng không tự chạy. Không thực thi script từ cấu hình. Nguồn riêng trên Web giữ riêng.
- Android 1.5.28 sử dụng /api/damdao/catalog, POST, X-Panda-Action: sync và envelope ECDSA P-256 ký payload JSON schema 1. Nguồn: Panda_Android_1.5.8/server/damdao.mjs trong repo Android, và workflow build-apk-178.yml. Hiện code Worker chỉ chấp nhận https://appassets.androidplatform.net; cấu hình pin APK được chèn khi build từ DAMDAO_CATALOG_PUBLIC_JWK. Không lấy khóa từ phản hồi chưa xác minh.

## Thiết lập một lần trước khi nghiệm thu đồng bộ danh mục

1. Đối chiếu bản Worker thực sự đang chạy với module damdao.mjs của Android. Sao lưu cấu hình và mã hiện tại. Áp dụng đoạn mở quyền **chỉ đọc catalog** ở đầu handleDamDao sau khi kiểm tra pathname, trước kiểm tra Origin hiện tại. Áp dụng cả primary và backup sau khi kiểm thử trên staging. Không thay đổi phân quyền admin, khóa ký, R2, member/me hay endpoint phát hành APK.
2. Thêm repository variable DAMDAO_CATALOG_PUBLIC_JWK trên repo website bằng đúng JWK **công khai** đang cấu hình cho APK (kty EC, crv P-256, x, y). Không đưa trường d, khóa ký riêng hoặc secret vào website. Workflow Pages chỉ xuất 4 trường công khai vào config.json. Chạy workflow một lần để website có pin; thay đổi dữ liệu catalog về sau không cần chạy workflow.
3. Kiểm tra Web đọc catalog revision hiện tại và chữ ký đúng. Trên APK đăng một nguồn thử được phép, xác nhận Web thấy revision mới; sửa rồi rút nguồn đó, xác nhận Web cập nhật và dữ liệu sách đã tải vẫn giữ. Kiểm tra APK và mirror như cũ, origin Web không thể authorize/publish/withdraw/history/rollback.
4. Kiểm tra nguồn có CORS thực tế, PC Chrome/Edge và iPhone Safari, không dùng token Drive để truy cập nguồn.

## Đoạn tích hợp đề xuất (chưa triển khai Worker)

Đặt trong handleDamDao sau dòng kiểm tra pathname bắt đầu /api/damdao/ và trước điều kiện origin APK. Sử dụng lại handler gốc để duy trì chữ ký, R2 và logic mirror:

```js
const webOrigin = 'https://haucungchichu.github.io';
if (request.headers.get('Origin') === webOrigin) {
  const headers = {
    'Access-Control-Allow-Origin': webOrigin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, X-Panda-Action',
    'Vary': 'Origin',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  };
  if (url.pathname !== '/api/damdao/catalog' || request.headers.has('Authorization'))
    return new Response('Forbidden', {status:403, headers});
  if (request.method === 'OPTIONS') {
    if (request.headers.get('Access-Control-Request-Method') !== 'POST')
      return new Response('Forbidden', {status:403, headers});
    return new Response(null,{status:204,headers});
  }
  if (request.method !== 'POST' || request.headers.get('X-Panda-Action') !== 'sync')
    return new Response('Method not allowed',{status:405,headers});
  // Only the public catalog route. No client body, token, cookies or admin actions forwarded.
  const internal = new Request(url, {
    method:'POST',
    headers:{Origin:origin,'X-Panda-Action':'sync','Content-Type':'application/json'},
    body:'{}'
  });
  const response = await handleDamDao(internal,env,verifyMember);
  return new Response(response.body,{status:response.status,
    headers:{...headers,'Content-Type':'application/json; charset=utf-8'}});
}
```

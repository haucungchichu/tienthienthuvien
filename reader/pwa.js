'use strict';
const pwaStatus=document.getElementById('pwaStatus');
if('serviceWorker' in navigator){navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'}).then(async reg=>{pwaStatus.textContent='Đã đăng ký đọc ngoại tuyến. Lưu bản đọc trước khi mất mạng; trên iPhone dùng Safari → Chia sẻ → Thêm vào màn hình chính.';await navigator.serviceWorker.ready;pwaStatus.textContent='Bộ khung ngoại tuyến đã sẵn sàng. Có thể thêm vào màn hình chính nếu trình duyệt hỗ trợ. Chỉ sách đã lưu trên máy mới đọc được khi mất mạng.';}).catch(()=>{pwaStatus.textContent='Chưa bật được PWA trên trình duyệt này. Vẫn có thể dùng Web khi có mạng.';});}
else pwaStatus.textContent='Trình duyệt chưa hỗ trợ PWA.';

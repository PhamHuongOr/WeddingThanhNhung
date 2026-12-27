# WEBSITE THIỆP CƯỚI THANH & NHUNG

## Tổng quan

- **Lễ Thành Hôn và Tiệc cưới:** 10:00 ngày **03/01/2027** tại **tư gia nhà trai**. Ảnh bìa và bộ đếm ngược dùng cùng mốc thời gian này.
- **Lễ cưới tại nhà thờ:** 19:00 ngày **20/11/2026** tại **Giáo xứ Kẻ Vang, Giáo phận Hà Tĩnh**.
- **Lễ Vu Quy:** 10:00 ngày **01/01/2027** tại **Thôn Phương Mỹ, xã Hà Linh, tỉnh Hà Tĩnh**.

Ngày âm lịch đã đối chiếu: [20/11/2026 là ngày 12/10 năm Bính Ngọ](https://amlich.vn/xem-ngay-tot-xau-20-11-2026) và [03/01/2027 là ngày 26/11 năm Bính Ngọ](https://xskt.com.vn/lich-am-van-nien/ngay/3-1-2027). Thiệp lễ cưới tháng 11, thiệp tiệc cưới và phần ảnh bìa đều ghi rõ tên năm âm lịch.

Thiệp là một trang tĩnh (`index.html`), có thể triển khai trên Vercel hoặc phục vụ bằng nginx trong Docker. Ảnh gốc nằm trong `image/`; ảnh đã tối ưu cho web nằm trong `wp-content/photos/`. Nhạc nền vẫn được lưu trên S3 (`s3.ap-southeast-1.amazonaws.com/tynab.wedding/audio/ido.mp3`).

## Các phần trên thiệp

1. **Màn hình chào:** khách chọn mở thiệp có nhạc hoặc không bật nhạc. Màn hình này chỉ xuất hiện một lần trong mỗi thẻ trình duyệt.
2. **Ảnh bìa:** tên cô dâu và chú rể viết kiểu thư pháp, kèm ngày giờ và địa điểm.
3. **Giới thiệu:** liên kết “Liên hệ” mở hộp thoại để gọi hoặc sao chép số điện thoại; “Mừng cưới” mở thông tin mừng cưới của từng người.
4. **Đếm ngược và thiệp mời:** bộ đếm dừng ở 0 lúc 10:00 ngày 03/01/2027 theo giờ Việt Nam (UTC+7). Các thiệp hiển thị ngày, giờ và địa điểm; thiệp lễ cưới tháng 11 và thiệp tiệc cưới có thêm ngày âm lịch.
5. **Địa chỉ hai bên gia đình:** có thông tin nhà trai, nhà gái và nút chỉ đường bằng Google Maps. Khi đổi địa điểm, hãy cập nhật cả mục này và thiệp liên quan.
6. **Album cưới:** 22 ảnh khác nhau, có ảnh thu nhỏ dọc và chế độ xem ảnh lớn giữ nguyên tỷ lệ.
7. **Mừng cưới:** mã QR, thông tin ngân hàng và nút sao chép số tài khoản của Nhung (Vietcombank) và Thanh (BIDV).
8. **Sổ lời chúc:** API `/api/wishes` trên Vercel lưu lời chúc công khai vào Supabase. Sổ hiển thị tối đa 200 lời chúc mới nhất, kèm thời gian theo giờ Việt Nam, mỗi trang 4 lời chúc. Dữ liệu được kiểm tra ở cả biểu mẫu lẫn máy chủ và hiển thị dưới dạng văn bản thuần.
   - 10 lời chúc minh họa, hiển thị không kèm ngày gửi và không được lưu vào Supabase.
   - Lời chúc cũ từng lưu trong trình duyệt vẫn hiện trên thiết bị đã lưu và không tự động đăng lên sổ chung.
9. **Lời cảm ơn.**
10. **Nhạc nền** (`ido.mp3`): có nút nổi để bật hoặc tắt nhạc. Sau khi khách tắt, nhạc không tự bật lại.

## Cấu trúc dự án

```text
index.html                         Trang thiệp và một đoạn JavaScript nội tuyến
api/wishes.js                      API đọc và lưu lời chúc trên Vercel
wp-content/
  photos/                          Ảnh bìa, chân dung, ảnh nền, album, ảnh chia sẻ
  themes/css/                      Các tệp CSS của giao diện
  themes/assets/wedding-theme.css  Màu ngà/hồng, phông chữ và bố cục thích ứng
  themes/js/                       Mã giao diện, hiệu ứng, album và sổ lời chúc
  themes/font/                     Phông SVN-Gilroy
  pic/                             Biểu tượng trang và mã QR
  vendor/                          Các thư viện đóng gói sẵn (xem VERSIONS.md)
nginx.conf                         Nén gzip, bộ nhớ đệm và chặn tệp bắt đầu bằng dấu chấm
Dockerfile.nginx, .dockerignore    Đóng gói các tệp cần để phục vụ thiệp
Jenkinsfile                        Build, kiểm tra, đẩy ảnh Docker, triển khai và báo Telegram
tools/                             Tạo QR cho thiệp in và chuyển JPG sang WebP hàng loạt
```

## Công nghệ

- **UIkit:** lưới bố cục, hiệu ứng cuộn và kiểu hiển thị số, nhãn của bộ đếm.
- **Swiper:** trình chiếu album dạng coverflow.
- **Fancybox:** xem ảnh lớn và mã QR mừng cưới.
- **AOS:** hiệu ứng khi cuộn, chạy một lần và tắt khi khách chọn giảm chuyển động.
- **lazysizes:** tải ảnh, ảnh nền và ảnh đại diện video khi cần.
- **Remix Icon:** biểu tượng giao diện.
- **Hiệu ứng cánh hoa:** dùng CSS, không tải thêm ảnh hay chặn tương tác. Có 20 cánh trên máy tính và 12 cánh trên điện thoại; tạm dừng khi chuyển thẻ, ẩn khi mở ảnh/hộp thoại và tôn trọng tùy chọn giảm chuyển động.

## Chạy trên máy tính

Dùng Node.js 22. Không cần gói bên thứ ba hoặc biến môi trường để xem phần tĩnh:

```bash
npm ci
npm run dev
# Mở http://localhost:3000 hoặc http://localhost:3000/wedding-card
```

Tạo và xem thử bản tĩnh dùng để triển khai:

```bash
npm run build
npm run preview
# Mở http://localhost:3000
```

Lệnh build chỉ sao chép `index.html` và `wp-content/` vào `dist/`. Nếu tệp ảnh vẫn là tệp con trỏ Git LFS, build sẽ dừng. Chạy `git lfs pull` để tải tệp thật rồi build lại.

Có thể dùng Python để xem trang tĩnh:

```bash
python3 -m http.server 8000
# Mở http://localhost:8000
```

Hoặc chạy bản tĩnh bằng Docker:

```bash
docker build -f Dockerfile.nginx -t wedding .
docker run --rm -p 8080:80 wedding
# Mở http://localhost:8080
```

## Triển khai

### Vercel

Từ thư mục gốc của kho mã, chạy:

```bash
npx vercel login
npx vercel --prod
```

Chọn đúng tài khoản hoặc nhóm Vercel, rồi tạo hoặc liên kết dự án `yami-buzzy`. `vercel.json` đặt cấu hình **Other**, lệnh build `npm run build` và thư mục đầu ra `dist`. Git bỏ qua cấu hình tài khoản và dự án cục bộ trong `.vercel/`.

Để tự động triển khai, đẩy mã lên GitHub rồi nhập kho mã tại https://vercel.com/new hoặc kết nối trong mục **Git** của dự án Vercel. Chọn thư mục gốc `./`, giữ cấu hình build ở trên và chọn nhánh `main` cho môi trường Production. Ảnh triển khai là tệp Git thông thường, không cần Git LFS.

Cả `/` và `/wedding-card` đều mở thiệp. Đường dẫn có dấu `/` ở cuối sẽ chuyển về đường dẫn không có dấu `/` để liên kết tương đối hoạt động đúng. Tệp không tồn tại trả về 404. Bản tĩnh không chứa công cụ, mã nguồn hỗ trợ hoặc tệp cấu hình triển khai. Ảnh và phông chữ được lưu đệm 30 ngày; HTML, CSS và JavaScript được kiểm tra lại khi truy cập.

URL chính thức hiện tại là `https://wedding-thanh-nhung-six.vercel.app/`, được dùng trong `tools/qr_code.py`, `tools/qr_code.png` và `og:image` của `index.html`; nếu đổi URL, cập nhật cả ba. Mã QR cũ đã in vẫn trỏ đến tên miền cũ; để mã đó hoạt động, chuyển hướng `www.yamiannephilim.com/wedding-card` đến URL thiệp trên Vercel, hoặc kết nối trực tiếp tên miền trong **Settings > Domains** và cấu hình DNS theo hướng dẫn của Vercel. Nếu dùng máy chủ trung gian chuyển tiếp yêu cầu thay vì chuyển hướng, hãy kiểm tra khách trên các mạng khác nhau không bị tính chung giới hạn gửi lời chúc. Chỉ triển khai lên một địa chỉ `.vercel.app` mới không tự chuyển tên miền cũ. `index.html` cố ý không khai báo `og:url`: nếu thẻ này trỏ sang tên miền khác, Facebook/Messenger có thể mở nhầm trang. Chỉ thêm lại khi có URL chính thức đang mở đúng thiệp.

Tham khảo cấu hình: https://vercel.com/docs/project-configuration/vercel-json

### Bật sổ lời chúc chung

Trang tĩnh không cần biến môi trường. Để lời chúc mới hiển thị trên nhiều thiết bị:

1. Tạo hoặc mở dự án trong [Supabase Dashboard](https://supabase.com/dashboard). Vào **SQL Editor → New query**, dán toàn bộ nội dung [`supabase/wishes.sql`](supabase/wishes.sql) rồi bấm **Run** để tạo bảng và cấp quyền cho máy chủ. Giữ **Data API** bật.
2. Sao chép **Project URL** từ hộp thoại **Connect** và **Secret key** (bắt đầu bằng `sb_secret_`) từ **Settings → API Keys**. Không dùng khóa `Publishable` hoặc `anon`.
3. Vào dự án trên Vercel → **Environment Variables**, thêm `SUPABASE_URL` với giá trị Project URL và `SUPABASE_SECRET_KEY` với giá trị Secret key. Chọn **Production** cho cả hai. Không đưa khóa vào HTML, Git hay gửi qua chat. Có thể bỏ qua **Preview**; nếu muốn thử gửi lời chúc trên Preview, dùng dự án Supabase riêng.
4. Triển khai bản mã mới rồi gửi một lời chúc thử. Mở cùng đường dẫn trên thiết bị khác hoặc cửa sổ riêng tư để kiểm tra. Nếu dùng mã QR in sẵn (`tools/qr_code.py`), hãy kiểm tra cả gửi và đọc lời chúc tại đường dẫn cuối cùng sau khi chuyển hướng.

Bản xem thử tĩnh và Docker/nginx không phục vụ `/api/wishes`. Có thể kiểm thử API với Supabase giả lập bằng lệnh:

```bash
node --test tests/wishes.test.js
```

### Quy trình Docker / Jenkins hiện có

Đẩy mã lên nhánh `develop` sẽ kích hoạt Jenkins:

1. **Build:** kiểm tra để không đóng gói tệp con trỏ Git LFS, sau đó tạo hai thẻ `yamiannephilim/wedding:<commit>` và `:latest`.
2. **Kiểm tra:** khởi chạy bản mới, kiểm tra trang và `main-wedding8a54.js` truy cập được, còn `/.git` thì không.
3. **Đẩy ảnh Docker:** đẩy cả hai thẻ lên Docker Hub.
4. **Thay container:** thay container `wedding` trong mạng `yan` bằng bản mới.

Jenkins gửi thông báo từng bước qua Telegram.

### Quay lại bản trước trên Docker

Từ khi có quy trình này, mỗi bản triển khai được gắn thẻ bằng mã commit rút gọn. Kiểm tra thẻ trước khi xóa container đang chạy:

```bash
docker image inspect yamiannephilim/wedding:<previous-commit> >/dev/null || docker pull yamiannephilim/wedding:<previous-commit>
docker rm -f wedding
docker run -d --name wedding --network yan --restart=unless-stopped yamiannephilim/wedding:<previous-commit>
```

Thay `<previous-commit>` bằng mã commit cần khôi phục. Các bản cũ chỉ có thẻ `:latest`; để quay lại một bản như vậy, hoàn tác các commit liên quan rồi đẩy mã để Jenkins build và gắn thẻ lại.

## Ảnh cưới

Toàn bộ ảnh cưới lấy từ các tệp JPEG trong `image/`. Album có 22 ảnh khác nhau, bỏ qua 2 tệp trùng nội dung. Ảnh gốc được giữ nguyên và không đưa lên Git hay Vercel. Docker và Vercel dùng các ảnh đã tạo trong `wp-content/photos/`.

`scripts/site-images.json` ghi tên tệp nguồn, vị trí sử dụng, thông số cắt ảnh và danh sách ảnh trong album. Sau khi đổi ảnh hoặc thông số, tạo lại các tệp bằng lệnh:

```bash
python -m pip install Pillow
python scripts/prepare-images.py
npm run build
```

Tập lệnh chỉnh hướng theo EXIF, chuyển màu sang sRGB khi cần, xóa siêu dữ liệu, đổi kích thước và lưu ảnh đã tối ưu. Khi build trên Vercel không cần Python hay ảnh gốc. Bộ ảnh triển khai có dung lượng khoảng 2,7 MB, gồm:

- Hai ảnh bìa dành riêng cho màn hình rộng và điện thoại, chọn qua phần tử `picture`.
- Chân dung Nhung và Thanh, ảnh trên thiệp, ảnh nền bộ đếm ngược và phần cảm ơn.
- 22 ảnh xem lớn giữ nguyên khung hình và 22 ảnh thu nhỏ 640 × 800 px.
- Biểu tượng trang và ảnh xem trước khi chia sẻ dạng JPEG 1200 × 630 px. Khi chốt tên miền chính thức, đặt URL tuyệt đối cho ảnh Open Graph.

Chân dung, ảnh thu nhỏ và ảnh nền chỉ tải khi cần; ảnh bìa được ưu tiên tải trước. Trang không tải toàn bộ album khi vừa mở. Không có ảnh cưới nào tải từ kho S3 cũ.

## Ghi công

- **Biểu tượng:** Remix Icon.
- **Thư viện:** phiên bản và giấy phép của Swiper, Fancybox, lazysizes và Remix Icon được ghi trong `wp-content/vendor/VERSIONS.md`. UIkit và AOS dùng giấy phép MIT, nằm trong `wp-content/themes/`.
- **Cảm hứng thiết kế:** cảm ơn **[nguyenminhdat](https://github.com/nguyenminhdat)**.

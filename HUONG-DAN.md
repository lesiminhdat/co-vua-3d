# Cờ Vua 3D — đóng gói thành ứng dụng

Mã nguồn gốc: `index.html`. Thư mục `app/` chứa phần đóng gói:

| Nền tảng | Công cụ | File tạo ra |
|---|---|---|
| Windows | Electron | `app/dist/Co Vua 3D Setup 1.0.0.exe` (bản cài), `app/dist/CoVua3D-portable-1.0.0.exe` (chạy luôn, không cần cài) |
| macOS | Electron | `.dmg` (build qua GitHub Actions) |
| Android | Capacitor | `CoVua3D.apk` (build qua GitHub Actions) |
| iPhone | Capacitor | `CoVua3D-unsigned.ipa` (build qua GitHub Actions, cần máy Mac nên không build được trên Windows) |

App chạy hoàn toàn offline: thư viện (Tailwind, chess.js, Font Awesome, font Be Vietnam Pro) đã được tải về `app/www/vendor/`.
Các đoạn script do Gemini Canvas tự chèn vào đầu `index.html` (kèm token đăng nhập) bị loại bỏ khi đóng gói.

## Build trên máy này (Windows)

```powershell
cd C:\chess\app
npm install
npm run dist:win
```

Chạy thử không cần đóng gói: `npm start`.

Sau khi sửa `index.html`, chỉ cần build lại — script `scripts/prepare.mjs` tự tạo lại `app/www/`.

## Build APK + IPA bằng GitHub Actions (miễn phí)

1. Tạo một repository mới trên GitHub (nên để Private).
2. Đẩy thư mục `C:\chess` lên:

```powershell
cd C:\chess
git init -b main
git add .
git commit -m "Cờ Vua 3D app"
git remote add origin https://github.com/<tên-bạn>/<tên-repo>.git
git push -u origin main
```

3. Vào tab **Actions** của repo → workflow **Build apps** tự chạy (~10–15 phút).
4. Mở lần chạy đó, kéo xuống phần **Artifacts** để tải: `CoVua3D-android-apk`, `CoVua3D-ios-ipa`, `CoVua3D-desktop-Windows`, `CoVua3D-desktop-macOS`.
5. Muốn có trang tải cố định (Releases): tạo tag `git tag v1.0.0 && git push origin v1.0.0`.

## Web app — cài từ trình duyệt, không cần ESign

Link: **https://lesiminhdat.github.io/co-vua-3d/** (tự cập nhật mỗi khi đẩy code lên nhánh `main`).

- **iPhone:** mở link bằng **Safari** → bấm **Chia sẻ** → **Thêm vào MH chính**. Không cần ký, không hết hạn.
- **Android:** mở bằng Chrome → bấm **Cài đặt** trên thanh hiện ra ở cuối trang.
- Sau lần mở đầu tiên, app chạy được cả khi không có mạng.

### Chơi online 1 đấu 1 (PC ↔ điện thoại)

1. Chọn chế độ **Online** → **Tạo phòng mới** → bấm **Mời bạn** để gửi link (hoặc đọc mã 6 ký tự).
2. Người kia mở link (hoặc chọn Online → nhập mã → **Vào**). Người tạo phòng cầm Trắng.
3. **Ván mới** sẽ đổi màu quân. Tải lại trang vẫn giữ nguyên ván và màu quân.
4. Người thứ 3 mở cùng link sẽ được xem trận.

Nước đi được chuyển qua máy chủ MQTT công cộng miễn phí (broker.emqx.io, dự phòng broker.hivemq.com) — không cần tài khoản, nhưng không phải máy chủ riêng.

### Xem lại ván đấu

Hết ván bấm **Xem lại ván đấu** (hoặc **Xem lại** ở phần lịch sử, hoặc bấm vào một nước bất kỳ). Dùng ⏮ ◀ ▶ ⏭ hoặc phím ← →, mỗi nước có nhãn đánh giá (Tốt / Sai lầm / Tệ...) và gợi ý nước tốt hơn.

Chạy thử bản web trên máy: `node app/scripts/serve.mjs` rồi mở http://localhost:5173.

## 100 ngôn ngữ

- Bấm nút 🌐 (biểu tượng ngôn ngữ) ở góc trên → gõ để tìm → chọn. Game nhớ lựa chọn; lần đầu tự theo ngôn ngữ của máy.
- File dịch: `i18n/<mã>.js` (ví dụ `i18n/ja.js`), danh sách ở `i18n/languages.js`. Tiếng Việt `vi.js` là bản gốc, tiếng Anh `en.js` là nguồn để dịch và là bản dự phòng khi thiếu câu.
- Sửa một câu dịch: mở file của ngôn ngữ đó, sửa phần chữ bên phải (giữ nguyên `{biến}` và thẻ `<b>`), rồi kiểm tra: `node app/scripts/check-i18n.mjs ja`
- Thêm câu chữ mới vào game: thêm khóa vào `vi.js` và `en.js`, dùng `t('khóa')` trong code; ngôn ngữ chưa dịch sẽ tạm hiện tiếng Anh.
- Bản dịch do AI làm: các ngôn ngữ phổ biến khá tốt; ngôn ngữ ít phổ biến (Māori, Latin, Odia, Malagasy, Kinyarwanda...) nên nhờ người bản xứ xem lại.

## Tiện ích Chrome / Edge

Bấm icon trên thanh công cụ là mở Cờ Vua 3D trong một tab (chơi offline được; chơi online cần mạng).

1. Tải `CoVua3D-chrome-extension-<phiên bản>.zip` ở trang Releases, **giải nén** ra một thư mục cố định (đừng xóa thư mục này sau khi cài).
2. Chrome: mở `chrome://extensions` — Edge: mở `edge://extensions`.
3. Bật **Chế độ dành cho nhà phát triển** (Developer mode).
4. Bấm **Tải tiện ích đã giải nén** (Load unpacked) → chọn thư mục vừa giải nén.
5. Bấm icon mảnh ghép 🧩 → ghim **Cờ Vua 3D** ra thanh công cụ.

Build tại máy: `cd app && node scripts/prepare.mjs && node scripts/build-extension.mjs` → thư mục `app/extension/` và file zip trong `app/dist/`.
Chạy thử trong môi trường sandbox giống tiện ích: `node app/scripts/serve.mjs 5174 extension` rồi mở http://localhost:5174.

## Cài trên điện thoại (file APK / IPA)

**Android:** chép file `.apk` vào điện thoại → mở → cho phép "Cài ứng dụng không rõ nguồn gốc". Đây là bản ký debug; nếu cài bản mới build ở lần chạy khác mà báo xung đột chữ ký, hãy gỡ bản cũ trước.

**iPhone:** Apple không cho cài `.ipa` tùy ý. File `.ipa` này **chưa ký**, cần ký khi cài bằng một trong các cách:
- **Sideloadly** hoặc **AltStore** (Windows/Mac) + Apple ID miễn phí → cài được, nhưng phải cài lại sau mỗi 7 ngày.
- Tài khoản Apple Developer (99 USD/năm) → ký 1 năm, hoặc phát hành qua TestFlight/App Store.

**Windows:** chạy `Co Vua 3D Setup 1.0.0.exe`. Vì chưa có chứng chỉ ký số, Windows SmartScreen có thể cảnh báo → bấm "More info" → "Run anyway".

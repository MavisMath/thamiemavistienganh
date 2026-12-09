# ShadowLingo — Web App Luyện Thi IELTS & VSTEP (Voice-First)

Web app học tiếng Anh phong cách Duolingo kết hợp phòng thi giả lập 2-trong-1 cho **IELTS (6.5–8.0)** và **VSTEP (B2–C1)**.

## Tính năng chính
1. **Luyện Shadowing (Skill Tree + 3-Tier Fade-Out + Boss Fight)**:
   - Bản đồ zic-zac theo Track IELTS / VSTEP, hệ thống 5 Tim (có chế độ Luyện thi không giới hạn), Combo & XP, hiệu ứng âm thanh Web Audio API.
   - Chấm phát âm real-time qua Web Speech API (`SpeechRecognition`), tô màu từng từ Xanh / Vàng / Đỏ.
   - Chế độ **Ẩn từ khóa (Fade-Out)** và **Boss Fight** đọc liền mạch cả đoạn đo tốc độ WPM.
   - Bấm vào từ bất kỳ để tra nghĩa, phiên âm IPA và lưu vào **Flashcard**; từ hay đọc sai tự động vào **Sổ lỗi phát âm**.
   - **Tạo bài học AI**: Dán đoạn Reading/Listening/Speaking bất kỳ để Gemini tự tách câu, thêm dấu ngắt nhịp `/` và trích từ khóa.
2. **Phòng Speaking AI**:
   - Đề mẫu VSTEP (Part 1–2–3) và IELTS (Part 1–2 có đồng hồ 60s chuẩn bị–3) hoặc nhập đề tùy chỉnh.
   - Nói trả lời → Gemini chấm điểm & nâng cấp câu lên Band 7.0+ / B2–C1 → Shadowing lại ngay bản nâng cấp.
3. **Biến hình câu (Gym) & Kho từ vựng**:
   - Luyện khung xương VSTEP (thư, Part 2, Part 3) & Paraphrase IELTS.
   - Ôn Flashcards bằng giọng nói + Sổ lỗi phát âm.
4. **Phòng thi giả lập (Simulator) & Sổ Bắt Bẫy**:
   - Giao diện chia đôi màn hình (bên trái bài đọc có bút highlight từ khóa, bên phải câu hỏi + đồng hồ đếm ngược).
   - Tự động quy đổi Band IELTS / thang 10 VSTEP và lưu câu sai vào **Sổ Bắt Bẫy** kèm nút Shadowing lại đoạn chứa đáp án.

## Cài đặt & Chạy trên máy
```bash
npm install
npm run dev
```

*(Khuyên dùng trình duyệt **Chrome** hoặc **Edge** để Web Speech API nhận diện giọng nói ổn định nhất. Nhập Gemini API Key trong nút Cài đặt góc trên để dùng các tính năng AI.)*

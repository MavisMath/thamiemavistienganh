# SHADOWLINGO EXAM — SPEC WEB ÔN THI IELTS & VSTEP (2-IN-1)

> **Concept cốt lõi:** Nền tảng web ôn thi chuyên biệt cho **IELTS (5.5 → 7.5+)** và **VSTEP (B1 → B2 → C1)**, kết hợp 2 chế độ: **Luyện công hằng ngày** (giao diện gây nghiện kiểu Duolingo, bắt buộc nói Shadowing mọi câu) và **Phòng thi thực chiến** (giả lập thi trên máy tính + Phòng Speaking AI nâng cấp câu trả lời).

---

## 1. Kiến trúc 4 Trụ cột (4 Tabs chính)

### Tab 1: Lộ trình Shadowing (Chế độ Luyện công kiểu Duolingo)
* **2 Đường đua (Tracks):** Chuyển đổi nhanh giữa **IELTS** và **VSTEP** trên bản đồ bài học dạng zic-zac (Skill Tree).
* **Vòng lặp Voice-First (Không nói, không qua màn):**
  1. **Nghe & Nhìn nhịp:** Đọc mẫu qua Web Speech API (chỉnh tốc độ `0.75x / 1.0x / 1.15x`, giọng UK/US), hiện dấu ngắt nhịp `/`, **in đậm trọng âm** và nghĩa tiếng Việt.
  2. **Nói đuổi (Shadow & Check):** Thu âm real-time qua `SpeechRecognition`, tô màu từng từ ngay lập tức: **Xanh lá** (chuẩn), **Vàng** (gần đúng), **Đỏ** (sai/nuốt âm cuối `-s/-ed`).
  3. **Chế độ Ẩn chữ (Fade-Out):** Level 1 hiện full chữ → Level 2 tự động che các cụm từ/Collocations ăn điểm → Level 3 (Boss Fight) đọc liền mạch cả đoạn đo tốc độ nói (WPM).
* **Gamification:** Nút bấm 3D nổi, Mascot SVG đổi biểu cảm, thanh tiến trình, Combo, XP, Streak và chế độ *Không giới hạn tim*.

### Tab 2: Phòng Speaking AI ("Nói trước — Nâng cấp — Shadowing lại")
* **Đúng format thi thật:**
  * **VSTEP:** Part 1 (Social Interaction), Part 2 (Solution Discussion — chọn 1 trong 3 phương án), Part 3 (Topic Development có hiển thị sơ đồ Mindmap 3 ý).
  * **IELTS:** Part 1, Part 2 (Cue Card kèm đồng hồ đếm ngược 1 phút chuẩn bị + ô ghi chú nháp), Part 3.
* **Vòng lặp 3 bước với Gemini API:**
  1. Người học bấm Mic tự nói câu trả lời của mình.
  2. AI chấm điểm dự kiến, chỉ ra lỗi lặp từ / ngữ pháp yếu.
  3. AI **viết lại chính ý tưởng của người học** thành bản mượt mà chuẩn B2/C1 hoặc Band 7.0+, sau đó có nút **"Shadowing bản nâng cấp này ngay"** để luyện đọc đuổi cho ngấm.

### Tab 3: Biến hình câu (Paraphrase & Template Gym)
* **Bên VSTEP (Template Gym):** Luyện phản xạ thuộc lòng khung xương ăn điểm (mở bài/kết bài thư trang trọng & thân mật, câu chốt phương án Part 2, cụm chuyển ý Part 3).
* **Bên IELTS (Paraphrase Gym):** Đưa ra 1 câu đơn giản hoặc 1 cụm từ khóa trong câu hỏi Reading → người học nói hoặc gõ lại bằng cụm từ đồng nghĩa học thuật (Band 7.0+).

### Tab 4: Phòng thi giả lập & Sổ Bắt Bẫy (Exam Simulator & Trap Vault)
* **Phòng thi Computer-based:** Giả lập màn hình thi trên máy tính (chia đôi màn hình Reading: bên trái bài đọc cho phép bôi đen highlight, bên phải câu hỏi + đồng hồ đếm ngược).
* **Sổ Bắt Bẫy (Trap Vault):** Tự động gom các câu làm sai (đặc biệt là bẫy *Not Given* hay bẫy quay xe trong Listening) và các từ hay bị đọc đỏ ở Tab 1, giải thích ngắn lý do dính bẫy và bắt Shadowing lại đúng câu chứa đáp án.

---

## 2. Tổ chức Thư mục & Chiến lược Tài liệu

Tận dụng trực tiếp kho sách PDF của người dùng kết hợp AI sơ chế:

```text
D:\App học tiếng anh\
├── IDEA_SPEC.md                  # File đặc tả này
├── .gitignore                    # BẮT BUỘC thêm dòng: raw_materials/
├── raw_materials/                # Chứa tài liệu gốc (không đẩy lên Git)
│   ├── cambridge/                # Giải nén trước 2-3 cuốn mới nhất (Cam 18, 19, 20)
│   └── vstep/                    # Sách hướng dẫn B1-B2-C1 & Từ vựng VSTEP
└── src/
    └── data/
        ├── lessons.json          # Dữ liệu Shadowing đã sơ chế từ PDF
        ├── speaking_prompts.json # Bộ đề Speaking IELTS & VSTEP
        └── gym_data.json         # Dữ liệu Paraphrase & Khung xương VSTEP
```

### Cấu trúc JSON chuẩn cho bài học Shadowing (`src/data/lessons.json`)
```json
{
  "id": "vstep-b2-env-01",
  "track": "VSTEP",
  "level": "B2",
  "unit": "Environment",
  "title": "Part 2: Choosing a Green Activity",
  "sentences": [
    {
      "id": "s1",
      "text": "If I had to choose among the three options, I would definitely opt for planting trees.",
      "rhythmText": "If I had to choose / among the three options, / I would **definitely** **opt for** planting trees.",
      "keywords": ["opt for", "definitely"],
      "ipaHighlights": {
        "definitely": "/ˈdef.ɪ.nət.li/",
        "options": "/ˈɒp.ʃənz/"
      },
      "vietnamese": "Nếu phải chọn trong số ba phương án, tôi chắc chắn sẽ chọn việc trồng cây."
    }
  ]
}
```

---

## 3. Công nghệ sử dụng (Tech Stack)
* **Frontend:** React (Vite) + Tailwind CSS + `framer-motion` + `lucide-react`.
* **Audio & Voice:** `window.speechSynthesis` (TTS) & `webkitSpeechRecognition` / `SpeechRecognition` (STT) — chạy trực tiếp trên Chrome/Edge, miễn phí 100%.
* **AI Engine:** Gemini API (có nút Settings nhập API Key lưu vào `localStorage`) phục vụ Tab Speaking AI và tính năng dán văn bản tự tạo bài Shadowing.
* **Lưu trữ:** `localStorage` (XP, Streak, tiến độ bài học, Flashcards, Sổ Bắt Bẫy, Custom Lessons).

---

## 4. BỘ PROMPT TỪNG BƯỚC CHO ANTIGRAVITY (COPY DÁN LẦN LƯỢT)

> **Lưu ý:** Chạy xong từng Prompt, mở web test thấy mượt rồi mới dán tiếp Prompt kế tiếp để tránh lỗi chồng chéo.

### PROMPT 1: Khởi tạo dự án & Kiểm tra tài liệu đầu vào
```text
Hãy đọc kỹ file IDEA_SPEC.md trong thư mục dự án.
Thực hiện Bước 1 (Khởi tạo):
1. Khởi tạo dự án React (Vite) + Tailwind CSS, cài đặt lucide-react và framer-motion.
2. Tạo hoặc cập nhật file .gitignore, đảm bảo thêm dòng "raw_materials/" để không đẩy các file PDF/Audio nặng lên Git.
3. Kiểm tra thư mục raw_materials/ (nếu đã có file PDF) xem có thể trích xuất text trực tiếp không. Nếu đọc được text, hãy trích xuất thử để tạo file src/data/lessons.json theo đúng cấu trúc JSON trong IDEA_SPEC.md gồm 3 bài IELTS (từ Cambridge) và 3 bài VSTEP (B2-C1), mỗi bài 5 câu. Nếu thư mục chưa có file hoặc là PDF scan, hãy tạo sẵn 6 bài mẫu chất lượng cao chuẩn đề thi thật để làm dữ liệu khởi đầu.
4. Tạo khung ứng dụng (App Layout) với thanh điều hướng 4 Tab chính: "Luyện Shadowing", "Speaking AI", "Biến hình câu", "Phòng thi & Bẫy", kèm nút Settings ở góc trên để nhập và lưu Gemini API Key vào localStorage.
```

### PROMPT 2: Xây dựng Tab 1 — Core Shadowing & Giao diện Duolingo
```text
Tiếp tục phát triển Tab 1 ("Luyện Shadowing") theo IDEA_SPEC.md:
1. Thiết kế giao diện phong cách Duolingo: màu chủ đạo xanh lá (#58CC02), vàng (#FFC800), xanh dương (#1CB0F6), các nút bấm nổi 3D (border-b-4 active:translate-y-1), có Mascot SVG dễ thương đổi trạng thái (chờ, đang nghe, vui mừng, động viên).
2. Màn hình bản đồ: Cho phép chuyển đổi giữa 2 Track "IELTS" và "VSTEP", hiển thị các bài học từ src/data/lessons.json theo dạng bản đồ zic-zac, hiển thị trạng thái đã hoàn thành, XP và Streak (lưu localStorage).
3. Màn hình học Shadowing:
   - Thanh tiến trình ở trên cùng, bộ đếm Combo.
   - Nút nghe mẫu dùng Web Speech API (chỉnh được tốc độ 0.75x, 1.0x, 1.15x và giọng UK/US).
   - Nút bật/tắt chế độ "Ẩn từ khóa (Level 2)" để che các từ trong mảng keywords.
   - Nút Mic lớn ở giữa dùng Web Speech API (SpeechRecognition) thu âm real-time.
   - So sánh từng từ người dùng đọc với câu gốc: tô Xanh lá (đúng), Vàng (gần đúng), Đỏ (sai/thiếu) và tính % chính xác.
   - Nếu đạt >= 80%: hiện thanh chúc mừng màu xanh ở đáy màn hình, cộng XP và mở nút "Tiếp tục". Nếu < 80%: hiện thanh nhắc nhẹ và nút "Thử lại". Tự động lưu các từ bị tô đỏ nhiều lần vào danh sách lỗi phát âm trong localStorage.
4. Thêm nút "+ Tự tạo bài học" cho phép dán bất kỳ đoạn text nào (từ vstepowl, study4 hoặc PDF), dùng Gemini API (lấy key từ Settings) tự tách thành câu có dấu "/" và lưu thành bài học mới trong localStorage.
```

### PROMPT 3: Xây dựng Tab 2 — Phòng Speaking AI ("Nói — Nâng cấp — Shadowing lại")
```text
Tiếp tục phát triển Tab 2 ("Speaking AI") theo IDEA_SPEC.md:
1. Tạo file src/data/speaking_prompts.json chứa sẵn các đề Speaking mẫu cho cả VSTEP (Part 1, Part 2 chọn 1 trong 3 phương án, Part 3 kèm 3 nhánh Mindmap) và IELTS (Part 1, Part 2 Cue Card, Part 3).
2. Giao diện phòng luyện:
   - Nếu là IELTS Part 2: có đồng hồ đếm ngược 1 phút chuẩn bị + ô ghi chú nháp.
   - Nếu là VSTEP Part 3: hiển thị sơ đồ Mindmap trực quan gồm chủ đề chính và 3 ý gợi ý.
   - Nút Mic thu âm câu trả lời của người dùng (dùng SpeechRecognition chuyển thành text, cho phép chỉnh sửa nhẹ nếu mic nhận nhầm từ).
3. Nút "Chấm & Nâng cấp bằng AI": Gọi Gemini API để:
   - Chấm band dự kiến (IELTS) hoặc bậc (VSTEP) và chỉ ra 2-3 lỗi diễn đạt/lặp từ.
   - Viết lại CHÍNH Ý TƯỞNG của người dùng thành một đoạn văn bản nâng cấp chuẩn Band 7.0+ / VSTEP B2-C1, tách sẵn từng câu theo cấu trúc Shadowing.
4. Thêm nút "Shadowing bản nâng cấp này ngay": bấm vào sẽ chuyển thẳng đoạn văn AI vừa nâng cấp sang màn hình Shadowing của Tab 1 để người dùng luyện đọc đuổi theo.
```

### PROMPT 4: Xây dựng Tab 3 — Biến hình câu (Paraphrase & Template Gym)
```text
Tiếp tục phát triển Tab 3 ("Biến hình câu") theo IDEA_SPEC.md:
1. Tạo file src/data/gym_data.json gồm 2 chế độ:
   - VSTEP Template Gym: Luyện điền/nói nhanh các khung câu ăn điểm (mở/kết thư trang trọng & thân mật, chốt phương án Part 2, phát triển ý Part 3).
   - IELTS Paraphrase Gym: Đưa ra 1 câu đơn giản hoặc từ khóa Reading, yêu cầu người dùng nói (qua Mic) hoặc gõ lại bằng cụm từ đồng nghĩa học thuật (Band 7.0+).
2. Thiết kế dạng thẻ bài (Card) lật mượt mà bằng framer-motion, có chấm điểm tự động, giải thích ngắn gọn tại sao cụm từ đó ăn điểm, và nút nghe phát âm mẫu.
```

### PROMPT 5: Xây dựng Tab 4 — Phòng thi giả lập & Sổ Bắt Bẫy (Trap Vault)
```text
Hoàn thiện Tab 4 ("Phòng thi & Bẫy") theo IDEA_SPEC.md:
1. Phần Phòng thi giả lập (Computer-based Reading Simulator):
   - Giao diện chia đôi màn hình (Split-screen): bên trái là bài đọc (hỗ trợ bôi đen để highlight màu vàng giống thi thật trên máy), bên phải là câu hỏi trắc nghiệm / True-False-Not Given, phía trên có đồng hồ đếm ngược.
   - Tạo sẵn 1 bài đọc mẫu IELTS và 1 bài đọc mẫu VSTEP để test.
   - Khi nộp bài: chấm điểm, chỉ rõ vị trí đáp án và giải thích bẫy.
2. Phần Sổ Bắt Bẫy (Trap Vault):
   - Tự động lưu các câu trả lời sai từ Phòng thi giả lập và các từ hay đọc đỏ từ Tab 1 vào localStorage.
   - Hiển thị danh sách lỗi sai kèm giải thích ngắn, và có nút "Luyện Shadowing gỡ bẫy" để đọc đuổi lại đúng câu chứa đáp án/từ khó đó cho đến khi đạt >= 85% mới được xóa khỏi sổ.
3. Kiểm tra lại toàn bộ responsive cho cả màn hình máy tính và điện thoại.
```
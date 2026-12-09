from pathlib import Path
from pypdf import PdfReader

RAW_DIR = Path("raw_materials")
OUT_DIR = Path("raw_materials/extracted_preview")


def check_and_extract():
    if not RAW_DIR.exists():
        print("❌ Chưa thấy thư mục 'raw_materials/'. Hãy tạo và bỏ file PDF vào trước.")
        return

    pdf_files = list(RAW_DIR.rglob("*.pdf"))
    if not pdf_files:
        print("❌ Không tìm thấy file .pdf nào trong 'raw_materials/'.")
        return

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    print(f"🔎 Tìm thấy {len(pdf_files)} file PDF. Đang kiểm tra...\n")

    for pdf_path in pdf_files:
        try:
            reader = PdfReader(str(pdf_path))
            total_pages = len(reader.pages)
            sample_text = ""
            # Quét thử tối đa 5 trang đầu để kiểm tra PDF chữ hay PDF ảnh scan
            for i in range(min(5, total_pages)):
                sample_text += (reader.pages[i].extract_text() or "") + "\n"

            char_count = len(sample_text.strip())
            if char_count > 200:
                status = "✅ PDF CHỮ (bóc text ngon)"
                out_file = OUT_DIR / f"{pdf_path.stem}_preview.txt"
                out_file.write_text(sample_text, encoding="utf-8")
            else:
                status = "⚠️ PDF SCAN ẢNH (cần OCR hoặc gửi từng trang cho Gemini)"

            print(f"- {pdf_path.relative_to(RAW_DIR)} ({total_pages} trang) -> {status}")
        except Exception as e:
            print(f"- {pdf_path.name} -> ❌ Lỗi đọc file: {e}")

    print(f"\n📂 Các đoạn trích thử đã lưu tại: {OUT_DIR}")


if __name__ == "__main__":
    check_and_extract()

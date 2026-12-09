"""
ShadowLingo — Kiểm tra & trích xuất text từ PDF trong raw_materials/

Cách dùng:
    python scripts/check_pdfs.py              # chỉ kiểm tra, in báo cáo
    python scripts/check_pdfs.py --dump       # kiểm tra + xuất text từng file ra raw_materials/_extracted/*.txt
    python scripts/check_pdfs.py --dump --file "IELTS 3"   # chỉ xử lý file có tên chứa chuỗi này

Phân loại mỗi PDF:
    TEXT     — >= 70% số trang có lớp chữ (trích xuất trực tiếp được)
    PARTIAL  — một phần có chữ, phần còn lại là ảnh scan
    SCAN     — gần như không có chữ -> cần OCR (vd: Tesseract) hoặc nhờ Gemini đọc ảnh

Yêu cầu: pip install pypdf
Kết quả xuất nằm trong raw_materials/ nên KHÔNG bị đẩy lên Git (.gitignore).
"""
from __future__ import annotations

import argparse
import json
import logging
import sys
from pathlib import Path

try:
    from pypdf import PdfReader
except ImportError:  # pragma: no cover
    sys.exit("Thiếu thư viện pypdf. Cài bằng: python -m pip install pypdf")

logging.disable(logging.CRITICAL)  # pypdf in rất nhiều cảnh báo font/xref vô hại
sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "raw_materials"
OUT = RAW / "_extracted"
MIN_CHARS_PER_PAGE = 80  # dưới ngưỡng này coi như trang không có chữ (chỉ số trang/header)


def analyse(pdf: Path, dump: bool) -> dict:
    reader = PdfReader(str(pdf))
    total = len(reader.pages)
    text_pages = 0
    chunks: list[str] = []
    for i, page in enumerate(reader.pages):
        try:
            text = page.extract_text() or ""
        except Exception as exc:  # trang hỏng
            text = f"<lỗi trích xuất: {exc}>"
        if len(text.strip()) >= MIN_CHARS_PER_PAGE:
            text_pages += 1
        if dump:
            chunks.append(f"\n===== PAGE {i + 1} =====\n{text}")

    ratio = text_pages / total if total else 0
    verdict = "TEXT" if ratio >= 0.7 else "PARTIAL" if ratio >= 0.1 else "SCAN"

    out_file = None
    if dump and verdict != "SCAN":
        OUT.mkdir(parents=True, exist_ok=True)
        out_file = OUT / (pdf.stem + ".txt")
        out_file.write_text("".join(chunks), encoding="utf-8")

    return {
        "file": str(pdf.relative_to(RAW)),
        "pages": total,
        "text_pages": text_pages,
        "ratio": round(ratio, 2),
        "verdict": verdict,
        "dumped_to": str(out_file.relative_to(ROOT)) if out_file else None,
    }


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--dump", action="store_true", help="xuất text ra raw_materials/_extracted/")
    ap.add_argument("--file", default="", help="chỉ xử lý PDF có tên chứa chuỗi này")
    args = ap.parse_args()

    if not RAW.exists():
        sys.exit(f"Không thấy thư mục {RAW}")

    pdfs = sorted(p for p in RAW.rglob("*.pdf") if "_extracted" not in p.parts and args.file.lower() in p.name.lower())
    if not pdfs:
        sys.exit("Không tìm thấy file PDF nào.")

    report = []
    print(f"{'VERDICT':8} {'TEXT/PAGES':>11}  FILE")
    print("-" * 90)
    for pdf in pdfs:
        try:
            r = analyse(pdf, args.dump)
        except Exception as exc:
            r = {"file": str(pdf.relative_to(RAW)), "verdict": "ERROR", "error": str(exc)}
            print(f"{'ERROR':8} {'':>11}  {r['file']}  ({exc})")
        else:
            print(f"{r['verdict']:8} {r['text_pages']:>5}/{r['pages']:<5}  {r['file']}")
        report.append(r)

    if args.dump:
        OUT.mkdir(parents=True, exist_ok=True)
        (OUT / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"\nĐã lưu báo cáo + text vào {OUT.relative_to(ROOT)}")

    scans = [r["file"] for r in report if r.get("verdict") == "SCAN"]
    if scans:
        print("\nCác file là PDF scan (cần OCR):")
        for s in scans:
            print("  -", s)


if __name__ == "__main__":
    main()

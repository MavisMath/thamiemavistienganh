import { useState } from 'react'
import { X, Sparkles, AlertCircle, KeyRound } from 'lucide-react'

export default function AiImporterModal({ open, onClose, apiKey, model, onOpenSettings, onAddLesson }) {
  const [track, setTrack] = useState('IELTS')
  const [title, setTitle] = useState('')
  const [rawText, setRawText] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (!open) return null

  const handleGenerate = async (e) => {
    e.preventDefault()
    if (!apiKey) {
      setError('Bạn chưa nhập Gemini API Key trong Cài đặt.')
      return
    }
    if (!rawText.trim()) {
      setError('Hãy dán đoạn Reading / Listening transcript / hoặc nhập chủ đề bất kỳ.')
      return
    }

    setLoading(true)
    setError('')

    const prompt = `Bạn là chuyên gia biên soạn bài luyện Shadowing cho kỳ thi ${track}.
Dựa vào nội dung hoặc chủ đề sau:
"""
${rawText.trim()}
"""
Hãy tạo 1 bài học Shadowing gồm đúng 5 câu tiếng Anh tự nhiên, chuẩn học thuật (${
      track === 'IELTS' ? 'Band 7.0+' : 'VSTEP B2-C1'
    }).
Trả về ĐÚNG JSON (không giải thích thêm):
{
  "title": "${title.trim() || 'Tên bài học ngắn gọn bằng tiếng Anh'}",
  "level": "${track === 'IELTS' ? 'Band 7.0+' : 'B2–C1'}",
  "unit": "Custom AI Lesson",
  "sentences": [
    {
      "text": "Câu tiếng Anh có chèn dấu ngắt nhịp / ở chỗ nghỉ hơi hợp lý",
      "vi": "Nghĩa tiếng Việt ngắn gọn",
      "keywords": ["cụm từ ăn điểm 1", "cụm từ 2"],
      "vocab": {
        "keyword": { "ipa": "/.../", "vi": "nghĩa ngắn" }
      }
    }
  ]
}`

    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model || 'gemini-2.5-flash'}:generateContent?key=${encodeURIComponent(
          apiKey
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        }
      )
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error?.message || 'Lỗi kết nối Gemini API')

      const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || ''
      const cleaned = raw.replace(/^```json\s*|\s*```$/g, '').trim()
      const parsed = JSON.parse(cleaned)

      const newLesson = {
        id: `custom-${Date.now()}`,
        track,
        level: parsed.level || (track === 'IELTS' ? 'Band 7.0+' : 'B2–C1'),
        unit: parsed.unit || 'Bài AI tự tạo',
        title: title.trim() || parsed.title || 'Custom Shadowing Lesson',
        source: 'AI Content Importer',
        sentences: parsed.sentences || [],
      }

      if (!newLesson.sentences.length) throw new Error('AI không trả về câu nào.')
      onAddLesson(newLesson)
      setTitle('')
      setRawText('')
      onClose()
    } catch (err) {
      setError(`Không thể tạo bài: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4">
      <div className="w-full max-w-lg rounded-3xl border-2 border-duo-gray bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-duo-blue" />
            <h2 className="text-lg font-black">Tạo bài học Shadowing bằng AI</h2>
          </div>
          <button onClick={onClose} className="rounded-xl p-1.5 text-duo-muted hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleGenerate} className="mt-4 space-y-4">
          <div className="flex gap-2">
            {['IELTS', 'VSTEP'].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTrack(t)}
                className={`flex-1 rounded-2xl border-2 py-2 text-xs font-black uppercase ${
                  track === t
                    ? 'border-duo-blue bg-sky-50 text-duo-blue'
                    : 'border-duo-gray text-duo-muted'
                }`}
              >
                Track {t}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Tên bài học (tùy chọn, VD: Cambridge 19 - Test 1)"
            className="w-full rounded-2xl border-2 border-duo-gray px-3.5 py-2.5 text-sm font-bold outline-none focus:border-duo-blue"
          />

          <textarea
            rows={5}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder="Dán đoạn Reading IELTS, Listening transcript, bài mẫu VSTEP, hoặc nhập 1 chủ đề bất kỳ (VD: IELTS Speaking Part 2: Describe a book you read)..."
            className="w-full rounded-2xl border-2 border-duo-gray bg-slate-50 p-3.5 text-sm font-semibold outline-none focus:border-duo-blue"
          />

          {error && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-red-200 bg-red-50 p-3 text-xs font-bold text-red-700">
              <span className="flex items-center gap-1.5">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </span>
              {!apiKey && onOpenSettings && (
                <button
                  type="button"
                  onClick={() => {
                    onClose()
                    onOpenSettings()
                  }}
                  className="flex items-center gap-1 rounded-xl bg-red-600 px-2.5 py-1 text-white"
                >
                  <KeyRound className="h-3.5 w-3.5" /> Nhập Key
                </button>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-2xl border-2 border-duo-gray px-4 py-2.5 text-sm font-black text-duo-muted"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 rounded-2xl border-2 border-b-4 border-sky-700 bg-duo-blue px-5 py-2.5 text-sm font-black text-white hover:brightness-105 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {loading ? 'AI đang tách câu...' : 'Tạo màn chơi ngay'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import {
  Mic,
  Square,
  Sparkles,
  Volume2,
  Timer,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  ArrowRight,
  GitBranch,
} from 'lucide-react'
import { compareSpeech } from '../utils/speech.js'
import { playSuccessSound } from '../utils/sound.js'

const SAMPLE_PROMPTS = {
  vstep: [
    {
      id: 'v1',
      part: 'Part 1 — Social Interaction',
      title: 'Habits & Free Time',
      question:
        'What do you usually do in your free time? Do you prefer spending time alone or with friends? Why?',
      hints: ['Nêu 1-2 hoạt động cụ thể', 'Dùng cụm: To be honest / It helps me unwind'],
    },
    {
      id: 'v2',
      part: 'Part 2 — Solution Discussion',
      title: 'Chọn quà sinh nhật cho bạn thân',
      question:
        'Your best friend is having a birthday next week. There are three options: a book, a watch, or a handmade gift. Which one is the best choice?',
      options: ['A book (Sách)', 'A watch (Đồng hồ)', 'A handmade gift (Quà tự làm)'],
      hints: [
        'Chốt 1 phương án ngay từ đầu (In my opinion, ... is the best choice)',
        'Nêu 2 lý do chọn + 1 lý do loại 2 phương án còn lại',
      ],
    },
    {
      id: 'v3',
      part: 'Part 3 — Topic Development',
      title: 'Online Learning (Mindmap)',
      question:
        'Online learning has become increasingly popular. Discuss its benefits based on the mindmap below.',
      mindmap: {
        center: 'Benefits of Online Learning',
        branches: ['Flexibility (Linh hoạt)', 'Cost-saving (Tiết kiệm)', 'Abundant resources (Tài liệu phong phú)', 'Your own idea (Ý của bạn)'],
      },
      hints: [
        'Mở ý bằng: There is no doubt that...',
        'Triển khai lần lượt: Firstly / Secondly / Moreover / Finally',
      ],
    },
  ],
  ielts: [
    {
      id: 'i1',
      part: 'Part 1 — Introduction',
      title: 'Work & Study',
      question:
        'Do you enjoy what you are currently studying or working on? What is the most challenging part of it?',
      hints: ['Trả lời trực tiếp + mở rộng 2-3 câu', 'Tránh lặp từ "very good/interesting"'],
    },
    {
      id: 'i2',
      part: 'Part 2 — Cue Card (1 phút chuẩn bị)',
      title: 'Describe a skill you want to learn',
      question:
        'Describe a useful skill you would like to learn in the future. You should say: what the skill is, how you would learn it, and why you want to learn it.',
      hasPrepTimer: true,
      hints: ['Ghi nhanh từ khóa trong 60 giây', 'Nói liên tục 1.5 - 2 phút theo 3-4 ý gợi ý'],
    },
    {
      id: 'i3',
      part: 'Part 3 — Two-way Discussion',
      title: 'Technology & Education',
      question:
        'Do you think artificial intelligence will eventually replace human teachers in the classroom? Why or why not?',
      hints: ['Nêu quan điểm cân bằng (On the one hand... On the other hand...)', 'Đưa ví dụ thực tế'],
    },
  ],
}

export default function SpeakingTab({
  apiKey,
  model = 'gemini-2.5-flash',
  onOpenSettings,
  onAddXP,
  onLaunchShadowing,
}) {
  const [track, setTrack] = useState('vstep')
  const [selectedId, setSelectedId] = useState('v1')
  const [customQuestion, setCustomQuestion] = useState('')
  const [transcript, setTranscript] = useState('')
  const [prepNotes, setPrepNotes] = useState('')
  const [isRecording, setIsRecording] = useState(false)
  const [prepLeft, setPrepLeft] = useState(0)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  const [shadowIdx, setShadowIdx] = useState(0)
  const [shadowSpoken, setShadowSpoken] = useState('')
  const [shadowRecording, setShadowRecording] = useState(false)
  const [speechRate, setSpeechRate] = useState(1.0)

  const recognitionRef = useRef(null)
  const prompts = SAMPLE_PROMPTS[track]
  const currentPrompt = prompts.find((p) => p.id === selectedId) ?? prompts[0]
  const activeQuestion = customQuestion.trim() || currentPrompt.question

  useEffect(() => {
    setSelectedId(SAMPLE_PROMPTS[track][0].id)
    setResult(null)
    setTranscript('')
    setPrepLeft(0)
  }, [track])

  useEffect(() => {
    if (prepLeft <= 0) return
    const t = setInterval(() => setPrepLeft((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(t)
  }, [prepLeft])

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop()
      window.speechSynthesis?.cancel()
    }
  }, [])

  const toggleRecording = (mode = 'answer') => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRec) {
      setError('Trình duyệt không hỗ trợ Web Speech API. Hãy dùng Chrome hoặc Edge.')
      return
    }

    const active = mode === 'answer' ? isRecording : shadowRecording
    if (active) {
      recognitionRef.current?.stop()
      setIsRecording(false)
      setShadowRecording(false)
      return
    }

    setError('')
    const rec = new SpeechRec()
    rec.lang = 'en-US'
    rec.continuous = true
    rec.interimResults = true

    rec.onresult = (e) => {
      let full = ''
      for (let i = 0; i < e.results.length; i++) {
        full += e.results[i][0].transcript + ' '
      }
      if (mode === 'answer') setTranscript(full.trim())
      else setShadowSpoken(full.trim())
    }

    rec.onerror = (e) => {
      setError(`Lỗi Mic (${e.error}). Hãy cấp quyền micro cho trình duyệt.`)
      setIsRecording(false)
      setShadowRecording(false)
    }

    rec.onend = () => {
      setIsRecording(false)
      setShadowRecording(false)
    }

    recognitionRef.current = rec
    rec.start()
    if (mode === 'answer') setIsRecording(true)
    else {
      setShadowSpoken('')
      setShadowRecording(true)
    }
  }

  const speakText = (text) => {
    if (!window.speechSynthesis) return
    window.speechSynthesis.cancel()
    const clean = text.replace(/\//g, ',')
    const u = new SpeechSynthesisUtterance(clean)
    u.lang = track === 'ielts' ? 'en-GB' : 'en-US'
    u.rate = speechRate
    window.speechSynthesis.speak(u)
  }

  const analyzeWithGemini = async () => {
    if (!apiKey) {
      setError('Bạn chưa nhập Gemini API Key. Hãy bấm vào nút Cài đặt (bánh răng) để thêm Key.')
      return
    }
    if (!transcript.trim()) {
      setError('Hãy bấm Mic nói câu trả lời (hoặc gõ nháp) trước khi chấm điểm nhé.')
      return
    }

    setLoading(true)
    setError('')
    setResult(null)
    setShadowIdx(0)
    setShadowSpoken('')

    const examTarget =
      track === 'vstep'
        ? 'VSTEP (thang điểm 0-10, quy đổi B1/B2/C1, nâng cấp lên mức B2-C1)'
        : 'IELTS Speaking (thang Band 0-9.0, nâng cấp lên Band 7.0-7.5)'

    const promptText = `Bạn là giám khảo ${examTarget}.
Đề bài: "${activeQuestion}"
Câu trả lời của thí sinh: "${transcript}"

Hãy trả về ĐÚNG định dạng JSON (không giải thích thêm bên ngoài JSON):
{
  "estimatedScore": "Ví dụ: B2 (7.5/10) hoặc Band 6.5",
  "strengths": ["Điểm tốt 1 bằng tiếng Việt", "Điểm tốt 2"],
  "weaknesses": ["Lỗi lặp từ / ngữ pháp / diễn đạt 1 bằng tiếng Việt", "Lỗi 2"],
  "upgradedParagraph": "Viết lại chính ý tưởng của thí sinh thành đoạn văn tiếng Anh tự nhiên, ăn điểm cao hơn (khoảng 4-5 câu).",
  "shadowSentences": [
    {
      "text": "Câu tiếng Anh 1 có thêm dấu ngắt nhịp / ở chỗ nghỉ hơi hợp lý",
      "vi": "Nghĩa tiếng Việt ngắn gọn của câu 1",
      "keywords": ["cụm từ ăn điểm 1", "cụm từ 2"]
    }
  ]
}`

    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
          apiKey
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: promptText }] }],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        }
      )
      const data = await res.json()
      if (!res.ok) throw new Error(data?.error?.message || 'Lỗi kết nối Gemini API')

      const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || ''
      const cleaned = raw.replace(/^```json\s*|\s*```$/g, '').trim()
      const parsed = JSON.parse(cleaned)
      setResult(parsed)
      playSuccessSound()
      onAddXP?.(20)
    } catch (err) {
      setError(`Không thể phân tích: ${err.message}`)
    } finally {
      setLoading(false)
    }
  }

  const currentShadow = result?.shadowSentences?.[shadowIdx]
  const shadowEval =
    currentShadow && shadowSpoken ? compareSpeech(currentShadow.text, shadowSpoken) : null

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-800">Phòng Speaking AI</h1>
          <p className="text-sm font-semibold text-duo-muted">
            Nói trước → AI chấm &amp; nâng cấp → Shadowing lại chính ý tưởng của bạn
          </p>
        </div>

        <div className="flex rounded-2xl border-2 border-duo-gray bg-white p-1">
          {['vstep', 'ielts'].map((t) => (
            <button
              key={t}
              onClick={() => setTrack(t)}
              className={`rounded-xl px-4 py-2 text-sm font-extrabold uppercase transition-all ${
                track === t ? 'bg-duo-green text-white shadow-sm' : 'text-duo-muted hover:text-slate-700'
              }`}
            >
              {t === 'vstep' ? 'VSTEP (B2–C1)' : 'IELTS (6.5–8.0)'}
            </button>
          ))}
        </div>
      </div>

      {/* Chọn đề mẫu */}
      <div className="grid gap-3 sm:grid-cols-3">
        {prompts.map((p) => (
          <button
            key={p.id}
            onClick={() => {
              setSelectedId(p.id)
              setCustomQuestion('')
              setPrepLeft(0)
            }}
            className={`rounded-2xl border-2 border-b-4 p-4 text-left transition-all active:translate-y-0.5 active:border-b-2 ${
              selectedId === p.id && !customQuestion
                ? 'border-duo-blue bg-sky-50'
                : 'border-duo-gray bg-white hover:bg-slate-50'
            }`}
          >
            <div className="text-xs font-extrabold uppercase text-duo-blue">{p.part}</div>
            <div className="mt-1 font-black text-slate-800">{p.title}</div>
          </button>
        ))}
      </div>

      {/* Đề bài & Bước 1: Ghi âm */}
      <div className="rounded-3xl border-2 border-duo-gray bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex-1">
            <span className="inline-block rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-800">
              ĐỀ BÀI ĐANG LUYỆN
            </span>
            <p className="mt-2 text-lg font-extrabold text-slate-800">{activeQuestion}</p>
            {!customQuestion && currentPrompt.options && (
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {currentPrompt.options.map((opt, i) => (
                  <div
                    key={i}
                    className="rounded-xl border-2 border-sky-200 bg-sky-50/70 px-3 py-2 text-center text-xs font-black text-sky-900"
                  >
                    Phương án {i + 1}: {opt}
                  </div>
                ))}
              </div>
            )}

            {!customQuestion && currentPrompt.mindmap && (
              <div className="mt-4 rounded-2xl border-2 border-emerald-200 bg-emerald-50/40 p-4">
                <div className="mb-2 flex items-center justify-center gap-1.5 text-[11px] font-black uppercase text-emerald-700">
                  <GitBranch className="h-3.5 w-3.5" /> Sơ đồ Mindmap VSTEP Part 3
                </div>
                <div className="flex flex-col items-center gap-3">
                  <div className="rounded-2xl border-2 border-emerald-500 bg-white px-4 py-2 text-center text-sm font-black text-emerald-900 shadow-xs">
                    {currentPrompt.mindmap.center}
                  </div>
                  <div className="grid w-full gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {currentPrompt.mindmap.branches.map((b, i) => (
                      <div
                        key={i}
                        className="rounded-xl border border-emerald-300 bg-white px-3 py-2 text-center text-xs font-extrabold text-slate-700"
                      >
                        {i + 1}. {b}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {!customQuestion && currentPrompt.hints && (
              <ul className="mt-3 space-y-1 text-xs font-semibold text-duo-muted">
                {currentPrompt.hints.map((h, i) => (
                  <li key={i}>• {h}</li>
                ))}
              </ul>
            )}

            {currentPrompt.hasPrepTimer && !customQuestion && (
              <textarea
                rows={2}
                value={prepNotes}
                onChange={(e) => setPrepNotes(e.target.value)}
                placeholder="Ghi chú nháp trong 1 phút chuẩn bị Cue Card (VD: keywords, ví dụ, cảm xúc)..."
                className="mt-3 w-full rounded-xl border-2 border-amber-200 bg-amber-50/50 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-amber-400"
              />
            )}
          </div>

          {currentPrompt.hasPrepTimer && !customQuestion && (
            <button
              onClick={() => setPrepLeft(prepLeft > 0 ? 0 : 60)}
              className="flex items-center gap-2 rounded-2xl border-2 border-b-4 border-amber-400 bg-amber-50 px-3.5 py-2 text-xs font-black text-amber-800"
            >
              <Timer className="h-4 w-4" />
              {prepLeft > 0 ? `Chuẩn bị: ${prepLeft}s` : 'Đếm 1 phút chuẩn bị'}
            </button>
          )}
        </div>

        <input
          type="text"
          value={customQuestion}
          onChange={(e) => setCustomQuestion(e.target.value)}
          placeholder="Hoặc dán câu hỏi Speaking riêng của bạn vào đây..."
          className="mt-4 w-full rounded-xl border-2 border-duo-gray px-3.5 py-2 text-sm font-semibold outline-none focus:border-duo-blue"
        />

        <div className="mt-5 space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => toggleRecording('answer')}
              className={`flex items-center gap-2 rounded-2xl border-2 border-b-4 px-5 py-3 text-sm font-black text-white transition-all active:translate-y-0.5 active:border-b-2 ${
                isRecording
                  ? 'animate-pulse border-red-700 bg-red-500'
                  : 'border-duo-green-dark bg-duo-green hover:brightness-105'
              }`}
            >
              {isRecording ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              {isRecording ? 'Đang nghe... Bấm để dừng' : 'Bấm Mic để trả lời'}
            </button>

            <button
              onClick={analyzeWithGemini}
              disabled={loading}
              className="flex items-center gap-2 rounded-2xl border-2 border-b-4 border-sky-700 bg-duo-blue px-5 py-3 text-sm font-black text-white hover:brightness-105 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {loading ? 'AI đang chấm & nâng cấp...' : 'Chấm điểm & Nâng cấp bằng AI'}
            </button>

            {transcript && (
              <button
                onClick={() => setTranscript('')}
                className="rounded-xl p-2.5 text-duo-muted hover:bg-slate-100"
                title="Xóa nháp"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
          </div>

          <textarea
            rows={4}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Nội dung bạn nói sẽ hiện ở đây (bạn có thể gõ hoặc sửa lại trước khi bấm chấm điểm)..."
            className="w-full rounded-2xl border-2 border-duo-gray bg-slate-50 p-3.5 text-sm font-semibold text-slate-800 outline-none focus:border-duo-blue"
          />

          {error && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-red-200 bg-red-50 p-3 text-xs font-bold text-red-700">
              <span className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </span>
              {!apiKey && onOpenSettings && (
                <button
                  onClick={onOpenSettings}
                  className="flex items-center gap-1 rounded-xl bg-red-600 px-3 py-1.5 text-xs font-extrabold text-white"
                >
                  <KeyRound className="h-3.5 w-3.5" /> Nhập API Key
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bước 2 & 3: Kết quả chấm + Mini Shadowing bản nâng cấp */}
      {result && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-5"
        >
          <div className="rounded-3xl border-2 border-duo-gray bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-black text-slate-800">Đánh giá từ Giám khảo AI</h2>
              <span className="rounded-2xl bg-duo-green/15 px-4 py-1.5 text-base font-black text-duo-green-dark">
                Ước tính: {result.estimatedScore}
              </span>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-emerald-50 p-4">
                <div className="text-xs font-black uppercase text-emerald-700">Điểm làm tốt</div>
                <ul className="mt-2 space-y-1.5 text-sm font-semibold text-slate-700">
                  {result.strengths?.map((s, i) => (
                    <li key={i}>✅ {s}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl bg-amber-50 p-4">
                <div className="text-xs font-black uppercase text-amber-800">Cần cải thiện</div>
                <ul className="mt-2 space-y-1.5 text-sm font-semibold text-slate-700">
                  {result.weaknesses?.map((w, i) => (
                    <li key={i}>💡 {w}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border-2 border-sky-100 bg-sky-50/60 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black uppercase text-duo-blue">
                  Bản nâng cấp chuẩn Band 7.0+ / B2–C1
                </span>
                <button
                  onClick={() => speakText(result.upgradedParagraph)}
                  className="flex items-center gap-1.5 rounded-xl bg-duo-blue px-3 py-1.5 text-xs font-extrabold text-white"
                >
                  <Volume2 className="h-3.5 w-3.5" /> Nghe cả đoạn
                </button>
              </div>
              <p className="mt-2 text-sm font-bold leading-relaxed text-slate-800">
                {result.upgradedParagraph}
              </p>

              {onLaunchShadowing && result.shadowSentences?.length > 0 && (
                <div className="mt-4 flex justify-end">
                  <button
                    onClick={() =>
                      onLaunchShadowing({
                        id: `speaking-upgrade-${Date.now()}`,
                        track: track === 'ielts' ? 'IELTS' : 'VSTEP',
                        level: result.estimatedScore || (track === 'ielts' ? 'Band 7.0+' : 'B2–C1'),
                        unit: 'Speaking AI Upgrade',
                        title: `Bản nâng cấp: ${currentPrompt.title}`,
                        source: 'Gemini Speaking AI',
                        sentences: result.shadowSentences.map((s) => ({
                          text: s.text,
                          vi: s.vi || '',
                          keywords: s.keywords || [],
                          vocab: s.vocab || {},
                        })),
                      })
                    }
                    className="flex items-center gap-2 rounded-2xl border-2 border-b-4 border-duo-green-dark bg-duo-green px-5 py-2.5 text-sm font-black text-white hover:brightness-105 active:translate-y-0.5 active:border-b-2"
                  >
                    Shadowing ngay bản nâng cấp này
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {currentShadow && (
            <div className="rounded-3xl border-2 border-emerald-300 bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-black text-emerald-700">
                  Shadowing lại bản nâng cấp ({shadowIdx + 1}/{result.shadowSentences.length})
                </h3>
                <div className="flex items-center gap-2">
                  {[0.75, 1.0, 1.15].map((r) => (
                    <button
                      key={r}
                      onClick={() => setSpeechRate(r)}
                      className={`rounded-lg px-2 py-1 text-xs font-extrabold ${
                        speechRate === r ? 'bg-duo-blue text-white' : 'bg-slate-100 text-duo-muted'
                      }`}
                    >
                      {r}x
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 rounded-2xl bg-slate-50 p-4">
                <p className="text-lg font-extrabold leading-relaxed text-slate-800">
                  {shadowEval
                    ? shadowEval.tokens.map((tk, i) => (
                        <span
                          key={i}
                          className={`mr-1.5 inline-block ${
                            tk.status === 'good'
                              ? 'text-emerald-600'
                              : tk.status === 'warn'
                              ? 'text-amber-500'
                              : tk.status === 'bad'
                              ? 'text-red-500 underline decoration-wavy'
                              : 'text-slate-400'
                          }`}
                        >
                          {tk.raw}
                        </span>
                      ))
                    : currentShadow.text}
                </p>
                <p className="mt-2 text-sm font-semibold text-duo-muted">{currentShadow.vi}</p>
                {currentShadow.keywords?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {currentShadow.keywords.map((kw, i) => (
                      <span
                        key={i}
                        className="rounded-lg bg-amber-100 px-2.5 py-0.5 text-xs font-extrabold text-amber-800"
                      >
                        ★ {kw}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => speakText(currentShadow.text)}
                    className="flex items-center gap-1.5 rounded-2xl border-2 border-b-4 border-duo-gray bg-white px-4 py-2.5 text-sm font-black text-duo-ink"
                  >
                    <Volume2 className="h-4 w-4 text-duo-blue" /> Nghe mẫu
                  </button>

                  <button
                    onClick={() => toggleRecording('shadow')}
                    className={`flex items-center gap-1.5 rounded-2xl border-2 border-b-4 px-4 py-2.5 text-sm font-black text-white ${
                      shadowRecording
                        ? 'animate-pulse border-red-700 bg-red-500'
                        : 'border-duo-green-dark bg-duo-green'
                    }`}
                  >
                    {shadowRecording ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                    {shadowRecording ? 'Dừng' : 'Đọc đuổi'}
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  {shadowEval && (
                    <span
                      className={`flex items-center gap-1 text-sm font-black ${
                        shadowEval.score >= 80 ? 'text-emerald-600' : 'text-amber-600'
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {shadowEval.score}%
                    </span>
                  )}

                  {shadowIdx < result.shadowSentences.length - 1 && (
                    <button
                      onClick={() => {
                        setShadowIdx((i) => i + 1)
                        setShadowSpoken('')
                      }}
                      className="rounded-2xl border-2 border-b-4 border-sky-700 bg-duo-blue px-4 py-2.5 text-sm font-black text-white"
                    >
                      Câu tiếp →
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </div>
  )
}

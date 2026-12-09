import { useState, useEffect, useRef, useMemo } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Eraser,
  Eye,
  EyeOff,
  Headphones,
  Highlighter,
  Mic,
  Play,
  RotateCcw,
  ShieldAlert,
  Square,
  Upload,
  Volume2,
  X,
} from 'lucide-react'
import defaultExamData from '../data/examData.json'
import { compareSpeech } from '../utils/speech.js'
import { playErrorSound, playSuccessSound } from '../utils/sound.js'

const SAMPLE_JSON_SCHEMA = `{
  "track": "ielts",
  "title": "Cambridge IELTS — Custom Test",
  "type": "Reading",
  "durationSeconds": 600,
  "paragraphs": [
    "Đoạn văn 1 của bài đọc hoặc transcript...",
    "Đoạn văn 2..."
  ],
  "questions": [
    {
      "id": "q1",
      "prompt": "1. Câu hỏi kiểm tra...",
      "options": ["TRUE", "FALSE", "NOT GIVEN"],
      "answer": "TRUE",
      "trapReason": "Giải thích lý do dễ dính bẫy...",
      "answerExcerpt": "Câu chứa đáp án trong bài để luyện Shadowing."
    }
  ]
}`

function renderHighlightedParagraph(text, phrases) {
  if (!phrases.length) return text
  const escaped = phrases
    .filter((p) => p.length >= 2)
    .sort((a, b) => b.length - a.length)
    .map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  if (!escaped.length) return text
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi')
  const parts = text.split(regex)
  return parts.map((part, idx) =>
    phrases.some((p) => p.toLowerCase() === part.toLowerCase()) ? (
      <mark key={idx} className="rounded bg-yellow-300/80 px-0.5 text-slate-900">
        {part}
      </mark>
    ) : (
      <span key={idx}>{part}</span>
    )
  )
}

export default function ExamTab({
  trapVault = [],
  customExams = [],
  onAddCustomExam,
  onAddTraps,
  onRemoveTrap,
  onAddXP,
  onLaunchShadowing,
}) {
  const [subTab, setSubTab] = useState('simulator') // 'simulator' | 'traps'
  const [track, setTrack] = useState('ielts')
  const [examIdx, setExamIdx] = useState(0)
  const [answers, setAnswers] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [highlightedPhrases, setHighlightedPhrases] = useState([])
  const [highlightHint, setHighlightHint] = useState('')
  const [timeLeft, setTimeLeft] = useState(600)

  // Listening Simulator Audio State
  const [isPlayingAudio, setIsPlayingAudio] = useState(false)
  const [audioRate, setAudioRate] = useState(1.0)
  const [showTranscript, setShowTranscript] = useState(false)

  // JSON Importer Modal
  const [jsonModalOpen, setJsonModalOpen] = useState(false)
  const [jsonDraft, setJsonDraft] = useState('')
  const [jsonError, setJsonError] = useState('')

  // Trap Vault Mini-Shadowing
  const [activeTrapId, setActiveTrapId] = useState(null)
  const [trapSpoken, setTrapSpoken] = useState('')
  const [isRecording, setIsRecording] = useState(false)
  const [clearedTrapIds, setClearedTrapIds] = useState({})

  const recognitionRef = useRef(null)
  const passageRef = useRef(null)

  const examsForTrack = useMemo(() => {
    const builtIn = defaultExamData[track] || []
    const custom = customExams.filter((e) => (e.track || 'ielts').toLowerCase() === track)
    return [...builtIn, ...custom]
  }, [track, customExams])

  const exam = examsForTrack[examIdx] ?? examsForTrack[0]

  useEffect(() => {
    setExamIdx(0)
  }, [track])

  useEffect(() => {
    window.speechSynthesis?.cancel()
    setIsPlayingAudio(false)
    setAnswers({})
    setSubmitted(false)
    setHighlightedPhrases([])
    setShowTranscript(false)
    setTimeLeft(exam?.durationSeconds || 600)
  }, [exam?.id])

  useEffect(() => {
    if (subTab !== 'simulator' || submitted || timeLeft <= 0) return
    const t = setInterval(() => setTimeLeft((s) => Math.max(0, s - 1)), 1000)
    return () => clearInterval(t)
  }, [subTab, submitted, timeLeft])

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop()
      window.speechSynthesis?.cancel()
    }
  }, [])

  const handleHighlightSelection = () => {
    const sel = window.getSelection()?.toString()?.trim()
    if (!sel || sel.length < 2) {
      setHighlightHint('Hãy kéo chuột bôi đen 1 từ/cụm từ trong bài đọc rồi bấm nút này.')
      setTimeout(() => setHighlightHint(''), 2500)
      return
    }
    setHighlightedPhrases((prev) => (prev.includes(sel) ? prev : [...prev, sel]))
    window.getSelection()?.removeAllRanges()
    setHighlightHint('')
  }

  const toggleListeningAudio = () => {
    if (!window.speechSynthesis || !exam) return
    if (isPlayingAudio) {
      window.speechSynthesis.cancel()
      setIsPlayingAudio(false)
      return
    }
    window.speechSynthesis.cancel()
    const fullAudioText = exam.paragraphs.join(' ')
    const u = new SpeechSynthesisUtterance(fullAudioText)
    u.lang = track === 'ielts' ? 'en-GB' : 'en-US'
    u.rate = audioRate
    u.onend = () => setIsPlayingAudio(false)
    u.onerror = () => setIsPlayingAudio(false)
    setIsPlayingAudio(true)
    window.speechSynthesis.speak(u)
  }

  const handleSubmit = () => {
    window.speechSynthesis?.cancel()
    setIsPlayingAudio(false)
    setSubmitted(true)
    if (exam.type === 'Listening') setShowTranscript(true)

    const wrongTraps = []
    let correctCount = 0

    exam.questions.forEach((q) => {
      if (answers[q.id] === q.answer) {
        correctCount++
      } else {
        wrongTraps.push({
          id: `${exam.id}-${q.id}`,
          track: track.toUpperCase(),
          examType: exam.type || 'Reading',
          prompt: q.prompt,
          correctAnswer: q.answer,
          userAnswer: answers[q.id] || 'Chưa chọn',
          trapReason: q.trapReason,
          answerExcerpt: q.answerExcerpt,
        })
      }
    })

    if (wrongTraps.length > 0) {
      playErrorSound()
      onAddTraps?.(wrongTraps)
    } else {
      playSuccessSound()
    }

    onAddXP?.(correctCount * 20)
  }

  const handleImportJson = () => {
    setJsonError('')
    try {
      const parsed = JSON.parse(jsonDraft)
      if (!parsed.title || !Array.isArray(parsed.paragraphs) || !Array.isArray(parsed.questions)) {
        throw new Error('JSON cần có "title", mảng "paragraphs" và mảng "questions".')
      }
      const normalized = {
        ...parsed,
        id: parsed.id || `custom-exam-${Date.now()}`,
        track: (parsed.track || track).toLowerCase() === 'vstep' ? 'vstep' : 'ielts',
        type: parsed.type === 'Listening' ? 'Listening' : 'Reading',
        durationSeconds: Number(parsed.durationSeconds) || 600,
      }
      onAddCustomExam?.(normalized)
      setTrack(normalized.track)
      setJsonDraft('')
      setJsonModalOpen(false)
      playSuccessSound()
    } catch (err) {
      setJsonError(`Lỗi JSON: ${err.message}`)
    }
  }

  const handleJsonFileUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setJsonDraft(String(reader.result || ''))
    reader.readAsText(file)
  }

  const correctTotal = exam.questions.filter((q) => answers[q.id] === q.answer).length
  const ratio = correctTotal / exam.questions.length
  const estimatedBand =
    track === 'ielts'
      ? `Band ${(5.0 + ratio * 3.5).toFixed(1)}`
      : `${(4.0 + ratio * 6.0).toFixed(1)}/10 (${ratio >= 0.75 ? 'C1' : ratio >= 0.5 ? 'B2' : 'B1'})`

  const formatTime = (s) => {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
  }

  const speak = (text) => {
    if (!window.speechSynthesis) return
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = track === 'ielts' ? 'en-GB' : 'en-US'
    window.speechSynthesis.speak(u)
  }

  const toggleTrapMic = (trap) => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRec) return
    if (isRecording && activeTrapId === trap.id) {
      recognitionRef.current?.stop()
      setIsRecording(false)
      return
    }
    recognitionRef.current?.stop()
    setActiveTrapId(trap.id)
    setTrapSpoken('')
    const rec = new SpeechRec()
    rec.lang = 'en-US'
    rec.continuous = true
    rec.interimResults = true
    let latest = ''
    rec.onresult = (e) => {
      let full = ''
      for (let i = 0; i < e.results.length; i++) full += e.results[i][0].transcript + ' '
      latest = full.trim()
      setTrapSpoken(latest)
    }
    rec.onend = () => {
      setIsRecording(false)
      if (latest) {
        const res = compareSpeech(trap.answerExcerpt, latest)
        if (res.score >= 85) {
          playSuccessSound()
          setClearedTrapIds((prev) => ({ ...prev, [trap.id]: true }))
          onAddXP?.(15)
        }
      }
    }
    rec.onerror = () => setIsRecording(false)
    recognitionRef.current = rec
    rec.start()
    setIsRecording(true)
  }

  return (
    <section className="mx-auto max-w-5xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black">Phòng thi giả lập &amp; Sổ Bắt Bẫy</h1>
          <p className="text-sm font-semibold text-duo-muted">
            Computer-delivered Reading &amp; Listening (IELTS &amp; VSTEP) + Tự động gom bẫy vào Trap Vault
          </p>
        </div>

        <div className="flex rounded-2xl border-2 border-duo-gray bg-white p-1">
          <button
            onClick={() => setSubTab('simulator')}
            className={`rounded-xl px-4 py-2 text-xs font-black ${
              subTab === 'simulator' ? 'bg-duo-blue text-white' : 'text-duo-muted'
            }`}
          >
            Phòng thi Simulator
          </button>
          <button
            onClick={() => setSubTab('traps')}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black ${
              subTab === 'traps' ? 'bg-amber-500 text-white' : 'text-duo-muted'
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5" /> Sổ Bắt Bẫy ({trapVault.length})
          </button>
        </div>
      </div>

      {/* SUB-TAB 1: SIMULATOR */}
      {subTab === 'simulator' && (
        <div className="space-y-4">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-duo-gray bg-white px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              {['ielts', 'vstep'].map((t) => (
                <button
                  key={t}
                  onClick={() => setTrack(t)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-black uppercase ${
                    track === t ? 'bg-duo-green text-white' : 'bg-slate-100 text-duo-muted'
                  }`}
                >
                  {t}
                </button>
              ))}

              <button
                onClick={() => setJsonModalOpen(true)}
                className="flex items-center gap-1 rounded-xl border border-duo-blue/40 bg-sky-50 px-3 py-1.5 text-xs font-black text-duo-blue hover:bg-sky-100"
              >
                <Upload className="h-3.5 w-3.5" /> Nạp đề JSON
              </button>
            </div>

            <div className="flex items-center gap-3">
              <span
                className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black ${
                  timeLeft < 60 ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-duo-ink'
                }`}
              >
                <Clock className="h-4 w-4 text-duo-blue" /> {formatTime(timeLeft)}
              </span>

              {!submitted ? (
                <button
                  onClick={handleSubmit}
                  className="rounded-xl border-2 border-b-4 border-duo-green-dark bg-duo-green px-4 py-1.5 text-xs font-black text-white active:translate-y-0.5 active:border-b-2"
                >
                  Nộp bài
                </button>
              ) : (
                <button
                  onClick={() => {
                    setAnswers({})
                    setSubmitted(false)
                    setTimeLeft(exam.durationSeconds)
                    if (exam.type === 'Listening') setShowTranscript(false)
                  }}
                  className="flex items-center gap-1 rounded-xl border-2 border-duo-gray px-3 py-1.5 text-xs font-black"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Làm lại
                </button>
              )}
            </div>
          </div>

          {/* Exam Selector Pills (Reading / Listening / Custom) */}
          <div className="flex flex-wrap gap-2">
            {examsForTrack.map((ex, i) => {
              const active = i === examIdx
              const Icon = ex.type === 'Listening' ? Headphones : BookOpen
              return (
                <button
                  key={ex.id}
                  onClick={() => setExamIdx(i)}
                  className={`flex items-center gap-1.5 rounded-2xl border-2 px-3.5 py-2 text-xs font-black transition-colors ${
                    active
                      ? 'border-duo-blue bg-sky-50 text-duo-blue'
                      : 'border-duo-gray bg-white text-duo-muted hover:text-duo-ink'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{ex.type}:</span>
                  <span className="max-w-[220px] truncate">{ex.title}</span>
                </button>
              )
            })}
          </div>

          {submitted && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-sky-200 bg-sky-50 p-4">
              <div>
                <div className="text-xs font-extrabold uppercase text-duo-blue">
                  Kết quả dự kiến ({exam.type})
                </div>
                <div className="text-xl font-black text-duo-ink">
                  Đúng {correctTotal}/{exam.questions.length} câu — {estimatedBand}
                </div>
              </div>
              {correctTotal < exam.questions.length && (
                <button
                  onClick={() => setSubTab('traps')}
                  className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-black text-white"
                >
                  <AlertTriangle className="h-4 w-4" /> Mở Sổ Bắt Bẫy xem{' '}
                  {exam.questions.length - correctTotal} câu sai
                </button>
              )}
            </div>
          )}

          {/* Split-screen Computer-based Layout */}
          <div className="grid gap-4 lg:grid-cols-2">
            {/* Left Panel: Reading Passage OR Listening Player + Transcript */}
            <div
              ref={passageRef}
              className="duo-scroll max-h-[560px] space-y-4 overflow-y-auto rounded-3xl border-2 border-duo-gray bg-white p-5"
            >
              {exam.type === 'Listening' ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-duo-gray pb-3">
                    <span className="flex items-center gap-1.5 text-xs font-black uppercase text-duo-blue">
                      <Headphones className="h-4 w-4" /> Audio giả lập ({track.toUpperCase()} Listening)
                    </span>
                    <div className="flex items-center gap-1">
                      {[0.9, 1.0, 1.15].map((r) => (
                        <button
                          key={r}
                          onClick={() => setAudioRate(r)}
                          className={`rounded-lg px-2 py-0.5 text-[11px] font-black ${
                            audioRate === r ? 'bg-duo-blue text-white' : 'bg-slate-100 text-duo-muted'
                          }`}
                        >
                          {r}x
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl border-2 border-sky-200 bg-sky-50/70 p-4 text-center">
                    <button
                      onClick={toggleListeningAudio}
                      className={`mx-auto flex items-center gap-2 rounded-2xl border-2 border-b-4 px-6 py-3 text-sm font-black text-white ${
                        isPlayingAudio
                          ? 'animate-pulse border-red-700 bg-red-500'
                          : 'border-sky-700 bg-duo-blue hover:brightness-105'
                      }`}
                    >
                      {isPlayingAudio ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                      {isPlayingAudio ? 'Đang phát Audio... Bấm dừng' : 'Phát bài nghe Listening'}
                    </button>
                    <p className="mt-2 text-xs font-semibold text-duo-muted">
                      Nghe kỹ các từ chuyển ý (but, although, previously...) để tránh bẫy quay xe!
                    </p>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase text-duo-muted">
                      Tapescript {submitted ? '(Đã mở sau khi nộp bài)' : '(Ẩn khi đang thi)'}
                    </span>
                    <button
                      onClick={() => setShowTranscript((s) => !s)}
                      className="flex items-center gap-1 rounded-xl border border-duo-gray px-2.5 py-1 text-xs font-black text-duo-ink hover:bg-slate-50"
                    >
                      {showTranscript ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      {showTranscript ? 'Ẩn Transcript' : 'Xem Transcript'}
                    </button>
                  </div>

                  {showTranscript ? (
                    <div className="space-y-3">
                      {exam.paragraphs.map((p, i) => (
                        <p key={i} className="rounded-xl bg-slate-50 p-3 text-sm font-semibold leading-relaxed text-slate-700">
                          {p}
                        </p>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-2xl border-2 border-dashed border-duo-gray p-6 text-center text-xs font-bold text-duo-muted">
                      Transcript đang ẩn giống phòng thi thật. Bấm nút <strong>Phát bài nghe</strong> và chọn đáp án ở khung bên phải!
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-duo-gray pb-2">
                    <span className="text-xs font-black uppercase text-duo-muted">
                      Bài đọc — Bôi đen chữ để Highlight
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleHighlightSelection}
                        className="flex items-center gap-1 rounded-xl bg-amber-100 px-2.5 py-1 text-xs font-black text-amber-800 hover:bg-amber-200"
                      >
                        <Highlighter className="h-3.5 w-3.5" /> Highlight đoạn bôi đen
                      </button>
                      {highlightedPhrases.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setHighlightedPhrases([])}
                          className="flex items-center gap-1 rounded-xl bg-slate-100 px-2 py-1 text-xs font-bold text-duo-muted hover:bg-slate-200"
                          title="Xóa tất cả highlight"
                        >
                          <Eraser className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {highlightHint && (
                    <p className="rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800">
                      {highlightHint}
                    </p>
                  )}

                  {exam.paragraphs.map((p, i) => (
                    <p
                      key={i}
                      className="rounded-xl p-2 text-sm font-semibold leading-relaxed text-slate-700 selection:bg-yellow-200"
                    >
                      {renderHighlightedParagraph(p, highlightedPhrases)}
                    </p>
                  ))}
                </>
              )}
            </div>

            {/* Right Panel: Questions */}
            <div className="duo-scroll max-h-[560px] space-y-4 overflow-y-auto rounded-3xl border-2 border-duo-gray bg-white p-5">
              <div className="flex items-center justify-between border-b border-duo-gray pb-2 text-xs font-black uppercase text-duo-muted">
                <span>Câu hỏi ({exam.questions.length} câu)</span>
                <span>Đã chọn: {Object.keys(answers).length}/{exam.questions.length}</span>
              </div>

              {exam.questions.map((q) => {
                const picked = answers[q.id]
                const isCorrect = picked === q.answer
                return (
                  <div key={q.id} className="space-y-2 rounded-2xl border border-duo-gray p-4">
                    <p className="text-sm font-extrabold text-duo-ink">{q.prompt}</p>
                    <div className="space-y-1.5">
                      {q.options.map((opt) => {
                        const selected = picked === opt
                        let optStyle = 'border-duo-gray bg-white hover:bg-slate-50'
                        if (submitted) {
                          if (opt === q.answer) optStyle = 'border-duo-green bg-emerald-50 text-emerald-800'
                          else if (selected && !isCorrect) optStyle = 'border-red-400 bg-red-50 text-red-700'
                        } else if (selected) {
                          optStyle = 'border-duo-blue bg-sky-50 text-duo-blue'
                        }

                        return (
                          <button
                            key={opt}
                            disabled={submitted}
                            onClick={() => setAnswers((a) => ({ ...a, [q.id]: opt }))}
                            className={`block w-full rounded-xl border-2 px-3.5 py-2 text-left text-xs font-bold transition-colors ${optStyle}`}
                          >
                            {opt}
                          </button>
                        )
                      })}
                    </div>

                    {submitted && (
                      <p className="mt-2 rounded-xl bg-amber-50 p-2.5 text-xs font-semibold text-amber-900">
                        💡 {q.trapReason}
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: TRAP VAULT */}
      {subTab === 'traps' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-bold text-amber-800">
            🛡️ Sổ Bắt Bẫy: Đọc đuổi (Shadowing) lại đúng câu chứa đáp án đạt <strong>≥ 85%</strong> để gỡ bẫy và nhận +15 XP!
          </div>

          {trapVault.length === 0 ? (
            <div className="rounded-3xl border-2 border-dashed border-duo-gray p-8 text-center text-sm font-bold text-duo-muted">
              Chưa có bẫy nào trong Sổ Bắt Bẫy! Khi bạn làm sai ở Phòng thi Simulator, câu đó sẽ tự động lưu vào đây để luyện Shadowing lại đoạn chứa đáp án.
            </div>
          ) : (
            trapVault.map((trap) => {
              const isShadowing = activeTrapId === trap.id
              const evalRes = isShadowing && trapSpoken ? compareSpeech(trap.answerExcerpt, trapSpoken) : null
              const isCleared = Boolean(clearedTrapIds[trap.id]) || (evalRes && evalRes.score >= 85)

              return (
                <div
                  key={trap.id}
                  className={`rounded-3xl border-2 bg-white p-5 ${
                    isCleared ? 'border-emerald-300' : 'border-amber-200'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-lg bg-amber-100 px-2 py-0.5 text-[11px] font-black text-amber-800">
                          {trap.track} · {trap.examType || 'Reading'} TRAP
                        </span>
                        {isCleared && (
                          <span className="rounded-lg bg-emerald-100 px-2 py-0.5 text-[11px] font-black text-emerald-700">
                            ✅ ĐÃ GỠ BẪY (≥ 85%)
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 text-sm font-black text-duo-ink">{trap.prompt}</h3>
                      <p className="mt-1 text-xs font-bold text-red-600">
                        Bạn chọn: {trap.userAnswer} → Đáp án đúng: {trap.correctAnswer}
                      </p>
                      <p className="mt-2 rounded-xl bg-amber-50 p-2.5 text-xs font-semibold text-amber-900">
                        {trap.trapReason}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 rounded-2xl bg-slate-50 p-3.5">
                    <div className="text-[11px] font-extrabold uppercase text-duo-blue">
                      Đoạn chứa đáp án (Shadowing cho quen tai &amp; nhớ sâu)
                    </div>
                    <p className="mt-1 text-sm font-extrabold text-slate-800">
                      {evalRes
                        ? evalRes.tokens.map((tk, i) => (
                            <span
                              key={i}
                              className={`mr-1 inline-block ${
                                tk.status === 'good'
                                  ? 'text-emerald-600'
                                  : tk.status === 'warn'
                                  ? 'text-amber-500'
                                  : 'text-red-500'
                              }`}
                            >
                              {tk.raw}
                            </span>
                          ))
                        : trap.answerExcerpt}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => speak(trap.answerExcerpt)}
                        className="flex items-center gap-1 rounded-xl border border-duo-gray bg-white px-3 py-1.5 text-xs font-black text-duo-ink"
                      >
                        <Volume2 className="h-3.5 w-3.5 text-duo-blue" /> Nghe đoạn này
                      </button>

                      <button
                        onClick={() => toggleTrapMic(trap)}
                        className={`flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-black text-white ${
                          isRecording && isShadowing ? 'animate-pulse bg-red-500' : 'bg-duo-green'
                        }`}
                      >
                        {isRecording && isShadowing ? <Square className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                        {isRecording && isShadowing ? 'Dừng' : 'Shadowing đoạn chứa đáp án'}
                      </button>

                      {onLaunchShadowing && (
                        <button
                          onClick={() =>
                            onLaunchShadowing({
                              id: `trap-shadow-${trap.id}`,
                              track: trap.track === 'VSTEP' ? 'VSTEP' : 'IELTS',
                              level: 'Trap Vault',
                              unit: 'Gỡ bẫy phòng thi',
                              title: `Gỡ bẫy: ${trap.prompt.slice(0, 48)}`,
                              source: 'Sổ Bắt Bẫy (Trap Vault)',
                              sentences: [
                                {
                                  text: trap.answerExcerpt,
                                  vi: trap.trapReason,
                                  keywords: [],
                                  vocab: {},
                                },
                              ],
                            })
                          }
                          className="flex items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-black text-duo-blue hover:bg-sky-100"
                        >
                          Mở Shadowing đầy đủ <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      )}

                      {evalRes && (
                        <span
                          className={`flex items-center gap-1 text-xs font-black ${
                            evalRes.score >= 85 ? 'text-emerald-700' : 'text-amber-600'
                          }`}
                        >
                          <CheckCircle2 className="h-4 w-4" /> {evalRes.score}%
                        </span>
                      )}

                      <button
                        onClick={() => onRemoveTrap?.(trap.id)}
                        className={`ml-auto rounded-xl px-3 py-1.5 text-xs font-black ${
                          isCleared
                            ? 'bg-duo-green text-white'
                            : 'text-duo-muted hover:bg-slate-100'
                        }`}
                      >
                        {isCleared ? 'Xóa khỏi Sổ Bẫy ✓' : 'Đã hiểu bẫy ✓'}
                      </button>
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}

      {/* MODAL: IMPORT CUSTOM EXAM JSON */}
      {jsonModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl border-2 border-duo-gray bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black text-duo-ink">Nạp đề thi Cambridge / VSTEP (JSON)</h2>
              <button
                onClick={() => setJsonModalOpen(false)}
                className="rounded-xl p-1.5 text-duo-muted hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <label className="cursor-pointer rounded-xl border-2 border-duo-blue/40 bg-sky-50 px-3 py-1.5 text-xs font-black text-duo-blue hover:bg-sky-100">
                Chọn file .json từ máy
                <input type="file" accept=".json,application/json" onChange={handleJsonFileUpload} className="hidden" />
              </label>
              <button
                type="button"
                onClick={() => setJsonDraft(SAMPLE_JSON_SCHEMA)}
                className="text-xs font-black text-duo-muted underline hover:text-duo-ink"
              >
                Chèn mẫu JSON chuẩn
              </button>
            </div>

            <textarea
              rows={9}
              value={jsonDraft}
              onChange={(e) => setJsonDraft(e.target.value)}
              placeholder="Dán nội dung JSON đề thi vào đây..."
              className="mt-3 w-full rounded-2xl border-2 border-duo-gray bg-slate-50 p-3 font-mono text-xs outline-none focus:border-duo-blue"
            />

            {jsonError && (
              <p className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-xs font-bold text-red-700">
                {jsonError}
              </p>
            )}

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setJsonModalOpen(false)}
                className="rounded-2xl border-2 border-duo-gray px-4 py-2 text-xs font-black text-duo-muted"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleImportJson}
                className="rounded-2xl border-2 border-b-4 border-duo-green-dark bg-duo-green px-5 py-2 text-xs font-black text-white"
              >
                Nạp vào Phòng thi
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

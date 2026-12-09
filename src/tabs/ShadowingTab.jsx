import { useMemo, useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Flame,
  Gauge,
  Heart,
  Lock,
  Mic,
  Plus,
  RotateCcw,
  Sparkles,
  Square,
  Trophy,
  Unlock,
  Volume2,
  BookmarkPlus,
  X,
  Zap,
} from 'lucide-react'
import defaultLessons from '../data/lessons.json'
import Mascot from '../components/Mascot.jsx'
import { compareSpeech, calculateWPM } from '../utils/speech.js'
import { playErrorSound, playLevelUpSound, playSuccessSound } from '../utils/sound.js'

const TRACKS = ['IELTS', 'VSTEP']
const ZIGZAG_OFFSETS = ['translate-x-0', 'sm:translate-x-10', 'sm:translate-x-16', 'sm:translate-x-8', 'translate-x-0', 'sm:-translate-x-10']

export default function ShadowingTab({
  customLessons = [],
  completedLessons = [],
  hearts = 5,
  unlimitedHearts = false,
  unlockAll = false,
  launchLesson = null,
  onConsumeLaunchLesson,
  onLoseHeart,
  onCompleteLesson,
  onAddXP,
  onSaveFlashcard,
  onLogPronunciationError,
  onOpenImporter,
  onOpenSettings,
}) {
  const [track, setTrack] = useState('IELTS')
  const [activeLesson, setActiveLesson] = useState(null)
  const [mode, setMode] = useState('step') // 'step' | 'boss'
  const [sentenceIdx, setSentenceIdx] = useState(0)

  // Audio & Controls
  const [speechRate, setSpeechRate] = useState(1.0)
  const [accent, setAccent] = useState('en-GB')
  const [fadeOut, setFadeOut] = useState(false)

  // Recording & Evaluation
  const [isRecording, setIsRecording] = useState(false)
  const [spokenText, setSpokenText] = useState('')
  const [evalResult, setEvalResult] = useState(null)
  const [combo, setCombo] = useState(0)
  const [wpm, setWpm] = useState(0)
  const [micError, setMicError] = useState('')
  const [lessonFinished, setLessonFinished] = useState(false)

  // Word popup for Flashcard
  const [selectedWord, setSelectedWord] = useState(null)
  const [savedToast, setSavedToast] = useState('')
  const [karaokeWordIdx, setKaraokeWordIdx] = useState(-1)
  const [liveWpm, setLiveWpm] = useState(0)

  const recognitionRef = useRef(null)
  const startTimeRef = useRef(null)

  const allLessons = useMemo(
    () => [...defaultLessons, ...customLessons].filter((l) => l.track === track),
    [customLessons, track]
  )

  useEffect(() => {
    setAccent(track === 'IELTS' ? 'en-GB' : 'en-US')
  }, [track])

  useEffect(() => {
    if (launchLesson) {
      if (launchLesson.track && TRACKS.includes(launchLesson.track)) {
        setTrack(launchLesson.track)
      }
      startLesson(launchLesson, 'step')
      onConsumeLaunchLesson?.()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [launchLesson])

  useEffect(() => {
    if (!isRecording || !spokenText.trim() || !startTimeRef.current) {
      setLiveWpm(0)
      return
    }
    setLiveWpm(calculateWPM(spokenText, Date.now() - startTimeRef.current))
  }, [isRecording, spokenText])

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop()
      window.speechSynthesis?.cancel()
    }
  }, [])

  const currentSentence = activeLesson?.sentences?.[sentenceIdx]
  const bossFullText = activeLesson
    ? activeLesson.sentences.map((s) => s.text.replace(/\s*\/\s*/g, ' ')).join(' ')
    : ''

  const targetText = mode === 'boss' ? bossFullText : currentSentence?.text || ''

  const startLesson = (lesson, lessonMode = 'step') => {
    window.speechSynthesis?.cancel()
    recognitionRef.current?.stop()
    setActiveLesson(lesson)
    setMode(lessonMode)
    setSentenceIdx(0)
    setSpokenText('')
    setEvalResult(null)
    setCombo(0)
    setWpm(0)
    setMicError('')
    setLessonFinished(false)
    setSelectedWord(null)
  }

  const speakSentence = (text) => {
    if (!window.speechSynthesis) return
    window.speechSynthesis.cancel()
    const clean = text.replace(/\s*\/\s*/g, ', ')
    const u = new SpeechSynthesisUtterance(clean)
    u.lang = accent
    u.rate = speechRate
    setKaraokeWordIdx(-1)
    u.onboundary = (e) => {
      if (e.name === 'word') {
        const spokenSoFar = clean.slice(0, e.charIndex).trim()
        const idx = spokenSoFar ? spokenSoFar.split(/\s+/).length : 0
        setKaraokeWordIdx(idx)
      }
    }
    u.onend = () => setKaraokeWordIdx(-1)
    u.onerror = () => setKaraokeWordIdx(-1)
    window.speechSynthesis.speak(u)
  }

  const evaluateAttempt = (spoken) => {
    if (!spoken.trim()) return
    const result = compareSpeech(targetText, spoken)
    setEvalResult(result)

    const elapsed = startTimeRef.current ? Date.now() - startTimeRef.current : 0
    const computedWpm = calculateWPM(spoken, elapsed)
    setWpm(computedWpm)

    if (result.wrongWords?.length > 0 && onLogPronunciationError) {
      onLogPronunciationError(result.wrongWords)
    }

    if (result.score >= 80) {
      playSuccessSound()
      setCombo((c) => c + 1)
      onAddXP?.(mode === 'boss' ? 40 : 15)
    } else {
      playErrorSound()
      setCombo(0)
      if (!unlimitedHearts) {
        onLoseHeart?.()
      }
    }
  }

  const toggleRecording = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRec) {
      setMicError('Trình duyệt chưa hỗ trợ Web Speech API. Hãy dùng Chrome hoặc Edge.')
      return
    }

    if (isRecording) {
      recognitionRef.current?.stop()
      setIsRecording(false)
      evaluateAttempt(spokenText)
      return
    }

    if (!unlimitedHearts && hearts <= 0) {
      setMicError('Bạn đã hết Tim hôm nay! Hãy bật "Luyện thi không giới hạn" trong Cài đặt để tiếp tục.')
      return
    }

    setMicError('')
    setEvalResult(null)
    setSpokenText('')
    startTimeRef.current = Date.now()

    const rec = new SpeechRec()
    rec.lang = accent
    rec.continuous = true
    rec.interimResults = true

    let latestTranscript = ''
    rec.onresult = (e) => {
      let full = ''
      for (let i = 0; i < e.results.length; i++) {
        full += e.results[i][0].transcript + ' '
      }
      latestTranscript = full.trim()
      setSpokenText(latestTranscript)
    }

    rec.onerror = (e) => {
      setMicError(`Lỗi Mic (${e.error}). Hãy cấp quyền micro cho trình duyệt.`)
      setIsRecording(false)
    }

    rec.onend = () => {
      setIsRecording(false)
      if (latestTranscript) {
        evaluateAttempt(latestTranscript)
      }
    }

    recognitionRef.current = rec
    rec.start()
    setIsRecording(true)
  }

  const handleNext = () => {
    if (mode === 'boss' || sentenceIdx >= activeLesson.sentences.length - 1) {
      playLevelUpSound()
      setLessonFinished(true)
      onCompleteLesson?.(activeLesson.id)
      return
    }
    setSentenceIdx((i) => i + 1)
    setSpokenText('')
    setEvalResult(null)
    setWpm(0)
    setSelectedWord(null)
  }

  const isKeywordHidden = (rawToken) => {
    if (!fadeOut || mode === 'boss' || !currentSentence?.keywords?.length) return false
    if (evalResult?.score >= 80) return false
    const clean = rawToken.toLowerCase().replace(/[^a-z0-9']/g, '')
    if (!clean) return false
    return currentSentence.keywords.some((kw) =>
      kw.toLowerCase().split(/\s+/).includes(clean)
    )
  }

  const handleWordClick = (rawToken) => {
    const clean = rawToken.toLowerCase().replace(/[^a-z0-9']/g, '')
    if (!clean || rawToken === '/') return
    const dictEntry = currentSentence?.vocab?.[clean]
    setSelectedWord({
      word: clean,
      ipa: dictEntry?.ipa || '/.../',
      vi: dictEntry?.vi || currentSentence?.vi || 'Cụm từ học thuật trong câu',
      example: currentSentence?.text?.replace(/\s*\/\s*/g, ' '),
    })
  }

  const handleSaveWord = () => {
    if (!selectedWord) return
    onSaveFlashcard?.(selectedWord)
    setSavedToast(`Đã lưu "${selectedWord.word}" vào Flashcards!`)
    setSelectedWord(null)
    setTimeout(() => setSavedToast(''), 2200)
  }

  // ==================== VIEW 2: LESSON COMPLETED ====================
  if (activeLesson && lessonFinished) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="mx-auto max-w-lg rounded-3xl border-2 border-duo-gray bg-white p-8 text-center shadow-sm"
      >
        <div className="mx-auto flex justify-center">
          <Mascot mood="fire" className="h-24 w-24" />
        </div>
        <h2 className="mt-4 text-2xl font-black text-duo-green-dark">Hoàn thành xuất sắc!</h2>
        <p className="mt-1 text-sm font-bold text-duo-muted">
          {activeLesson.title} ({mode === 'boss' ? 'Boss Fight' : 'Core Shadowing'})
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <div className="rounded-2xl border-2 border-amber-200 bg-amber-50 p-4">
            <div className="text-xs font-extrabold uppercase text-amber-700">Điểm thưởng</div>
            <div className="mt-1 text-2xl font-black text-amber-600">
              +{mode === 'boss' ? 40 : activeLesson.sentences.length * 15} XP
            </div>
          </div>
          <div className="rounded-2xl border-2 border-sky-200 bg-sky-50 p-4">
            <div className="text-xs font-extrabold uppercase text-sky-700">Tốc độ nói</div>
            <div className="mt-1 text-2xl font-black text-duo-blue">
              {wpm > 0 ? `${wpm} WPM` : 'Đạt chuẩn'}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          {mode === 'step' && (
            <button
              onClick={() => startLesson(activeLesson, 'boss')}
              className="flex-1 rounded-2xl border-2 border-b-4 border-amber-500 bg-duo-yellow px-5 py-3 text-sm font-black text-duo-ink hover:brightness-105"
            >
              Thử thách Boss Fight (Đọc cả đoạn)
            </button>
          )}
          <button
            onClick={() => setActiveLesson(null)}
            className="flex-1 rounded-2xl border-2 border-b-4 border-duo-green-dark bg-duo-green px-5 py-3 text-sm font-black text-white hover:brightness-105"
          >
            Về Bản đồ lộ trình
          </button>
        </div>
      </motion.div>
    )
  }

  // ==================== VIEW 2: ACTIVE SHADOWING SCREEN ====================
  if (activeLesson) {
    const progressPct =
      mode === 'boss'
        ? evalResult?.score >= 80
          ? 100
          : 50
        : Math.round(((sentenceIdx + (evalResult?.score >= 80 ? 1 : 0)) / activeLesson.sentences.length) * 100)

    const mascotMood =
      evalResult == null
        ? 'idle'
        : evalResult.score >= 80 && combo >= 2
        ? 'fire'
        : evalResult.score >= 80
        ? 'happy'
        : 'oops'

    const tokensToRender = evalResult ? evalResult.tokens : targetText.split(/\s+/).map((raw) => ({ raw, status: 'idle' }))

    return (
      <section className="mx-auto max-w-3xl space-y-5">
        {/* Top Progress Header */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              window.speechSynthesis?.cancel()
              recognitionRef.current?.stop()
              setActiveLesson(null)
            }}
            className="rounded-2xl border-2 border-duo-gray p-2 text-duo-muted hover:bg-slate-100"
            aria-label="Quay lại"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <div className="h-4 flex-1 overflow-hidden rounded-full bg-duo-gray">
            <motion.div
              className="h-full rounded-full bg-duo-green"
              initial={{ width: 0 }}
              animate={{ width: `${Math.max(8, progressPct)}%` }}
              transition={{ type: 'spring', stiffness: 220, damping: 24 }}
            />
          </div>

          {combo > 0 && (
            <span className="flex items-center gap-1 rounded-xl bg-amber-100 px-2.5 py-1 text-xs font-black text-amber-700">
              <Flame className="h-3.5 w-3.5 text-amber-500" /> x{combo}
            </span>
          )}

          <span className="flex items-center gap-1 text-sm font-black text-red-500">
            <Heart className="h-4 w-4 fill-red-500" />
            {unlimitedHearts ? '∞' : hearts}
          </span>
        </div>

        {/* Lesson Info + Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-duo-gray bg-slate-50 px-4 py-2.5">
          <div>
            <span className="text-xs font-extrabold uppercase text-duo-blue">
              {activeLesson.track} · {mode === 'boss' ? 'LEVEL 3: BOSS FIGHT' : `Câu ${sentenceIdx + 1}/${activeLesson.sentences.length}`}
            </span>
            <h2 className="text-sm font-black text-duo-ink">{activeLesson.title}</h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Speed */}
            <div className="flex rounded-xl border border-duo-gray bg-white p-0.5">
              {[0.75, 1.0, 1.15].map((r) => (
                <button
                  key={r}
                  onClick={() => setSpeechRate(r)}
                  className={`rounded-lg px-2 py-1 text-xs font-extrabold ${
                    speechRate === r ? 'bg-duo-blue text-white' : 'text-duo-muted'
                  }`}
                >
                  {r}x
                </button>
              ))}
            </div>

            {/* Accent */}
            <button
              onClick={() => setAccent((a) => (a === 'en-GB' ? 'en-US' : 'en-GB'))}
              className="rounded-xl border border-duo-gray bg-white px-2.5 py-1 text-xs font-black text-duo-ink hover:bg-slate-100"
            >
              {accent === 'en-GB' ? '🇬🇧 UK' : '🇺🇸 US'}
            </button>

            {/* Fade-Out Toggle */}
            {mode === 'step' && (
              <button
                onClick={() => setFadeOut((f) => !f)}
                className={`flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-black transition-colors ${
                  fadeOut
                    ? 'border-amber-400 bg-amber-100 text-amber-800'
                    : 'border-duo-gray bg-white text-duo-muted'
                }`}
              >
                {fadeOut ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                Ẩn từ khóa
              </button>
            )}
          </div>
        </div>

        {/* Main Card */}
        <div className="relative rounded-3xl border-2 border-duo-gray bg-white p-5 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-extrabold uppercase tracking-wide text-duo-muted">
                  {mode === 'boss'
                    ? '🎤 Karaoke Boss Fight — Đọc liền mạch cả đoạn (110–150 WPM)'
                    : 'Bấm vào từ bất kỳ để tra nghĩa & lưu Flashcard'}
                </p>
                {mode === 'boss' && (isRecording || wpm > 0) && (
                  <span className="flex items-center gap-1 rounded-xl bg-sky-100 px-2.5 py-1 text-xs font-black text-duo-blue">
                    <Gauge className="h-3.5 w-3.5" />
                    {isRecording ? `${liveWpm} WPM (đang đo)` : `${wpm} WPM`}
                  </span>
                )}
              </div>

              <p className="text-xl font-extrabold leading-relaxed text-duo-ink sm:text-2xl">
                {(() => {
                  const liveSpokenWords = isRecording && mode === 'boss'
                    ? spokenText.trim().split(/\s+/).filter(Boolean).length
                    : 0
                  let wordCounter = 0
                  return tokensToRender.map((tk, i) => {
                    if (tk.raw === '/') {
                      return (
                        <span key={i} className="mx-1.5 inline-block font-black text-duo-blue">
                          /
                        </span>
                      )
                    }
                    const thisWordIdx = wordCounter++
                    const hidden = isKeywordHidden(tk.raw)
                    const isKaraokeActive =
                      !evalResult &&
                      ((karaokeWordIdx >= 0 && thisWordIdx <= karaokeWordIdx) ||
                        (mode === 'boss' && isRecording && thisWordIdx < liveSpokenWords))
                    const isKaraokeCurrent =
                      !evalResult &&
                      ((karaokeWordIdx >= 0 && thisWordIdx === karaokeWordIdx) ||
                        (mode === 'boss' && isRecording && thisWordIdx === liveSpokenWords))

                    const colorClass =
                      tk.status === 'good'
                        ? 'text-duo-green-dark bg-emerald-50 rounded-md px-1'
                        : tk.status === 'warn'
                        ? 'text-amber-600 bg-amber-50 rounded-md px-1'
                        : tk.status === 'bad'
                        ? 'text-red-600 underline decoration-wavy bg-red-50 rounded-md px-1'
                        : isKaraokeCurrent
                        ? 'bg-duo-yellow/60 text-duo-ink rounded-md px-1 scale-105'
                        : isKaraokeActive
                        ? 'text-duo-green-dark bg-emerald-50/90 rounded-md px-0.5'
                        : 'hover:bg-sky-50 rounded-md px-0.5'

                    return (
                      <button
                        key={i}
                        type="button"
                        onClick={() => handleWordClick(tk.raw)}
                        className={`mr-1.5 inline-block cursor-pointer text-left transition-all ${colorClass}`}
                      >
                        {hidden ? '______' : tk.raw}
                      </button>
                    )
                  })
                })()}
              </p>

              {mode === 'step' && currentSentence?.vi && (
                <p className="mt-3 text-sm font-semibold text-duo-muted">{currentSentence.vi}</p>
              )}

              {mode === 'step' && currentSentence?.keywords?.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {currentSentence.keywords.map((kw, i) => (
                    <span
                      key={i}
                      className="rounded-lg bg-amber-100 px-2.5 py-0.5 text-xs font-extrabold text-amber-800"
                    >
                      ★ {fadeOut && evalResult?.score < 80 ? '•••' : kw}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="hidden sm:block">
              <Mascot mood={mascotMood} className="h-20 w-20" />
            </div>
          </div>

          {/* Word Lookup Popover */}
          <AnimatePresence>
            {selectedWord && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-duo-blue bg-sky-50 p-3.5"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-black text-duo-ink">{selectedWord.word}</span>
                    <span className="text-xs font-bold text-duo-blue">{selectedWord.ipa}</span>
                  </div>
                  <p className="text-xs font-semibold text-slate-700">{selectedWord.vi}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => speakSentence(selectedWord.word)}
                    className="flex items-center gap-1 rounded-xl border border-duo-blue/40 bg-white px-2.5 py-1.5 text-xs font-black text-duo-blue hover:bg-sky-100"
                    title="Nghe phát âm từ này"
                  >
                    <Volume2 className="h-3.5 w-3.5" /> Nghe
                  </button>
                  <button
                    onClick={handleSaveWord}
                    className="flex items-center gap-1 rounded-xl bg-duo-blue px-3 py-1.5 text-xs font-black text-white hover:brightness-105"
                  >
                    <BookmarkPlus className="h-3.5 w-3.5" /> Lưu Flashcard
                  </button>
                  <button
                    onClick={() => setSelectedWord(null)}
                    className="rounded-lg p-1 text-duo-muted hover:bg-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {savedToast && (
            <div className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-black text-emerald-700">
              ✅ {savedToast}
            </div>
          )}

          {/* Action Buttons: Listen & Mic */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={() => speakSentence(targetText)}
              className="flex items-center gap-2 rounded-2xl border-2 border-b-4 border-duo-gray bg-white px-5 py-3 text-sm font-black text-duo-ink hover:bg-slate-50 active:translate-y-0.5 active:border-b-2"
            >
              <Volume2 className="h-5 w-5 text-duo-blue" /> Nghe mẫu
            </button>

            <button
              onClick={toggleRecording}
              className={`flex items-center gap-2 rounded-2xl border-2 border-b-4 px-7 py-3.5 text-base font-black text-white transition-all active:translate-y-0.5 active:border-b-2 ${
                isRecording
                  ? 'animate-pulse border-red-700 bg-red-500'
                  : 'border-duo-green-dark bg-duo-green hover:brightness-105'
              }`}
            >
              {isRecording ? <Square className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              {isRecording ? 'Đang nghe... Bấm để chấm' : 'Bấm Mic để Shadowing'}
            </button>
          </div>

          {/* Live Transcript */}
          {spokenText && (
            <div className="mt-4 rounded-2xl border border-duo-gray bg-slate-50 p-3 text-sm font-semibold text-slate-700">
              <span className="text-xs font-extrabold uppercase text-duo-muted">Bạn vừa nói: </span>
              {spokenText}
            </div>
          )}

          {micError && (
            <div className="mt-4 rounded-2xl border-2 border-red-200 bg-red-50 p-3 text-xs font-bold text-red-700">
              {micError}
            </div>
          )}
        </div>

        {/* Bottom Evaluation Banner */}
        {evalResult && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className={`flex flex-wrap items-center justify-between gap-4 rounded-3xl border-2 p-5 ${
              evalResult.score >= 80
                ? 'border-emerald-300 bg-emerald-50'
                : 'border-amber-300 bg-amber-50'
            }`}
          >
            <div>
              <div className="flex items-center gap-2">
                <CheckCircle2
                  className={`h-6 w-6 ${evalResult.score >= 80 ? 'text-duo-green-dark' : 'text-amber-600'}`}
                />
                <span className="text-lg font-black">
                  {evalResult.score >= 80
                    ? `Quá đỉnh! Chính xác ${evalResult.score}%`
                    : `Đạt ${evalResult.score}% (Cần ≥ 80% để qua câu)`}
                </span>
              </div>
              {wpm > 0 && (
                <p className="mt-1 flex items-center gap-1.5 text-xs font-bold text-duo-muted">
                  <Gauge className="h-4 w-4 text-duo-blue" /> Tốc độ nói: {wpm} từ/phút (WPM)
                </p>
              )}
            </div>

            {evalResult.score >= 80 ? (
              <button
                onClick={handleNext}
                className="rounded-2xl border-2 border-b-4 border-duo-green-dark bg-duo-green px-6 py-3 text-sm font-black text-white hover:brightness-105"
              >
                {mode === 'boss' || sentenceIdx >= activeLesson.sentences.length - 1
                  ? 'Hoàn thành bài →'
                  : 'Tiếp tục →'}
              </button>
            ) : (
              <button
                onClick={() => {
                  setEvalResult(null)
                  setSpokenText('')
                }}
                className="flex items-center gap-1.5 rounded-2xl border-2 border-b-4 border-amber-500 bg-duo-yellow px-5 py-3 text-sm font-black text-duo-ink"
              >
                <RotateCcw className="h-4 w-4" /> Thử lại
              </button>
            )}
          </motion.div>
        )}
      </section>
    )
  }

  // ==================== VIEW 1: ZIG-ZAG SKILL TREE ====================
  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-black">Bản đồ Shadowing</h1>
          <p className="text-sm font-semibold text-duo-muted">
            Không nói, không qua màn — chọn đường đua IELTS hoặc VSTEP của bạn.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-2xl border-2 border-duo-gray bg-white p-1" role="tablist">
            {TRACKS.map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={track === t}
                onClick={() => setTrack(t)}
                className={`relative rounded-xl px-4 py-2 text-sm font-black transition-colors ${
                  track === t ? 'text-white' : 'text-duo-muted hover:text-duo-ink'
                }`}
              >
                {track === t && (
                  <motion.span
                    layoutId="track-pill"
                    className={`absolute inset-0 rounded-xl ${t === 'IELTS' ? 'bg-duo-blue' : 'bg-duo-green'}`}
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  />
                )}
                <span className="relative">{t === 'IELTS' ? 'IELTS (6.5–8.0)' : 'VSTEP (B2–C1)'}</span>
              </button>
            ))}
          </div>

          <button
            onClick={onOpenImporter}
            className="flex items-center gap-1.5 rounded-2xl border-2 border-b-4 border-sky-700 bg-duo-blue px-4 py-2.5 text-xs font-black text-white hover:brightness-105"
          >
            <Plus className="h-4 w-4" /> Tạo bài AI
          </button>
        </div>
      </div>

      {/* Zig-zag Skill Tree Nodes */}
      <div className="flex flex-col items-center py-4">
        {allLessons.map((lesson, i) => {
          const isDone = completedLessons.includes(lesson.id)
          const prevLesson = i > 0 ? allLessons[i - 1] : null
          const isCustom = lesson.id.startsWith('custom-') || lesson.id.startsWith('speaking-upgrade-')
          const isUnlocked =
            unlockAll ||
            isCustom ||
            i === 0 ||
            isDone ||
            (prevLesson && completedLessons.includes(prevLesson.id))

          const offsetClass = ZIGZAG_OFFSETS[i % ZIGZAG_OFFSETS.length]
          const accentBg = !isUnlocked
            ? 'bg-slate-200 border-slate-300 text-slate-400 cursor-not-allowed'
            : isDone
            ? 'bg-duo-yellow border-duo-yellow-dark text-duo-ink'
            : track === 'IELTS'
            ? 'bg-duo-blue border-sky-700 text-white'
            : 'bg-duo-green border-duo-green-dark text-white'

          return (
            <div key={lesson.id} className="flex w-full flex-col items-center">
              {i > 0 && (
                <div
                  className={`h-6 w-1 rounded-full ${
                    isUnlocked ? 'bg-duo-green/50' : 'bg-duo-gray'
                  }`}
                />
              )}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className={`flex w-full max-w-md items-center gap-4 rounded-3xl border-2 border-b-4 p-4 shadow-xs transition-transform ${offsetClass} ${
                  isUnlocked ? 'border-duo-gray bg-white' : 'border-slate-200 bg-slate-100/80 opacity-80'
                }`}
              >
                <button
                  disabled={!isUnlocked}
                  onClick={() => isUnlocked && startLesson(lesson, 'step')}
                  className={`grid h-14 w-14 shrink-0 place-items-center rounded-full border-2 border-b-4 transition-transform ${
                    isUnlocked ? 'hover:scale-105' : ''
                  } ${accentBg}`}
                  title={isUnlocked ? 'Bắt đầu học bài này' : 'Hoàn thành bài trước để mở khóa'}
                >
                  {!isUnlocked ? (
                    <Lock className="h-6 w-6" />
                  ) : isDone ? (
                    <Trophy className="h-6 w-6" />
                  ) : (
                    <BookOpen className="h-6 w-6" />
                  )}
                </button>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-extrabold uppercase tracking-wide text-duo-muted">
                      {lesson.level} · {lesson.unit}
                    </span>
                    {isDone && (
                      <span className="rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-black text-emerald-700">
                        ĐÃ QUA
                      </span>
                    )}
                    {!isUnlocked && (
                      <span className="rounded-md bg-slate-200 px-1.5 py-0.5 text-[10px] font-black text-slate-600">
                        KHÓA
                      </span>
                    )}
                  </div>
                  <h2 className="truncate text-base font-black text-duo-ink">{lesson.title}</h2>
                  <p className="truncate text-xs text-duo-muted">{lesson.source}</p>
                </div>

                <div className="flex shrink-0 flex-col gap-1.5">
                  {isUnlocked ? (
                    <>
                      <button
                        onClick={() => startLesson(lesson, 'step')}
                        className="rounded-xl bg-duo-green px-3 py-1.5 text-xs font-black text-white hover:brightness-105"
                      >
                        Học ({lesson.sentences.length} câu)
                      </button>
                      <button
                        onClick={() => startLesson(lesson, 'boss')}
                        className="flex items-center justify-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-black text-amber-800 hover:bg-amber-100"
                      >
                        <Zap className="h-3 w-3" /> Boss Fight
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => onOpenSettings?.()}
                      className="flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-black text-slate-500 hover:bg-slate-50"
                      title="Mở Cài đặt để bật Mở khóa tất cả"
                    >
                      <Unlock className="h-3 w-3" /> Mở test
                    </button>
                  )}
                </div>
              </motion.div>
            </div>
          )
        })}
      </div>

      <p className="flex items-center justify-center gap-2 text-xs font-bold text-duo-muted">
        <Sparkles className="h-4 w-4 text-duo-yellow-dark" /> Mẹo: Hoàn thành từng câu ≥ 80% rồi thử Boss Fight để đo tốc độ WPM tự nhiên!
      </p>
    </section>
  )
}

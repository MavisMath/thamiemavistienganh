import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Bookmark,
  CheckCircle2,
  Mic,
  Repeat,
  ShieldAlert,
  Sparkles,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react'
import gymData from '../data/gymData.json'
import { compareSpeech } from '../utils/speech.js'
import { playErrorSound, playSuccessSound } from '../utils/sound.js'

export default function ParaphraseTab({
  flashcards = [],
  pronunciationVault = [],
  onRemoveFlashcard,
  onMarkFlashcardMastered,
  onClearPronunciationWord,
  onAddXP,
}) {
  const [subTab, setSubTab] = useState('gym') // 'gym' | 'flashcards' | 'vault'
  const [track, setTrack] = useState('ielts')
  const [idx, setIdx] = useState(0)
  const [userInput, setUserInput] = useState('')
  const [blankValues, setBlankValues] = useState([])
  const [showAnswer, setShowAnswer] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [recordingKey, setRecordingKey] = useState(null)

  // Voice mastery state for Flashcards & Pronunciation Vault
  const [activeCardWord, setActiveCardWord] = useState(null)
  const [cardSpoken, setCardSpoken] = useState('')
  const [activeVaultWord, setActiveVaultWord] = useState(null)
  const [vaultSpoken, setVaultSpoken] = useState('')
  const [passedVaultWords, setPassedVaultWords] = useState({})

  const recognitionRef = useRef(null)
  const items = gymData[track]
  const current = items[idx] ?? items[0]

  useEffect(() => {
    setIdx(0)
    setUserInput('')
    setBlankValues([])
    setShowAnswer(false)
  }, [track])

  useEffect(() => {
    setBlankValues(current.blanks ? current.blanks.map(() => '') : [])
  }, [current.id])

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop()
      window.speechSynthesis?.cancel()
    }
  }, [])

  const speak = (text) => {
    if (!window.speechSynthesis) return
    window.speechSynthesis.cancel()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = track === 'ielts' ? 'en-GB' : 'en-US'
    window.speechSynthesis.speak(u)
  }

  const startMic = (key, onText, onFinal) => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRec) return
    if (isRecording && recordingKey === key) {
      recognitionRef.current?.stop()
      setIsRecording(false)
      setRecordingKey(null)
      return
    }
    recognitionRef.current?.stop()

    const rec = new SpeechRec()
    rec.lang = 'en-US'
    rec.continuous = false
    rec.interimResults = true
    let latest = ''
    rec.onresult = (e) => {
      let full = ''
      for (let i = 0; i < e.results.length; i++) full += e.results[i][0].transcript + ' '
      latest = full.trim()
      onText(latest)
    }
    rec.onend = () => {
      setIsRecording(false)
      setRecordingKey(null)
      if (latest && onFinal) onFinal(latest)
    }
    rec.onerror = () => {
      setIsRecording(false)
      setRecordingKey(null)
    }
    recognitionRef.current = rec
    rec.start()
    setIsRecording(true)
    setRecordingKey(key)
  }

  // Combine cloze blanks into a full sentence if user typed in blanks
  const clozeAssembled =
    current.cloze && blankValues.some((v) => v.trim())
      ? current.cloze.split('___').reduce((acc, part, i) => acc + part + (blankValues[i] || ''), '')
      : ''

  const effectiveInput = userInput.trim() || clozeAssembled.trim()
  const gymEval = effectiveInput ? compareSpeech(current.target, effectiveInput) : null

  const blanksCorrect =
    current.blanks &&
    blankValues.length === current.blanks.length &&
    current.blanks.every(
      (ans, i) => blankValues[i]?.trim().toLowerCase() === ans.trim().toLowerCase()
    )

  const handleFlashcardVoice = (card) => {
    setActiveCardWord(card.word)
    setCardSpoken('')
    startMic(
      `fc-${card.word}`,
      (txt) => setCardSpoken(txt),
      (finalTxt) => {
        const res = compareSpeech(card.word, finalTxt)
        if (res.score >= 80) {
          playSuccessSound()
          onMarkFlashcardMastered?.(card.word)
          onAddXP?.(10)
        } else {
          playErrorSound()
        }
      }
    )
  }

  const handleVaultVoice = (item) => {
    setActiveVaultWord(item.word)
    setVaultSpoken('')
    startMic(
      `vault-${item.word}`,
      (txt) => setVaultSpoken(txt),
      (finalTxt) => {
        const res = compareSpeech(item.word, finalTxt)
        if (res.score >= 80) {
          playSuccessSound()
          setPassedVaultWords((prev) => ({ ...prev, [item.word]: true }))
          onAddXP?.(10)
        } else {
          playErrorSound()
        }
      }
    )
  }

  return (
    <section className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black">Biến hình câu &amp; Kho từ vựng</h1>
          <p className="text-sm font-semibold text-duo-muted">
            Luyện Paraphrase IELTS, điền khuyết khung xương VSTEP và ôn Flashcards bằng giọng nói
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-2xl border-2 border-duo-gray bg-white p-1">
          {[
            { id: 'gym', label: 'Biến hình câu', icon: Repeat },
            { id: 'flashcards', label: `Flashcards (${flashcards.length})`, icon: Bookmark },
            { id: 'vault', label: `Sổ lỗi (${pronunciationVault.length})`, icon: ShieldAlert },
          ].map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setSubTab(tab.id)}
                className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black transition-all ${
                  subTab === tab.id ? 'bg-duo-blue text-white' : 'text-duo-muted hover:text-duo-ink'
                }`}
              >
                <Icon className="h-3.5 w-3.5" /> {tab.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* SUB-TAB 1: PARAPHRASE & TEMPLATE GYM */}
      {subTab === 'gym' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex rounded-2xl border-2 border-duo-gray bg-white p-1">
              {['ielts', 'vstep'].map((t) => (
                <button
                  key={t}
                  onClick={() => setTrack(t)}
                  className={`rounded-xl px-4 py-1.5 text-xs font-black uppercase ${
                    track === t ? 'bg-duo-green text-white' : 'text-duo-muted'
                  }`}
                >
                  {t === 'ielts' ? 'IELTS Paraphrase' : 'VSTEP Template (Điền khuyết)'}
                </button>
              ))}
            </div>
            <span className="text-xs font-black text-duo-muted">
              Thẻ {idx + 1}/{items.length}
            </span>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, rotateY: -8, y: 10 }}
              animate={{ opacity: 1, rotateY: 0, y: 0 }}
              exit={{ opacity: 0, rotateY: 8, y: -10 }}
              transition={{ duration: 0.22 }}
              className="rounded-3xl border-2 border-duo-gray bg-white p-5 shadow-xs sm:p-6"
            >
              <span className="inline-block rounded-lg bg-sky-100 px-2.5 py-1 text-xs font-extrabold text-duo-blue">
                {current.category}
              </span>
              <h2 className="mt-3 text-lg font-black text-duo-ink">{current.b1}</h2>
              <p className="mt-1 text-xs font-semibold text-amber-700">💡 Mẹo ăn điểm: {current.tip}</p>

              {/* VSTEP Cloze Fill-in-the-Blank */}
              {current.cloze && (
                <div className="mt-4 rounded-2xl border-2 border-emerald-200 bg-emerald-50/50 p-4">
                  <div className="mb-2 flex items-center justify-between text-xs font-black uppercase text-emerald-700">
                    <span>Điền khuyết khung xương rồi đọc to bằng Mic</span>
                    {blanksCorrect && <span className="text-duo-green-dark">✅ Điền chính xác!</span>}
                  </div>
                  <div className="flex flex-wrap items-center gap-y-2 text-base font-extrabold leading-relaxed text-slate-800">
                    {current.cloze.split('___').map((part, i, arr) => (
                      <span key={i} className="inline-flex flex-wrap items-center">
                        <span>{part}</span>
                        {i < arr.length - 1 && (
                          <input
                            type="text"
                            value={blankValues[i] || ''}
                            onChange={(e) =>
                              setBlankValues((prev) => {
                                const next = [...prev]
                                next[i] = e.target.value
                                return next
                              })
                            }
                            placeholder={`từ #${i + 1}`}
                            className={`mx-1.5 w-36 rounded-xl border-2 bg-white px-2.5 py-1 text-center text-sm font-black outline-none ${
                              blankValues[i]?.trim().toLowerCase() ===
                              current.blanks?.[i]?.toLowerCase()
                                ? 'border-duo-green text-duo-green-dark'
                                : 'border-duo-blue/60 text-duo-blue focus:border-duo-blue'
                            }`}
                          />
                        )}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Hint keyword chips */}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {current.hintKeywords.map((kw, i) => (
                  <button
                    type="button"
                    key={i}
                    onClick={() => {
                      if (current.blanks) {
                        const emptyIdx = blankValues.findIndex((v) => !v.trim())
                        if (emptyIdx >= 0) {
                          setBlankValues((prev) => {
                            const next = [...prev]
                            next[emptyIdx] = kw
                            return next
                          })
                          return
                        }
                      }
                      setUserInput((prev) => (prev ? `${prev} ${kw}` : kw))
                    }}
                    className="rounded-lg bg-amber-100 px-2.5 py-0.5 text-xs font-extrabold text-amber-800 hover:bg-amber-200"
                    title="Bấm để chèn cụm từ gợi ý"
                  >
                    + {kw}
                  </button>
                ))}
              </div>

              <textarea
                rows={3}
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                placeholder={
                  track === 'vstep'
                    ? 'Bấm Mic đọc to cả câu khung xương hoàn chỉnh (hoặc gõ lại ở đây)...'
                    : 'Nói hoặc gõ lại câu Paraphrase chuẩn Band 7.0+ vào đây...'
                }
                className="mt-4 w-full rounded-2xl border-2 border-duo-gray bg-slate-50 p-3.5 text-sm font-semibold outline-none focus:border-duo-blue"
              />

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() =>
                      startMic(
                        'gym-main',
                        (txt) => setUserInput(txt),
                        (finalTxt) => {
                          const res = compareSpeech(current.target, finalTxt)
                          if (res.score >= 70) playSuccessSound()
                          else playErrorSound()
                        }
                      )
                    }
                    className={`flex items-center gap-1.5 rounded-2xl border-2 border-b-4 px-4 py-2.5 text-xs font-black text-white ${
                      isRecording && recordingKey === 'gym-main'
                        ? 'animate-pulse border-red-700 bg-red-500'
                        : 'border-duo-green-dark bg-duo-green'
                    }`}
                  >
                    {isRecording && recordingKey === 'gym-main' ? (
                      <Square className="h-4 w-4" />
                    ) : (
                      <Mic className="h-4 w-4" />
                    )}
                    {isRecording && recordingKey === 'gym-main' ? 'Đang nghe...' : 'Đọc to bằng Mic'}
                  </button>

                  <button
                    onClick={() => {
                      setShowAnswer((s) => !s)
                      speak(current.target)
                    }}
                    className="flex items-center gap-1.5 rounded-2xl border-2 border-b-4 border-duo-gray bg-white px-4 py-2.5 text-xs font-black text-duo-ink"
                  >
                    <Volume2 className="h-4 w-4 text-duo-blue" />
                    {showAnswer ? 'Lật lại mặt trước' : 'Lật xem & Nghe mẫu'}
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  {gymEval && (
                    <span
                      className={`flex items-center gap-1 text-sm font-black ${
                        gymEval.score >= 70 ? 'text-duo-green-dark' : 'text-amber-600'
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4" /> Khớp {gymEval.score}%
                    </span>
                  )}
                  <button
                    onClick={() => {
                      if (gymEval?.score >= 70 || blanksCorrect) {
                        playSuccessSound()
                        onAddXP?.(15)
                      }
                      setIdx((i) => (i + 1) % items.length)
                      setUserInput('')
                      setShowAnswer(false)
                    }}
                    className="rounded-2xl border-2 border-b-4 border-sky-700 bg-duo-blue px-5 py-2.5 text-xs font-black text-white"
                  >
                    Thẻ tiếp →
                  </button>
                </div>
              </div>

              <AnimatePresence>
                {showAnswer && (
                  <motion.div
                    initial={{ opacity: 0, rotateX: -25 }}
                    animate={{ opacity: 1, rotateX: 0 }}
                    exit={{ opacity: 0, rotateX: -25 }}
                    className="mt-4 rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black uppercase text-emerald-700">
                        Đáp án chuẩn ăn điểm
                      </span>
                      <button
                        onClick={() => speak(current.target)}
                        className="flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-black text-white"
                      >
                        <Volume2 className="h-3.5 w-3.5" /> Nghe lại
                      </button>
                    </div>
                    <p className="mt-1.5 text-sm font-extrabold text-slate-800">{current.target}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </AnimatePresence>
        </div>
      )}

      {/* SUB-TAB 2: FLASHCARDS */}
      {subTab === 'flashcards' && (
        <div className="space-y-3">
          {flashcards.length === 0 ? (
            <div className="rounded-3xl border-2 border-dashed border-duo-gray p-8 text-center text-sm font-bold text-duo-muted">
              Chưa có Flashcard nào. Khi học ở tab Shadowing, hãy bấm vào bất kỳ từ nào để tra nghĩa &amp; lưu vào đây nhé!
            </div>
          ) : (
            flashcards.map((card) => {
              const isActive = activeCardWord === card.word
              const cardEval = isActive && cardSpoken ? compareSpeech(card.word, cardSpoken) : null
              const isMicOn = isRecording && recordingKey === `fc-${card.word}`
              return (
                <div
                  key={card.word}
                  className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 bg-white p-4 ${
                    card.mastered ? 'border-emerald-300 bg-emerald-50/30' : 'border-duo-gray'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-black text-duo-ink">{card.word}</span>
                      <span className="text-xs font-bold text-duo-blue">{card.ipa}</span>
                      {card.mastered && (
                        <span className="flex items-center gap-1 rounded-lg bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-700">
                          <Sparkles className="h-3 w-3" /> ĐÃ THUỘC
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-duo-muted">{card.vi}</p>
                    {cardEval && (
                      <p
                        className={`mt-1 text-xs font-black ${
                          cardEval.score >= 80 ? 'text-duo-green-dark' : 'text-amber-600'
                        }`}
                      >
                        {cardEval.score >= 80
                          ? '✅ Đọc chuẩn! Đã đánh dấu Đã thuộc (+10 XP)'
                          : `Bạn nói: "${cardSpoken}" — hãy đọc lại cho chuẩn nhé`}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => speak(card.word)}
                      className="rounded-xl border border-duo-gray p-2 text-duo-blue hover:bg-sky-50"
                      title="Nghe phát âm"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleFlashcardVoice(card)}
                      className={`flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-black text-white ${
                        isMicOn ? 'animate-pulse bg-red-500' : 'bg-duo-green hover:brightness-105'
                      }`}
                    >
                      {isMicOn ? <Square className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                      {isMicOn ? 'Đang nghe...' : 'Đọc để thuộc'}
                    </button>
                    <button
                      onClick={() => onRemoveFlashcard?.(card.word)}
                      className="rounded-xl p-2 text-duo-muted hover:bg-red-50 hover:text-red-500"
                      title="Xóa"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}

      {/* SUB-TAB 3: PRONUNCIATION VAULT */}
      {subTab === 'vault' && (
        <div className="space-y-3">
          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-bold text-amber-800">
            🎯 Quy tắc Sổ lỗi: Bấm <strong>Đọc lại qua Mic</strong> và phát âm chuẩn ≥ 80% mới được đánh dấu đã thuộc &amp; xóa khỏi sổ lỗi!
          </div>

          {pronunciationVault.length === 0 ? (
            <div className="rounded-3xl border-2 border-dashed border-duo-gray p-8 text-center text-sm font-bold text-duo-muted">
              Sổ lỗi phát âm đang trống! Những từ bạn đọc bị tô đỏ trong tab Shadowing sẽ tự động gom vào đây để luyện lại.
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {pronunciationVault.map((item) => {
                const isActive = activeVaultWord === item.word
                const isMicOn = isRecording && recordingKey === `vault-${item.word}`
                const vaultEval =
                  isActive && vaultSpoken ? compareSpeech(item.word, vaultSpoken) : null
                const passed = Boolean(passedVaultWords[item.word])

                return (
                  <div
                    key={item.word}
                    className={`rounded-2xl border-2 p-4 ${
                      passed
                        ? 'border-emerald-300 bg-emerald-50/50'
                        : 'border-red-200 bg-red-50/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className={`text-base font-black ${passed ? 'text-emerald-700' : 'text-red-700'}`}>
                          {item.word}
                        </div>
                        <div className="text-xs font-bold text-duo-muted">
                          {passed ? '✅ Đã phát âm chuẩn!' : `Bị tô đỏ ${item.count} lần`}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => speak(item.word)}
                          className="rounded-xl bg-white p-2 text-duo-blue shadow-xs hover:bg-sky-50"
                          title="Nghe mẫu"
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                        {!passed ? (
                          <button
                            onClick={() => handleVaultVoice(item)}
                            className={`flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-black text-white ${
                              isMicOn ? 'animate-pulse bg-red-500' : 'bg-duo-blue hover:brightness-105'
                            }`}
                          >
                            {isMicOn ? <Square className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                            {isMicOn ? 'Đang nghe...' : 'Đọc lại'}
                          </button>
                        ) : (
                          <button
                            onClick={() => onClearPronunciationWord?.(item.word)}
                            className="rounded-xl bg-duo-green px-3 py-2 text-xs font-black text-white hover:brightness-105"
                          >
                            Xóa khỏi sổ ✓
                          </button>
                        )}
                      </div>
                    </div>

                    {vaultEval && !passed && (
                      <p className="mt-2 text-xs font-bold text-amber-700">
                        Bạn nói: &quot;{vaultSpoken}&quot; ({vaultEval.score}%) — thử đọc rõ âm cuối hơn nhé!
                      </p>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}
    </section>
  )
}

import { useState, useEffect } from 'react'
import {
  BookOpen,
  Flame,
  Heart,
  Mic,
  Repeat,
  Settings,
  ClipboardCheck,
  Zap,
} from 'lucide-react'
import ShadowingTab from './tabs/ShadowingTab.jsx'
import SpeakingTab from './tabs/SpeakingTab.jsx'
import ParaphraseTab from './tabs/ParaphraseTab.jsx'
import ExamTab from './tabs/ExamTab.jsx'
import Mascot from './components/Mascot.jsx'
import SettingsModal from './components/SettingsModal.jsx'
import AiImporterModal from './components/AiImporterModal.jsx'
import { KEYS, loadJSON, saveJSON } from './utils/storage.js'

const TABS = [
  { id: 'shadowing', label: 'Shadowing', icon: BookOpen },
  { id: 'speaking', label: 'Speaking AI', icon: Mic },
  { id: 'paraphrase', label: 'Biến hình & Từ vựng', icon: Repeat },
  { id: 'exam', label: 'Phòng thi & Bẫy', icon: ClipboardCheck },
]

export default function App() {
  const [activeTab, setActiveTab] = useState('shadowing')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [importerOpen, setImporterOpen] = useState(false)

  const [apiKey, setApiKey] = useState(
    () => localStorage.getItem(KEYS.API_KEY) || import.meta.env.VITE_GEMINI_API_KEY || ''
  )
  const [model, setModel] = useState(() => localStorage.getItem(KEYS.MODEL) || 'gemini-2.5-flash')

  const [stats, setStats] = useState(() =>
    loadJSON(KEYS.STATS, { xp: 0, streak: 1, hearts: 5, unlimitedHearts: false, unlockAll: false })
  )
  const [launchLesson, setLaunchLesson] = useState(null)
  const [completedLessons, setCompletedLessons] = useState(() => loadJSON(KEYS.COMPLETED, []))
  const [customLessons, setCustomLessons] = useState(() => loadJSON(KEYS.CUSTOM_LESSONS, []))
  const [flashcards, setFlashcards] = useState(() => loadJSON(KEYS.FLASHCARDS, []))
  const [pronunciationVault, setPronunciationVault] = useState(() =>
    loadJSON(KEYS.PRONUNCIATION_VAULT, [])
  )
  const [trapVault, setTrapVault] = useState(() => loadJSON(KEYS.TRAP_VAULT, []))
  const [customExams, setCustomExams] = useState(() => loadJSON(KEYS.CUSTOM_EXAMS, []))

  useEffect(() => saveJSON(KEYS.STATS, stats), [stats])
  useEffect(() => saveJSON(KEYS.COMPLETED, completedLessons), [completedLessons])
  useEffect(() => saveJSON(KEYS.CUSTOM_LESSONS, customLessons), [customLessons])
  useEffect(() => saveJSON(KEYS.FLASHCARDS, flashcards), [flashcards])
  useEffect(() => saveJSON(KEYS.PRONUNCIATION_VAULT, pronunciationVault), [pronunciationVault])
  useEffect(() => saveJSON(KEYS.TRAP_VAULT, trapVault), [trapVault])
  useEffect(() => saveJSON(KEYS.CUSTOM_EXAMS, customExams), [customExams])

  const handleSaveApiKey = (val) => {
    setApiKey(val)
    localStorage.setItem(KEYS.API_KEY, val)
  }

  const handleSaveModel = (val) => {
    setModel(val)
    localStorage.setItem(KEYS.MODEL, val)
  }

  const addXP = (amount) => {
    setStats((s) => ({ ...s, xp: s.xp + amount }))
  }

  const loseHeart = () => {
    setStats((s) => ({ ...s, hearts: Math.max(0, s.hearts - 1) }))
  }

  const completeLesson = (lessonId) => {
    setCompletedLessons((prev) => (prev.includes(lessonId) ? prev : [...prev, lessonId]))
  }

  const saveFlashcard = (card) => {
    setFlashcards((prev) => {
      if (prev.some((c) => c.word === card.word)) return prev
      return [card, ...prev]
    })
  }

  const logPronunciationError = (words) => {
    setPronunciationVault((prev) => {
      const map = new Map(prev.map((item) => [item.word, item.count]))
      words.forEach((w) => {
        if (w.length > 2) map.set(w, (map.get(w) || 0) + 1)
      })
      return Array.from(map.entries())
        .map(([word, count]) => ({ word, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 40)
    })
  }

  const addTraps = (newTraps) => {
    setTrapVault((prev) => {
      const existingIds = new Set(prev.map((t) => t.id))
      const filtered = newTraps.filter((t) => !existingIds.has(t.id))
      return [...filtered, ...prev]
    })
  }

  const handleLaunchShadowing = (lesson) => {
    setLaunchLesson(lesson)
    setActiveTab('shadowing')
  }

  const resetProgress = () => {
    setStats({ xp: 0, streak: 1, hearts: 5, unlimitedHearts: false, unlockAll: false })
    setCompletedLessons([])
    setFlashcards([])
    setPronunciationVault([])
    setTrapVault([])
  }

  return (
    <div className="min-h-screen bg-slate-50/70 pb-20 sm:pb-10">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b-2 border-duo-gray bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Mascot mood="idle" className="h-10 w-10" />
            <div>
              <span className="text-lg font-black tracking-tight text-duo-green-dark">
                ShadowLingo
              </span>
              <span className="ml-1.5 hidden rounded-lg bg-sky-100 px-2 py-0.5 text-[10px] font-black uppercase text-duo-blue sm:inline-block">
                IELTS &amp; VSTEP
              </span>
            </div>
          </div>

          {/* Desktop Tabs */}
          <nav className="hidden items-center gap-1.5 md:flex">
            {TABS.map((t) => {
              const Icon = t.icon
              const active = activeTab === t.id
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`flex items-center gap-1.5 rounded-2xl border-2 px-3.5 py-2 text-xs font-black transition-all ${
                    active
                      ? 'border-duo-blue bg-sky-50 text-duo-blue'
                      : 'border-transparent text-duo-muted hover:bg-slate-100 hover:text-duo-ink'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {t.label}
                </button>
              )
            })}
          </nav>

          {/* Gamification Stats + Settings */}
          <div className="flex items-center gap-2.5">
            <span className="flex items-center gap-1 rounded-xl bg-amber-50 px-2.5 py-1 text-xs font-black text-amber-600">
              <Flame className="h-4 w-4 fill-amber-500 text-amber-500" /> {stats.streak}
            </span>
            <span className="flex items-center gap-1 rounded-xl bg-sky-50 px-2.5 py-1 text-xs font-black text-duo-blue">
              <Zap className="h-4 w-4 fill-duo-blue" /> {stats.xp} XP
            </span>
            <span className="flex items-center gap-1 rounded-xl bg-red-50 px-2.5 py-1 text-xs font-black text-red-500">
              <Heart className="h-4 w-4 fill-red-500" />
              {stats.unlimitedHearts ? '∞' : stats.hearts}
            </span>
            <button
              onClick={() => setSettingsOpen(true)}
              className="rounded-xl border-2 border-duo-gray p-2 text-duo-muted hover:bg-slate-100 hover:text-duo-ink"
              title="Cài đặt & Gemini API Key"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-6">
        {activeTab === 'shadowing' && (
          <ShadowingTab
            customLessons={customLessons}
            completedLessons={completedLessons}
            hearts={stats.hearts}
            unlimitedHearts={stats.unlimitedHearts}
            unlockAll={Boolean(stats.unlockAll)}
            launchLesson={launchLesson}
            onConsumeLaunchLesson={() => setLaunchLesson(null)}
            onLoseHeart={loseHeart}
            onCompleteLesson={completeLesson}
            onAddXP={addXP}
            onSaveFlashcard={saveFlashcard}
            onLogPronunciationError={logPronunciationError}
            onOpenImporter={() => setImporterOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {activeTab === 'speaking' && (
          <SpeakingTab
            apiKey={apiKey}
            model={model}
            onOpenSettings={() => setSettingsOpen(true)}
            onAddXP={addXP}
            onLaunchShadowing={handleLaunchShadowing}
          />
        )}

        {activeTab === 'paraphrase' && (
          <ParaphraseTab
            flashcards={flashcards}
            pronunciationVault={pronunciationVault}
            onRemoveFlashcard={(w) => setFlashcards((p) => p.filter((c) => c.word !== w))}
            onMarkFlashcardMastered={(w) =>
              setFlashcards((p) =>
                p.map((c) => (c.word === w ? { ...c, mastered: true } : c))
              )
            }
            onClearPronunciationWord={(w) =>
              setPronunciationVault((p) => p.filter((item) => item.word !== w))
            }
            onAddXP={addXP}
          />
        )}

        {activeTab === 'exam' && (
          <ExamTab
            trapVault={trapVault}
            customExams={customExams}
            onAddCustomExam={(ex) => setCustomExams((p) => [...p, ex])}
            onAddTraps={addTraps}
            onRemoveTrap={(id) => setTrapVault((p) => p.filter((t) => t.id !== id))}
            onAddXP={addXP}
            onLaunchShadowing={handleLaunchShadowing}
          />
        )}
      </main>

      {/* Mobile Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 flex border-t-2 border-duo-gray bg-white md:hidden">
        {TABS.map((t) => {
          const Icon = t.icon
          const active = activeTab === t.id
          return (
            <button
              key={t.id}
              onClick={() => setActiveTab(t.id)}
              className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-black ${
                active ? 'text-duo-blue' : 'text-duo-muted'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="truncate">{t.label.split(' ')[0]}</span>
            </button>
          )
        })}
      </nav>

      {/* Modals */}
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        apiKey={apiKey}
        onSaveApiKey={handleSaveApiKey}
        model={model}
        onSaveModel={handleSaveModel}
        unlimitedHearts={stats.unlimitedHearts}
        onToggleUnlimitedHearts={() =>
          setStats((s) => ({ ...s, unlimitedHearts: !s.unlimitedHearts }))
        }
        unlockAll={Boolean(stats.unlockAll)}
        onToggleUnlockAll={() =>
          setStats((s) => ({ ...s, unlockAll: !s.unlockAll }))
        }
        onResetProgress={resetProgress}
      />

      <AiImporterModal
        open={importerOpen}
        onClose={() => setImporterOpen(false)}
        apiKey={apiKey}
        model={model}
        onOpenSettings={() => setSettingsOpen(true)}
        onAddLesson={(lesson) => {
          setCustomLessons((prev) => [lesson, ...prev])
          handleLaunchShadowing(lesson)
        }}
      />
    </div>
  )
}

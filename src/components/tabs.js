import { AudioLines, ClipboardCheck, Mic, Shuffle } from 'lucide-react'

// Cấu hình 4 Tab chính theo IDEA_SPEC.md
export const TABS = [
  {
    id: 'shadowing',
    label: 'Luyện Shadowing',
    short: 'Shadowing',
    icon: AudioLines,
    color: 'text-duo-green',
    activeBg: 'bg-duo-green/10 border-duo-green/60',
  },
  {
    id: 'speaking',
    label: 'Speaking AI',
    short: 'Speaking',
    icon: Mic,
    color: 'text-duo-blue',
    activeBg: 'bg-duo-blue/10 border-duo-blue/60',
  },
  {
    id: 'paraphrase',
    label: 'Biến hình câu',
    short: 'Biến hình',
    icon: Shuffle,
    color: 'text-duo-yellow-dark',
    activeBg: 'bg-duo-yellow/15 border-duo-yellow/70',
  },
  {
    id: 'exam',
    label: 'Phòng thi & Bẫy',
    short: 'Phòng thi',
    icon: ClipboardCheck,
    color: 'text-duo-red',
    activeBg: 'bg-duo-red/10 border-duo-red/60',
  },
]

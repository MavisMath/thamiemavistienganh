import { motion } from 'framer-motion'

export default function Mascot({ mood = 'idle', className = 'h-16 w-16' }) {
  const isFire = mood === 'fire'
  const isHappy = mood === 'happy' || isFire
  const isOops = mood === 'oops'

  return (
    <motion.div
      animate={
        isFire
          ? { y: [0, -6, 0], rotate: [-3, 3, -3, 0] }
          : isHappy
          ? { scale: [1, 1.08, 1] }
          : isOops
          ? { x: [-3, 3, -3, 0] }
          : { y: [0, -2, 0] }
      }
      transition={{ duration: isFire ? 0.6 : 1.8, repeat: isFire ? 1 : Infinity }}
      className={`relative inline-flex items-center justify-center ${className}`}
      title={
        isFire
          ? 'Combo bốc lửa!'
          : isHappy
          ? 'Tuyệt vời!'
          : isOops
          ? 'Cố lên, thử lại nhé!'
          : 'ShadowLingo Mascot'
      }
    >
      <svg viewBox="0 0 100 100" className="h-full w-full drop-shadow-sm">
        {/* Body */}
        <rect x="14" y="18" width="72" height="68" rx="26" fill="#58CC02" />
        <ellipse cx="50" cy="68" rx="22" ry="15" fill="#78E028" opacity="0.6" />

        {/* Headphones */}
        <path
          d="M16 48 C16 20, 84 20, 84 48"
          fill="none"
          stroke="#1CB0F6"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <rect x="8" y="40" width="12" height="22" rx="6" fill="#1CB0F6" />
        <rect x="80" y="40" width="12" height="22" rx="6" fill="#1CB0F6" />

        {/* Eyes */}
        <circle cx="37" cy="46" r="11" fill="#FFFFFF" />
        <circle cx="63" cy="46" r="11" fill="#FFFFFF" />
        {isOops ? (
          <>
            <path d="M33 43 L41 49 M41 43 L33 49" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M59 43 L67 49 M67 43 L59 49" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="38" cy="46" r="5.5" fill="#1E293B" />
            <circle cx="62" cy="46" r="5.5" fill="#1E293B" />
            <circle cx="40" cy="44" r="1.8" fill="#FFFFFF" />
            <circle cx="64" cy="44" r="1.8" fill="#FFFFFF" />
          </>
        )}

        {/* Beak */}
        <polygon points="44,55 56,55 50,64" fill="#FFC800" />
      </svg>

      {isFire && (
        <span className="absolute -right-1 -top-1 rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-black text-white shadow">
          🔥
        </span>
      )}
    </motion.div>
  )
}

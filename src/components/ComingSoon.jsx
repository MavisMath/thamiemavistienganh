import { motion } from 'framer-motion'
import { Hammer } from 'lucide-react'

/** Khung tạm cho các Tab sẽ được xây ở các bước tiếp theo. */
export default function ComingSoon({ icon: Icon, title, step, color, features }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-2xl"
    >
      <div className="rounded-3xl border-2 border-duo-gray p-6 sm:p-8">
        <div className="mb-4 flex items-center gap-3">
          <div className={`rounded-2xl bg-[#f7f7f7] p-3 ${color}`}>
            <Icon className="h-8 w-8" />
          </div>
          <div>
            <h1 className="text-2xl font-black">{title}</h1>
            <p className="flex items-center gap-1 text-sm font-bold text-duo-muted">
              <Hammer className="h-4 w-4" /> Sẽ được xây dựng ở {step}
            </p>
          </div>
        </div>
        <ul className="space-y-2">
          {features.map((f) => (
            <li key={f} className="flex gap-2 rounded-xl bg-[#f7f7f7] px-4 py-3 text-sm font-semibold">
              <span className={color}>●</span> {f}
            </li>
          ))}
        </ul>
      </div>
    </motion.section>
  )
}

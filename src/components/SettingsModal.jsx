import { useState, useEffect } from 'react'
import { X, KeyRound, Infinity as InfinityIcon, Trash2, Unlock } from 'lucide-react'

export default function SettingsModal({
  open,
  onClose,
  apiKey,
  onSaveApiKey,
  model,
  onSaveModel,
  unlimitedHearts,
  onToggleUnlimitedHearts,
  unlockAll,
  onToggleUnlockAll,
  onResetProgress,
}) {
  const [draftKey, setDraftKey] = useState(apiKey || '')
  const [draftModel, setDraftModel] = useState(model || 'gemini-2.5-flash')

  useEffect(() => {
    if (open) {
      setDraftKey(apiKey || '')
      setDraftModel(model || 'gemini-2.5-flash')
    }
  }, [open, apiKey, model])

  if (!open) return null

  const handleSave = (e) => {
    e.preventDefault()
    onSaveApiKey(draftKey.trim())
    onSaveModel(draftModel)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-3xl border-2 border-duo-gray bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black text-duo-ink">Cài đặt ShadowLingo</h2>
          <button
            onClick={onClose}
            className="rounded-xl p-1.5 text-duo-muted hover:bg-slate-100"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-5">
          <div>
            <label className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-duo-muted">
              <KeyRound className="h-3.5 w-3.5 text-duo-blue" /> Gemini API Key
            </label>
            <input
              type="password"
              value={draftKey}
              onChange={(e) => setDraftKey(e.target.value)}
              placeholder="AIza..."
              className="mt-1.5 w-full rounded-2xl border-2 border-duo-gray px-3.5 py-2.5 text-sm font-bold outline-none focus:border-duo-blue"
            />
            <p className="mt-1 text-xs font-semibold text-duo-muted">
              Key chỉ lưu cục bộ trong localStorage trình duyệt để chấm Speaking AI &amp; tạo bài học mới.
            </p>
          </div>

          <div>
            <label className="text-xs font-extrabold uppercase text-duo-muted">Model Gemini</label>
            <select
              value={draftModel}
              onChange={(e) => setDraftModel(e.target.value)}
              className="mt-1.5 w-full rounded-2xl border-2 border-duo-gray bg-white px-3.5 py-2.5 text-sm font-bold outline-none focus:border-duo-blue"
            >
              <option value="gemini-2.5-flash">gemini-2.5-flash (Nhanh, khuyên dùng)</option>
              <option value="gemini-2.5-pro">gemini-2.5-pro (Chấm sâu hơn)</option>
              <option value="gemini-2.0-flash">gemini-2.0-flash (Ổn định, dự phòng)</option>
            </select>
          </div>

          <div className="flex items-center justify-between rounded-2xl border-2 border-duo-gray bg-slate-50 p-3.5">
            <div className="flex items-center gap-2.5">
              <InfinityIcon className="h-5 w-5 text-duo-blue" />
              <div>
                <div className="text-sm font-black">Luyện thi không giới hạn</div>
                <div className="text-xs font-semibold text-duo-muted">Tắt mất tim khi đọc dưới 80%</div>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleUnlimitedHearts}
              className={`h-7 w-12 rounded-full p-1 transition-colors ${
                unlimitedHearts ? 'bg-duo-green' : 'bg-slate-300'
              }`}
            >
              <span
                className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  unlimitedHearts ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between rounded-2xl border-2 border-duo-gray bg-slate-50 p-3.5">
            <div className="flex items-center gap-2.5">
              <Unlock className="h-5 w-5 text-amber-500" />
              <div>
                <div className="text-sm font-black">Mở khóa tất cả để test</div>
                <div className="text-xs font-semibold text-duo-muted">
                  Mở toàn bộ màn chơi trên Bản đồ lộ trình
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleUnlockAll}
              className={`h-7 w-12 rounded-full p-1 transition-colors ${
                unlockAll ? 'bg-amber-500' : 'bg-slate-300'
              }`}
            >
              <span
                className={`block h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  unlockAll ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Đặt lại toàn bộ XP, Streak và tiến độ bài học?')) {
                  onResetProgress()
                  onClose()
                }
              }}
              className="flex items-center gap-1.5 rounded-2xl border-2 border-red-200 px-3.5 py-2.5 text-xs font-black text-red-600 hover:bg-red-50"
            >
              <Trash2 className="h-4 w-4" /> Reset tiến độ
            </button>

            <button
              type="submit"
              className="rounded-2xl border-2 border-b-4 border-duo-green-dark bg-duo-green px-6 py-2.5 text-sm font-black text-white hover:brightness-105 active:translate-y-0.5 active:border-b-2"
            >
              Lưu cài đặt
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

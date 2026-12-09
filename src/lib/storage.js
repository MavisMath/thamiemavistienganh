// Tập trung toàn bộ key localStorage của ứng dụng tại một chỗ
export const STORAGE_KEYS = {
  geminiApiKey: 'shadowlingo.geminiApiKey',
  activeTab: 'shadowlingo.activeTab',
}

export function getGeminiApiKey() {
  try {
    // Giá trị được lưu dạng JSON bởi hook useLocalStorage
    const raw = localStorage.getItem(STORAGE_KEYS.geminiApiKey)
    return raw ? JSON.parse(raw) : ''
  } catch {
    return ''
  }
}

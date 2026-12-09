const KEYS = {
  STATS: 'shadowlingo_stats_v1',
  COMPLETED: 'shadowlingo_completed_v1',
  FLASHCARDS: 'shadowlingo_flashcards_v1',
  PRONUNCIATION_VAULT: 'shadowlingo_pronunciation_vault_v1',
  TRAP_VAULT: 'shadowlingo_trap_vault_v1',
  CUSTOM_LESSONS: 'shadowlingo_custom_lessons_v1',
  CUSTOM_EXAMS: 'shadowlingo_custom_exams_v1',
  API_KEY: 'shadowlingo_gemini_api_key',
  MODEL: 'shadowlingo_gemini_model',
}

export function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

export function saveJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // ignore storage quota errors
  }
}

export { KEYS }

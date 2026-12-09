export function normalizeWords(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9'\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
}

function levenshtein(a, b) {
  const m = a.length
  const n = b.length
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0))
  for (let i = 0; i <= m; i++) dp[i][0] = i
  for (let j = 0; j <= n; j++) dp[0][j] = j
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1])
    }
  }
  return dp[m][n]
}

export function compareSpeech(target, spoken) {
  const spokenWords = normalizeWords(spoken)
  const spokenSet = new Set(spokenWords)
  let matched = 0
  let totalTargetWords = 0
  const wrongWords = []

  const tokens = target.split(/\s+/).map((raw) => {
    const clean = raw.toLowerCase().replace(/[^a-z0-9']/g, '')
    if (!clean || raw === '/') {
      return { raw, clean: '', status: 'neutral' }
    }
    totalTargetWords++

    if (spokenSet.has(clean)) {
      matched++
      return { raw, clean, status: 'good' }
    }

    // Kiểm tra lỗi gần đúng (đặc biệt lỗi nuốt âm cuối -s, -es, -ed)
    const near = spokenWords.some((w) => {
      if (w.length >= 3 && clean.length >= 3) {
        if (clean.replace(/(s|es|ed|ing)$/, '') === w.replace(/(s|es|ed|ing)$/, '')) return true
        return levenshtein(w, clean) <= 2 && Math.abs(w.length - clean.length) <= 2
      }
      return false
    })

    if (near) {
      matched += 0.55
      return { raw, clean, status: 'warn' }
    }

    wrongWords.push(clean)
    return { raw, clean, status: 'bad' }
  })

  const score = totalTargetWords ? Math.round((matched / totalTargetWords) * 100) : 0
  return { tokens, score, wrongWords }
}

export function calculateWPM(spokenText, durationMs) {
  const words = normalizeWords(spokenText).length
  if (!words || !durationMs || durationMs < 800) return 0
  return Math.round((words / durationMs) * 60000)
}

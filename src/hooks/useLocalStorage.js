import { useCallback, useEffect, useState } from 'react'

/** useState đồng bộ với localStorage (lưu chuỗi hoặc JSON). */
export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw !== null ? JSON.parse(raw) : initialValue
    } catch {
      return initialValue
    }
  })

  useEffect(() => {
    try {
      if (value === undefined || value === null || value === '') {
        localStorage.removeItem(key)
      } else {
        localStorage.setItem(key, JSON.stringify(value))
      }
    } catch {
      /* ignore quota / private mode */
    }
  }, [key, value])

  const remove = useCallback(() => setValue(initialValue), [initialValue])

  return [value, setValue, remove]
}

import { useCallback, useEffect, useState } from 'react'
import useSound from 'use-sound'
import { isSoundEnabled, setSoundEnabled, SOUND_CHANGE_EVENT, SOUND_STORAGE_KEY } from '../utils/sound'

// Thay cho useSound: chỉ phát khi người dùng đang bật âm thanh.
export function useAppSound(url, options) {
  const [play] = useSound(url, options)
  return useCallback((...args) => {
    if (isSoundEnabled()) play(...args)
  }, [play])
}

// State bật/tắt cho UI. Chỉ đọc localStorage ở client (sau mount) để tránh lệch SSR.
export function useSoundEnabled() {
  const [enabled, setEnabled] = useState(true)

  useEffect(() => {
    setEnabled(isSoundEnabled())
    const onChange = (e) => setEnabled(!!e.detail)
    const onStorage = (e) => {
      if (e.key === SOUND_STORAGE_KEY) setEnabled(isSoundEnabled())
    }
    window.addEventListener(SOUND_CHANGE_EVENT, onChange)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener(SOUND_CHANGE_EVENT, onChange)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  const toggle = useCallback(() => setSoundEnabled(!isSoundEnabled()), [])
  return [enabled, toggle]
}

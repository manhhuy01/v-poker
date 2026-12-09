// Setting bật/tắt âm thanh, lưu ở localStorage. Mặc định: bật.
// Mọi âm thanh trong app phát qua hook useAppSound (hooks/useAppSound.js),
// hook này kiểm tra isSoundEnabled() ngay lúc phát.
const SOUND_STORAGE_KEY = 'v-poker:sound-enabled'
const SOUND_CHANGE_EVENT = 'v-poker:sound-change'

const isSoundEnabled = () => {
  if (typeof window === 'undefined') return true
  try {
    return window.localStorage.getItem(SOUND_STORAGE_KEY) !== 'false'
  } catch (err) {
    return true
  }
}

const setSoundEnabled = (enabled) => {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, enabled ? 'true' : 'false')
  } catch (err) {
    // localStorage bị chặn (private mode...): bỏ qua, chỉ không lưu được lựa chọn
  }
  window.dispatchEvent(new CustomEvent(SOUND_CHANGE_EVENT, { detail: !!enabled }))
}

module.exports = { SOUND_STORAGE_KEY, SOUND_CHANGE_EVENT, isSoundEnabled, setSoundEnabled }

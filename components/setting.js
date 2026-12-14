import { useState, useRef } from 'react'
import { updateSetting, resetBalanceAllPlayers } from '../api/poker'
import { useToasts } from 'react-toast-notifications'
import Spin from './spin'
import Modal from './modal'

export default function setting({ data }) {
  const [isOpen, setOpen] = useState(false);
  const sbInput = useRef(null);
  // Turn timer: mặc định bật, 60 giây/lượt (server cũng mặc định như vậy).
  const [timerEnabled, setTimerEnabled] = useState(data?.turnTimerEnabled !== false);
  const [timerSec, setTimerSec] = useState(String(data?.turnTimeoutSec || 60));
  const [loading, setLoading] = useState(false)
  const [loadingReset, setLoadingReset] = useState(false)
  const { addToast } = useToasts()

  const confirm = async () => {
    setLoading(true)
    let sbVal = sbInput.current.value;
    if (!+sbVal) {
      addToast('sb input phải là số', { appearance: 'error' })
      return setLoading(false)
    }
    const sec = Math.round(+timerSec);
    if (timerEnabled && (!sec || sec < 5 || sec > 300)) {
      addToast('Số giây mỗi lượt phải từ 5 đến 300', { appearance: 'error' })
      return setLoading(false)
    }
    try {
      await updateSetting({
        smallBlind: +sbVal,
        turnTimerEnabled: timerEnabled,
        ...(sec >= 5 && sec <= 300 ? { turnTimeoutSec: sec } : {}),
      });
      addToast('Cập nhật thành công', { appearance: 'success' })
      setOpen(false)
    } catch (err) {
      addToast('update setting fail', { appearance: 'error' })
    } finally {
      setLoading(false)
    }
  }

  const openModal = () => {
    setTimerEnabled(data?.turnTimerEnabled !== false);
    setTimerSec(String(data?.turnTimeoutSec || 60));
    setOpen(true);
  }

  const handleResetBalanceAll = async () => {
    if (!window.confirm('Bạn có chắc chắn muốn reset số dư của TẤT CẢ người chơi về 0?')) return
    
    setLoadingReset(true)
    try {
      await resetBalanceAllPlayers()
      addToast('Reset số dư thành công', { appearance: 'success' })
      setOpen(false)
    } catch (err) {
      if (err?.response?.data?.error) {
        addToast(err?.response?.data?.error, { appearance: 'error' })
      } else {
        addToast('Reset số dư thất bại', { appearance: 'error' })
      }
    } finally {
      setLoadingReset(false)
    }
  }

  return (
    <>
      <button onClick={openModal} className="w-full text-left px-4 py-3 text-sm font-medium hover:bg-white/5 transition-colors flex items-center space-x-3 text-white">
        <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.717 1.717 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.717 1.717 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.717 1.717 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.717 1.717 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.717 1.717 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.717 1.717 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.717 1.717 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
        <span>Cài đặt ván</span>
      </button>

      <Modal
        isOpen={isOpen}
        onClose={() => setOpen(false)}
        loading={loading}
        onCancel={() => setOpen(false)}
        onConfirm={confirm}
        position="top"
      >
        <div className="space-y-6">
          <div className="text-center">
            <h3 className="text-xl font-black uppercase tracking-tight text-white">
              Cài đặt ván đấu
            </h3>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-[10px] uppercase font-black tracking-widest text-gray-500 ml-1">
                Small Blind (SB)
              </label>
              <div className="relative group">
                <input 
                  type="number" 
                  ref={sbInput} 
                  defaultValue={data?.smallBlind} 
                  className="w-full bg-gray-800 border border-white/10 rounded-2xl px-5 py-4 text-white font-bold text-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all hover:bg-gray-700 hover:border-white/20"
                  placeholder="Nhập giá trị SB..."
                />
                <div className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-500 font-bold">
                  CHIPS
                </div>
              </div>
            </div>

            <div className="p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl">
              <p className="text-xs text-indigo-300 font-medium leading-relaxed">
                Big Blind (BB) sẽ tự động gấp đôi Small Blind.
              </p>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] uppercase font-black tracking-widest text-gray-500 ml-1">
                Hẹn giờ mỗi lượt
              </label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  role="switch"
                  aria-checked={timerEnabled}
                  onClick={() => setTimerEnabled(!timerEnabled)}
                  className={`relative shrink-0 w-14 h-8 rounded-full transition-colors ${timerEnabled ? 'bg-emerald-500' : 'bg-gray-700'}`}
                >
                  <span className={`absolute top-1 left-1 w-6 h-6 rounded-full bg-white shadow transition-transform ${timerEnabled ? 'translate-x-6' : ''}`} />
                </button>
                <div className="relative flex-1">
                  <input
                    type="number"
                    min={5}
                    max={300}
                    value={timerSec}
                    disabled={!timerEnabled}
                    onChange={(e) => setTimerSec(e.target.value)}
                    className="w-full bg-gray-800 border border-white/10 rounded-2xl px-5 py-3 text-white font-bold text-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all disabled:opacity-40"
                  />
                  <div className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-500 font-bold">
                    GIÂY
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-gray-400 ml-1 leading-relaxed">
                {timerEnabled
                  ? 'Hết giờ mà chưa action: tự FOLD nếu phải bỏ thêm tiền, tự CHECK nếu không. Áp dụng từ ván sau.'
                  : 'Tắt: không giới hạn thời gian mỗi lượt. Áp dụng từ ván sau.'}
              </p>
            </div>

            <div className="pt-4 border-t border-white/5">
              <button 
                onClick={handleResetBalanceAll}
                disabled={loadingReset}
                className="w-full flex items-center justify-center space-x-2 py-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 font-bold text-sm tracking-widest uppercase hover:bg-rose-500/20 active:scale-[0.98] transition-all disabled:opacity-50"
              >
                {loadingReset && <Spin loading={true} />}
                <span>Reset tất cả số dư</span>
              </button>
              <p className="text-center text-[10px] text-gray-500 mt-2 font-bold uppercase tracking-tight">
                * Hành động này không thể hoàn tác
              </p>
            </div>
          </div>
        </div>
      </Modal>
    </>
  )
}
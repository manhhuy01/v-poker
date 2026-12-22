import { useState, useEffect } from 'react'
import Modal from '../modal'
import { getBetRange, toBetPayload, ALL_IN } from '../../utils/betRange'

export default function BetModal({ isOpen, onClose, onConfirm, loading, data }) {
  const [betInput, setBetInput] = useState('')
  const [sliderIndex, setSliderIndex] = useState(0)

  // Mọi số trong modal là tổng cược trong vòng, giống betBalance mà API nhận.
  const alreadyBet = data?.user?.position?.betBalance || 0
  const { min, max, milestones } = getBetRange({
    smallBlind: data?.setting?.smallBlind,
    currentBet: data?.table?.currentBet,
    betBalance: alreadyBet,
    accBalance: data?.user?.accBalance,
  })
  const inputOf = (milestone) => (milestone.isAllIn ? ALL_IN : `${milestone.value}`)
  const total = toBetPayload(betInput, max) === ALL_IN ? max : +betInput
  const extra = total - alreadyBet

  useEffect(() => {
    if (isOpen) {
      setBetInput(inputOf(milestones[0]))
      setSliderIndex(0)
    }
  }, [isOpen, min, max])

  const handleSliderChange = (e) => {
    const index = parseInt(e.target.value)
    setSliderIndex(index)
    setBetInput(inputOf(milestones[index]))
  }

  const handleConfirm = () => onConfirm(toBetPayload(betInput, max))

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      loading={loading}
      onCancel={onClose}
      onConfirm={handleConfirm}
      position="top"
    >
      <div className="flex flex-col w-full max-h-[45dvh] overflow-y-auto no-scrollbar space-y-4 py-2">
        <div className="text-center">
          <h3 className="text-base font-black uppercase tracking-tight text-white">Đưa ra mức cược</h3>
          <p className="text-[9px] text-gray-500 font-bold uppercase tracking-widest">
            Min: <span className="text-white">{min.toLocaleString()}</span> • 
            Max: <span className="text-emerald-400">{max.toLocaleString()}</span>
          </p>
          <p className="text-xs text-gray-400 whitespace-nowrap">
            Tổng cược trong vòng
            {extra > 0 && <> • Bỏ thêm <span className="font-bold text-white">{extra.toLocaleString()}</span></>}
          </p>
        </div>

        <div className="space-y-6 px-2">
          {/* Slider Container */}
          <div className="relative pt-2 pb-2">
            <input
              type="range"
              min="0"
              max={milestones.length - 1}
              step="1"
              value={sliderIndex}
              onChange={handleSliderChange}
              className="w-full h-1.5 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
            />
            <div className="flex justify-between mt-4">
              {milestones.map((m, i) => (
                <div 
                  key={i} 
                  className={`flex flex-col items-center cursor-pointer transition-all ${i === sliderIndex ? 'scale-110' : 'opacity-40'}`}
                  onClick={() => handleSliderChange({ target: { value: i }})}
                >
                  <span className={`text-[8px] font-black uppercase mb-1 ${m.isAllIn ? 'text-rose-500' : 'text-indigo-400'}`}>
                    {m.label}
                  </span>
                  <span className="text-[10px] font-bold text-white whitespace-nowrap">
                    {m.isAllIn ? '∞' : m.value.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="relative group">
            <input
              type="text"
              autoFocus={false}
              value={betInput}
              onChange={(e) => setBetInput(e.target.value)}
              className="w-full bg-black/40 border border-white/5 rounded-2xl px-5 py-3 text-white font-black text-xl text-center focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all"
            />
            <div className="absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-black text-gray-500 tracking-widest">CHIPS</div>
          </div>
        </div>
      </div>
    </Modal>
  )
}

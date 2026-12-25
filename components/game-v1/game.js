import { useState, useEffect, useRef } from 'react'
import { useToasts } from 'react-toast-notifications'

import { useAppSound } from '../../hooks/useAppSound';

import Position from './materials/position'
import CharmPicker from '../charm/charmPicker'
import Pot from './materials/pot'
import {
  startGame, shuffleCards, preFlop, reset,
  showAllCards,
} from '../../api/poker'
import { playerAction } from '../../api/playerAction'
import { reconnectSocket } from '../../api/socket'
import BetModal from './betModal'
import Spin from '../spin'
import ChatFloating from './chatFloating'
import QuickChatInput from './quickChatInput'
import { getCallAmount } from '../../utils/callAmount'
import { getDimmedCards } from '../../utils/dimmedCards'

// Khoá nút action trong chốc lát khi vừa tới lượt: các nút hiện ra đúng chỗ nút Auto,
// người đang bấm Auto Call/Check dễ bấm nhầm Call/Bet.
const TURN_LOCK_MS = 300

// Action đã được server nhận mà sau chừng này vẫn chưa thấy state mới thì coi như socket đã chết.
const STATE_WAIT_MS = 5000

export default function Game({ data, onEditClick, onAddClick, onChatOpen, messages, countChat, charms = {}, onPickCharm }) {
  const playDingSound = useAppSound('/ding.mp3');
  const [isFullScreen, setFullScreen] = useState(false)
  const [isLoadingDealerAction, setLoadingDealerAction] = useState(false)

  const [loadingPlayerAction, setLoadingPlayerAction] = useState(false)
  const [isOpenModalBet, setOpenModalBet] = useState(false);
  const [isHiddenCard, setHiddenCard] = useState(false)
  const [autoAction, setAutoAction] = useState(null); // 'FOLD', 'CALL_CHECK'
  const [autoActionBetValue, setAutoActionBetValue] = useState(0);
  const [readyTurn, setReadyTurn] = useState(null)
  // Lượt đã action xong: giữ khoá nút tới khi state mới về, tránh bấm thêm lần nữa ở khoảng giữa.
  const [actedTurnId, setActedTurnId] = useState(null)
  const pressRef = useRef(null) // lần bấm đang chờ trả lời
  const turnId = data?.table?.turnId // mã lượt do server cấp (server cũ không có)
  const isActed = !!turnId && actedTurnId === turnId
  const { addToast } = useToasts()

  useEffect(() => {
    if (data?.user?.position?.isThinking) {
      playDingSound();

      // Execute auto action
      if (autoAction === 'FOLD' && isCanFold) {
        onActionFold();
      } else if (autoAction === 'CALL_CHECK') {
        if (isCanCheck) {
          onActionCheck();
        } else if (isCanCall && autoActionBetValue == data?.table?.currentBet) {
          onActionCall();
        }
      }
      setAutoAction(null);
      setAutoActionBetValue(0);
    }
  }, [data?.user?.position?.isThinking, autoAction, autoActionBetValue])

  // Khoá theo từng lượt. Phải tính cả vòng bài: đóng vòng rồi được đi trước ở vòng sau
  // thì isThinking vẫn true liên tục. Lượt chưa có trong readyTurn là khoá, nên nút đã khoá
  // ngay từ lần render đầu. Auto action và tự FOLD/CHECK khi hết giờ không đi qua nút.
  const turnKey = data?.user?.position?.isThinking
    ? turnId || `turn-${[data?.table?.flop, data?.table?.turn, data?.table?.river].filter((c) => c?.length).length}`
    : null;
  useEffect(() => {
    if (!turnKey) return undefined;
    const id = setTimeout(() => setReadyTurn(turnKey), TURN_LOCK_MS);
    return () => {
      clearTimeout(id);
      setReadyTurn(null);
    };
  }, [turnKey])

  // Lượt đã qua: không để cụm nút kẹt ở trạng thái đang gửi nếu request bị treo.
  const pressScope = turnId || turnKey
  useEffect(() => () => {
    pressRef.current = null;
    setLoadingPlayerAction(false);
  }, [pressScope])

  useEffect(() => {
    if (!isActed) return undefined;
    const id = setTimeout(reconnectSocket, STATE_WAIT_MS);
    return () => clearTimeout(id);
  }, [isActed])

  // Reset auto call/check if somebody raises
  useEffect(() => {
    if (autoAction === 'CALL_CHECK' && data?.table?.currentBet > autoActionBetValue) {
      setAutoAction(null);
      setAutoActionBetValue(0);
    }
  }, [data?.table?.currentBet, autoAction, autoActionBetValue])

  useEffect(() => {
    if (!data?.table?.start) {
      setAutoAction(null);
      setAutoActionBetValue(0);
    }
  }, [data?.table?.start])

  const onStart = async () => {
    setLoadingDealerAction(true)
    try {
      await startGame();
    } catch (err) {
      if (err?.response?.data?.error) {
        addToast(err?.response?.data?.error, {
          appearance: 'error',
        })
      }
    }
    setLoadingDealerAction(false)

  }

  const onShuffle = async () => {
    setLoadingDealerAction(true)
    try {
      await shuffleCards();
    } catch (err) {
      if (err?.response?.data?.error) {
        addToast(err?.response?.data?.error, {
          appearance: 'error',
        })
      }
    }
    setLoadingDealerAction(false)
  }

  const onPreFlop = async () => {
    setLoadingDealerAction(true)
    try {
      await preFlop();
    } catch (err) {
      if (err?.response?.data?.error) {
        addToast(err?.response?.data?.error, {
          appearance: 'error',
        })
      }
    }
    setLoadingDealerAction(false)
  }

  const onReset = async () => {
    if ((!data.table.finish && window.confirm('Chắc chưa bạn')) || data.table.finish) {
      setLoadingDealerAction(true)
      try {
        await reset();
      } catch (err) {
        addToast(err?.response?.data?.error || 'Chưa dọn được ván, vui lòng thử lại', {
          appearance: 'error',
        })
      }
      setLoadingDealerAction(false)
    }
  }

  const sendAction = async (action) => {
    // Mỗi lần bấm là một object riêng: trả lời đến muộn của lần bấm cũ không đụng tới lần mới.
    if (pressRef.current) return
    const press = {}
    pressRef.current = press
    setLoadingPlayerAction(true)
    try {
      await playerAction({ ...action, turnId })
      if (action.type !== 'SHOW') setActedTurnId(turnId)
    } catch (err) {
      // Mất phản hồi nhưng bàn đã sang lượt khác thì không cần báo nữa.
      const isOutdated = err?.isNetworkError && pressRef.current !== press
      if (err?.response?.data?.error && !isOutdated) {
        addToast(err?.response?.data?.error, {
          appearance: 'error',
        })
      }
    }
    if (pressRef.current === press) {
      pressRef.current = null
      setLoadingPlayerAction(false)
    }
  }

  const onActionCall = () => sendAction({ type: 'CALL' })
  const onActionFold = () => sendAction({ type: 'FOLD' })
  const onActionCheck = () => sendAction({ type: 'CHECK' })
  const onActionShow = () => sendAction({ type: 'SHOW' })

  const onActionBet = (betBalance) => {
    if (betBalance != 'all-in' && Number.isNaN(+betBalance)) {
      return addToast('Bet sai định dạng', {
        appearance: 'error',
      })
    }
    setOpenModalBet(false)
    return sendAction(betBalance == 'all-in' ? { type: 'BET', isAllIn: true } : { type: 'BET', betBalance: +betBalance })
  }

  const onShowAllCards = async () => {
    setLoadingDealerAction(true)
    try {
      await showAllCards();
    } catch (err) {
      if (err?.response?.data?.error) {
        addToast(err?.response?.data?.error, {
          appearance: 'error',
        })
      }
    }
    setLoadingDealerAction(false)
  }

  const onFullScreen = () => {
    var elem = document.documentElement;
    /* View in fullscreen */
    function openFullscreen() {
      if (elem.requestFullscreen) {
        elem.requestFullscreen();
      } else if (elem.webkitRequestFullscreen) { /* Safari */
        elem.webkitRequestFullscreen();
      } else if (elem.msRequestFullscreen) { /* IE11 */
        elem.msRequestFullscreen();
      }
    }
    function closeFullscreen() {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      } else if (document.webkitExitFullscreen) { /* Safari */
        document.webkitExitFullscreen();
      } else if (document.msExitFullscreen) { /* IE11 */
        document.msExitFullscreen();
      }
    }
    if (!isFullScreen) {
      openFullscreen();
      setFullScreen(true)
    } else {
      closeFullscreen();
      setFullScreen(false)
    }

  }

  const hideCard = () => setHiddenCard(!isHiddenCard);
  const dimmedCards = getDimmedCards(data, { isHiddenCard });
  const isFinish = data?.table?.finish;
  const isPlaying = data?.user?.position?.isPlaying || false;
  const isPreFlop = !!data?.table?.preFlop
  const isFold = data?.user?.position?.isFold || false;
  const isThinking = data?.user?.position?.isThinking || false;
  const isAllIn = data?.user?.position?.user?.accBalance == 0
    && isPlaying && !isFold
  const isCanCheck = data?.user?.position?.betBalance == data?.table?.currentBet && !isFinish
    && isPlaying && !isFold && !isAllIn && isPreFlop
  const isCanCall = !isAllIn && isPreFlop && !isCanCheck && !isFinish
  const { amount: callAmount, isAllIn: isCallAllIn } = getCallAmount({
    currentBet: data?.table?.currentBet,
    betBalance: data?.user?.position?.betBalance,
    accBalance: data?.user?.position?.user?.accBalance,
  })
  const isCanFold = !isAllIn && isPreFlop && !isFold && !isFinish
  const isCanShowCard = isFinish && !isFold && !data?.table?.isShowDown
  const isCanBet = !isAllIn && !isFinish
  const isActionDisabled = loadingPlayerAction || isActed || (isThinking && readyTurn !== turnKey)
  // Chỉ mờ khi đang gửi; khoá lúc vừa tới lượt quá ngắn, làm mờ sẽ thành nháy.
  const actionStateClass = loadingPlayerAction || isActed ? 'opacity-50 cursor-not-allowed' : 'enabled:hover:scale-105'
  return (
    <div className="game-container relative w-full h-dvh bg-gray-800 overflow-hidden">
      <div className="game-layout pt-16 pb-40 w-full h-dvh flex items-center justify-center">
        <div className="w-10/12 h-5/6 relative border-8 border-black border-emerald-500/30 rounded-[2rem] bg-green-700">
          {
            Object.keys(data?.position || {}).map((position) => (
              <Position
                key={position}
                namePos={data?.position[position].namePos}
                data={data?.position[position]}
                isThinking={data?.position[position]?.isThinking}
                pos={position}
                userName={data?.position[position]?.user?.userName}
                balance={data?.position[position]?.user?.accBalance}
                rawPosition={data?.position[position]?.rawPosition}
                bet={data?.position[position]?.betBalance}
                action={data?.position[position]?.action}
                cards={data?.position[position]?.cards}
                isFold={data?.position[position]?.isFold}
                onEditClick={onEditClick}
                onAddClick={onAddClick}
                isPlaying={data?.position[position]?.isPlaying}
                winBalance={data?.position[position]?.winBalance}
                start={data?.table?.start}
                isUserPlaying={data?.user?.position?.user?.userName == data?.position[position]?.user?.userName}
                isHiddenCard={isHiddenCard}
                hideCard={hideCard}
                result={data?.position[position]?.resultCard?.name}
                charm={charms[data?.position[position]?.user?.userName]}
                turnTimer={
                  data?.table?.turnTimer?.userName && data?.table?.turnTimer?.userName === data?.position[position]?.user?.userName
                    ? data.table.turnTimer
                    : undefined
                }
                clockOffset={data?.clockOffset}
                dimmedCards={dimmedCards}
              />
            ))
          }

          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-1/2 md:w-2/3 flex flex-col items-center pointer-events-none gap-8">
            <ChatFloating
              user={data?.user}
              onChatOpen={onChatOpen}
              messages={messages}
              count={countChat}
            />
            <Pot
              pot={data?.table?.pot}
              cards={[...(data?.table?.flop || []), data?.table?.turn, data?.table?.river].filter(Boolean)}
              start={data?.table?.start}
              dimmedCards={dimmedCards}
            />

          </div>
        </div>
      </div>
      <div onClick={onFullScreen} className="absolute top-24 left-1/2 z-10 cursor-pointer text-2xl text-white transform -translate-x-2/4 hover:scale-125 transition-all bg-black/20 p-2.5 rounded-2xl backdrop-blur-md border border-white/10 shadow-lg">&#x26F6;</div>
      <div className="absolute bottom-16 sm:bottom-24 left-0 w-full flex justify-center z-20 pointer-events-none">
        <div className="w-full max-w-md pointer-events-auto flex items-center gap-2 px-2">
          <div className="flex-1 min-w-0">
            <QuickChatInput user={data?.user} />
          </div>
          {data?.user?.position?.user && (
            <div className="md:hidden"><CharmPicker onPick={onPickCharm} /></div>
          )}
        </div>
      </div>
      <div className="sticky game-action bottom-0 left-0 flex flex-row items-center p-2 sm:p-6 justify-center gap-2 sm:gap-8 bg-black/90 backdrop-blur-3xl border-t border-white/10 w-full overflow-x-auto no-scrollbar">
        {
          data?.user?.isDealer && (
            <div className="flex flex-row items-center gap-4 sm:gap-4 shrink-0">
              {
                data?.table?.start && !data?.table?.preFlop && <button onClick={onPreFlop} className="flex-none flex flex-col items-center justify-center text-white bg-gradient-to-r from-emerald-400 to-green-600 px-3 py-3 sm:px-6 sm:py-3 rounded sm:rounded-2xl font-black text-[10px] sm:text-xs shadow-lg shadow-emerald-900/40 hover:scale-105 transition-all focus:outline-none border border-emerald-400/50" type="button">
                  <Spin loading={isLoadingDealerAction} />
                  <span className="uppercase tracking-tighter whitespace-nowrap px-0.5">Chia bài</span>
                </button>
              }
              {
                !data?.table?.start && <button onClick={onStart} className="flex-none flex flex-col items-center justify-center text-white bg-gradient-to-r from-pink-500 to-rose-600 px-3 py-3 sm:px-6 sm:py-3 rounded sm:rounded-2xl font-black text-[10px] sm:text-xs shadow-lg shadow-pink-900/40 hover:scale-105 transition-all focus:outline-none border border-pink-400/50" type="button">
                  <Spin loading={isLoadingDealerAction} />
                  <span className="uppercase tracking-tighter whitespace-nowrap px-0.5">Vào ván</span>
                </button>
              }
              {
                isFinish && !data?.table?.river && <button onClick={onShowAllCards} className="flex-none flex flex-col items-center justify-center text-white bg-gradient-to-r from-violet-500 to-purple-700 px-3 py-3 sm:px-6 sm:py-3 rounded sm:rounded-2xl font-black text-[10px] sm:text-xs shadow-lg shadow-violet-900/40 hover:scale-105 transition-all focus:outline-none border border-violet-400/50" type="button">
                  <Spin loading={isLoadingDealerAction} />
                  <span className="uppercase tracking-tighter whitespace-nowrap px-0.5">Chia Hết</span>
                </button>
              }
              {
                <button onClick={onReset} className="flex-none flex flex-col items-center justify-center text-white bg-gradient-to-r from-slate-500 to-slate-700 px-3 py-3 sm:px-6 sm:py-3 rounded sm:rounded-2xl font-black text-[10px] sm:text-xs shadow-lg shadow-slate-900/40 hover:scale-105 transition-all focus:outline-none border border-slate-400/50" type="button">
                  <Spin loading={isLoadingDealerAction} />
                  <span className="uppercase tracking-tighter whitespace-nowrap px-0.5">Thu dọn</span>
                </button>
              }
              {
                !data?.table?.start && <button onClick={onShuffle} className="flex-none flex flex-col items-center justify-center text-white bg-gradient-to-r from-indigo-500 to-blue-700 px-3 py-3 sm:px-6 sm:py-3 rounded sm:rounded-2xl font-black text-[10px] sm:text-xs shadow-lg shadow-indigo-900/40 hover:scale-105 transition-all focus:outline-none border border-indigo-400/50" type="button">
                  <Spin loading={isLoadingDealerAction} />
                  <span className="uppercase tracking-tighter whitespace-nowrap px-0.5">Xào bài</span>
                </button>
              }
            </div>
          )
        }
        {
          (!data?.table?.preFlop || isThinking || data?.table?.finish) && data?.user?.position && (
            <div className="flex flex-row items-center gap-4 sm:gap-4 shrink-0 ml-1">
              {
                isCanFold && <button onClick={onActionFold} disabled={isActionDisabled} className={`${actionStateClass} relative flex-none flex flex-col items-center justify-center text-rose-200 bg-rose-950 border border-rose-500/70 px-5 py-3 sm:px-8 sm:py-3 rounded sm:rounded-2xl font-bold text-[10px] sm:text-sm shadow-xl shadow-black/80 enabled:hover:bg-rose-900 transition-all focus:outline-none`} type="button">
                  <Spin loading={loadingPlayerAction} overlay />
                  <span className="uppercase tracking-tighter whitespace-nowrap px-0.5">Fold</span>
                </button>
              }
              {
                isCanCheck && <button onClick={onActionCheck} disabled={isActionDisabled} className={`${actionStateClass} relative flex-none flex flex-col items-center justify-center text-white bg-emerald-700 border border-emerald-400/60 px-5 py-3 sm:px-8 sm:py-3 rounded sm:rounded-2xl font-bold text-[10px] sm:text-sm shadow-lg shadow-emerald-900/40 transition-all focus:outline-none`} type="button">
                  <Spin loading={loadingPlayerAction} overlay />
                  <span className="uppercase tracking-tighter whitespace-nowrap px-0.5">Check</span>
                </button>
              }
              {
                isCanCall && (
                  <button onClick={onActionCall} disabled={isActionDisabled} className={`${actionStateClass} relative flex-none flex flex-col items-center justify-center text-white ${isCallAllIn ? 'bg-orange-700 border-orange-300' : 'bg-emerald-700 border-emerald-400/60'} border min-w-[4.25rem] px-2 py-1.5 sm:px-8 sm:py-1.5 rounded sm:rounded-2xl font-bold text-[10px] shadow-xl shadow-black/40 transition-all focus:outline-none`} type="button">
                    <Spin loading={loadingPlayerAction} overlay />
                    <span className="uppercase tracking-tighter whitespace-nowrap px-0.5 leading-3">{isCallAllIn ? 'Call All-in' : 'Call'}</span>
                    <span className={`whitespace-nowrap px-0.5 ${callAmount >= 1000000 ? 'text-xs tracking-tighter' : 'text-sm'} leading-[15px] sm:text-base sm:leading-5 font-black tabular-nums`}>{callAmount.toLocaleString()}</span>
                  </button>
                )
              }

              {
                isCanBet && data?.table?.start && (
                  <button onClick={() => setOpenModalBet(true)} className={`${actionStateClass} relative flex-none flex flex-col items-center justify-center text-white bg-gradient-to-br from-blue-600 to-indigo-700 border border-blue-400/40 min-w-[4rem] px-4 py-3 sm:px-8 sm:py-3 rounded sm:rounded-2xl font-bold text-[10px] sm:text-sm shadow-xl shadow-blue-900/40 transition-all focus:outline-none`} type="button" disabled={isActionDisabled}>
                    <Spin loading={loadingPlayerAction} overlay />
                    <span className="uppercase tracking-tighter whitespace-nowrap px-0.5">{data?.table?.currentBet > 0 ? 'Raise' : 'Bet'}</span>
                  </button>
                )
              }

              {
                isCanShowCard && (
                  <button onClick={onActionShow} disabled={isActionDisabled} className={`${actionStateClass} relative flex-none flex flex-col items-center justify-center text-white bg-gradient-to-br from-emerald-500 to-teal-700 border border-emerald-400/40 px-5 py-3 sm:px-8 sm:py-3 rounded sm:rounded-2xl font-bold text-[10px] sm:text-sm shadow-xl shadow-emerald-900/40 transition-all focus:outline-none`} type="button">
                    <Spin loading={loadingPlayerAction} overlay />
                    <span className="uppercase tracking-tighter whitespace-nowrap px-0.5">Show</span>
                  </button>
                )
              }
            </div>
          )
        }
        {
          !isThinking && isPlaying && !isFold && isPreFlop && !isFinish && (
            <div className="flex flex-row items-center gap-2 sm:gap-4 shrink-0 px-2">
              <button 
                onClick={() => setAutoAction(autoAction === 'FOLD' ? null : 'FOLD')}
                className={`flex-none flex items-center justify-center px-4 py-3 rounded-xl font-bold text-[10px] sm:text-xs transition-all border ${autoAction === 'FOLD' ? 'bg-rose-600 text-white border-rose-400 shadow-lg shadow-rose-900/50 scale-105' : 'bg-gray-900/50 text-gray-400 border-white/5 hover:bg-white/5'}`}
              >
                AUTO FOLD
              </button>
              <button 
                onClick={() => {
                  if (autoAction === 'CALL_CHECK') {
                    setAutoAction(null);
                  } else {
                    setAutoAction('CALL_CHECK');
                    setAutoActionBetValue(data?.table?.currentBet || 0);
                  }
                }}
                className={`flex-none flex items-center justify-center px-4 py-3 rounded-xl font-bold text-[10px] sm:text-xs transition-all border ${autoAction === 'CALL_CHECK' ? 'bg-indigo-600 text-white border-indigo-400 shadow-lg shadow-indigo-900/50 scale-105' : 'bg-gray-900/50 text-gray-400 border-white/5 hover:bg-white/5'}`}
              >
                AUTO CALL/CHECK
              </button>
            </div>
          )
        }
        {data?.user?.position?.user && (
          <div className="hidden md:flex shrink-0"><CharmPicker onPick={onPickCharm} /></div>
        )}
      </div>
      <BetModal
        isOpen={isOpenModalBet}
        onClose={() => setOpenModalBet(false)}
        loading={loadingPlayerAction}
        onConfirm={onActionBet}
        data={data}
      />
    </div>
  )
}

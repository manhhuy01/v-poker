import Card from './card'
import TurnTimerRing from './turnTimerRing'
import CharmBadge from '../../charm/charmBadge'
import { IconEye, IconEyeOff } from '../../poker/icons'
import { positionName } from '../../../utils/positions'

const MAP_RS = {
  'highHand': 'Bluff',
  'onePair': '1 đôi',
  'twoPair': '2 đôi',
  'totk': 'Sám cô',
  'fullHouse': 'Cù lũ',
  'quad': 'Tứ Quý',
  'straight': 'Sảnh',
  'flush': 'Thùng',
  'straightFlush': 'Thùng fá Sảnh'
}

// Mỗi vị trí một màu để nhìn bàn là biết ngay ai đang ở đâu.
const POSITION_COLORS = {
  D: 'bg-yellow-300 text-yellow-700',
  SB: 'bg-blue-300 text-blue-700',
  BB: 'bg-red-300 text-red-700',
  CO: 'bg-violet-300 text-violet-800',
  UTG: 'bg-emerald-300 text-emerald-800',
  HJ: 'bg-orange-300 text-orange-800',
  LJ: 'bg-pink-300 text-pink-800',
  'UTG+1': 'bg-teal-300 text-teal-800',
  'UTG+2': 'bg-indigo-300 text-indigo-800',
}

export default function position({
  pos = 0,
  namePos = '',
  userName = '',
  cards,
  balance = 0,
  bet,
  isThinking = false,
  onEditClick,
  onAddClick,
  rawPosition,
  action,
  isFold,
  isPlaying,
  winBalance,
  start,
  isUserPlaying,
  isHiddenCard = true,
  hideCard,
  result,
  charm,
  turnTimer,
  clockOffset,
}) {
  let className;
  switch (+pos) {
    case 1:
      className = 'bottom-0 left-1/2'
      break;
    case 2:
      className = 'left-0 bottom-1/5 sm:bottom-0 sm:left-1/4'
      break;
    case 3:
      className = 'bottom-1/2 left-0 sm:bottom-1/4'
      break;
    case 4:
      className = 'left-0 top-1/5 sm:top-1/4 sm:left-0';
      break;
    case 5:
      className = 'top-0 left-1/4 sm:top-3 sm:left-1/3'
      break;
    case 6:
      className = 'top-0 left-3/4 sm:top-3 sm:left-2/3'
      break;
    case 7:
      className = 'right-0 top-1/5 sm:top-1/4 sm:right-0'
      break;
    case 8:
      className = 'bottom-1/2 right-0 sm:bottom-1/4'
      break;
    case 9:
      className = 'right-0 bottom-1/5 sm:bottom-0 sm:right-1/4'

      break;

    default:
      break;
  }

  let chipClassName = 'opacity-0';

  if (bet || (action && action !== 'fold')) {
    chipClassName = 'opacity-100 '
    switch (+pos) {
      case 1:
        chipClassName += '-translate-y-20 md:-translate-y-24';
        break;
      case 2:
        chipClassName += '-translate-y-8 translate-x-16 sm:-translate-y-20 sm:translate-x-0 md:-translate-y-24';
        break;
      case 3:
        chipClassName += 'translate-x-16 sm:-translate-y-8';
        break;
      case 4:
        chipClassName += 'translate-x-16 translate-y-8';
        break;
      case 5:
        chipClassName += 'translate-x-4 translate-y-16 sm:translate-x-0 md:translate-y-20';
        break;
      case 6:
        chipClassName += 'translate-y-16 -translate-x-4 sm:translate-x-0 md:translate-y-20';
        break;
      case 7:
        chipClassName += '-translate-x-16 translate-y-8';
        break;
      case 8:
        chipClassName += '-translate-x-16 sm:-translate-y-8';
        break;
      case 9:
        chipClassName += '-translate-y-8 -translate-x-16 sm:-translate-y-20 sm:translate-x-0 md:-translate-y-24';

        break;

      default:
        break;
    }
  }

  let winChipClassName = '';

  if (winBalance) {
    winChipClassName = 'opacity-100 ';
    switch (+pos) {
      case 1:
        winChipClassName += '-top-48 sm:-top-36 translate-y-28 sm:translate-y-16 md:translate-y-12';
        break;
      case 2:
        winChipClassName += '-top-28 left-28 sm:-top-32 sm:left-12 md:-top-36 md:left-24 translate-y-20 -translate-x-16 sm:translate-y-12 sm:-translate-x-16 md:translate-y-12 md:-translate-x-28';
        break;
      case 3:
        winChipClassName = '-right-36 sm:-right-48 sm:-top-16 md:-right-52 -translate-x-12 sm:-translate-x-24 sm:translate-y-8 md:-translate-x-24';
        break;
      case 4:
        winChipClassName = '-right-48 top-24 sm:top-16 md:-right-52 -translate-x-24 -translate-y-16 sm:-translate-y-8 md:-translate-x-28';
        break;
      case 5:
        winChipClassName = 'left-4 top-48 sm:left-0 sm:top-24 md:left-20 md:top-32 -translate-x-4 -translate-y-32 sm:-translate-y-8 sm:-translate-x-4 md:-translate-y-12 md:-translate-x-24';
        break;
      case 6:
        winChipClassName = 'right-4 top-48 sm:right-0 sm:top-24 md:right-20 md:top-32 translate-x-4 -translate-y-32 sm:-translate-y-8 sm:translate-x-4 md:-translate-y-12 md:translate-x-24';
        break;
      case 7:
        winChipClassName = '-left-48 top-24 sm:top-16 md:-left-52 translate-x-24 -translate-y-16 sm:-translate-y-8 md:translate-x-28';
        break;
      case 8:
        winChipClassName = '-left-36 sm:-left-48 sm:-top-16 md:-left-52 translate-x-12 sm:translate-x-24 sm:translate-y-8 md:translate-x-24';
        break;
      case 9:
        winChipClassName = '-top-28 right-28 sm:-top-32 sm:right-12 md:-top-36 md:right-24 translate-y-20 translate-x-16 sm:translate-y-12 sm:translate-x-16 md:translate-y-12 md:translate-x-28';

        break;

      default:
        break;
    }
  } else {
    winChipClassName = 'opacity-0 ';
    switch (+pos) {
      case 1:
        winChipClassName+= '-top-48 sm:-top-36';
        break;
      case 2:
        winChipClassName += '-top-28 left-28 sm:-top-32 sm:left-12 md:-top-36 md:left-24';
        break;
      case 3:
        winChipClassName += '-right-36 sm:-right-48 sm:-top-16 md:-right-52';
        break;
      case 4:
        winChipClassName += '-right-48 top-24 sm:top-16 md:-right-52';
        break;
      case 5:
        winChipClassName += 'left-4 top-48 sm:left-0 sm:top-24 md:left-20 md:top-32';
        break;
      case 6:
        winChipClassName += 'right-4 top-48 sm:right-0 sm:top-24 md:right-20 md:top-32';
        break;
      case 7:
        winChipClassName += '-left-48 top-24 sm:top-16 md:-left-52';
        break;
      case 8:
        winChipClassName += '-left-36 sm:-left-48 sm:-top-16 md:-left-52';
        break;
      case 9:
        winChipClassName += '-top-28 right-28 sm:-top-32 sm:right-12 md:-top-36 md:right-24';

        break;

      default:
        break;
    }
  }

  const posClassName = POSITION_COLORS[namePos] || 'bg-gray-200 text-gray-800'
  const visibleAction = action && action !== 'fold' ? action : '';
  const showResult = !!result && !isFold && !isHiddenCard;
  const actionClassName = {
    'all-in': 'bg-red-600 text-white border-red-200 shadow-red-900/80',
    raise: 'bg-yellow-400 text-black border-yellow-100 shadow-yellow-900/70',
    call: 'bg-white/20 text-white border-white/30 shadow-black/40',
    check: 'bg-emerald-500/80 text-white border-emerald-200 shadow-emerald-900/50',
  }[visibleAction] || 'bg-blue-500 text-white border-blue-100 shadow-blue-900/60';
  return (
    <div className={`items-center flex flex-col absolute w-0 h-0 ${className}`}>
      <div className={`${isThinking ? 'border-gray-700 animate-pulse bg-yellow-500' : 'border-gray-700 bg-gray-600'} rounded-full w-20 h-20  -top-8 absolute  border-4`} />
      {isThinking && !!turnTimer && <TurnTimerRing turnTimer={turnTimer} clockOffset={clockOffset} />}
      {
        !userName && (
          <div onClick={() => onAddClick(rawPosition || pos)} className=" absolute z-10 text-white w-max -top-6 text-base p-5 cursor-pointer">+</div>
        )
      }
      {
        !!userName && (
          <>

            <div className="z-10 absolute -top-11 md:-top-14 flex">
              {
                cards && cards.map((c, i) => {
                  return <Card data={c} key={i} isFold={isFold} isHidden={isHiddenCard && isUserPlaying} />
                })
              }
              {/* The charm stands right on top of the cards: it only shows for a few seconds.
                  On the hero's own seat it stands just to the right so their hole cards stay visible. */}
              {!!charm && (
                <CharmBadge
                  key={charm.id}
                  type={charm.type}
                  value={charm.value}
                  className={isUserPlaying ? 'left-full ml-1.5 bottom-0' : 'left-1/2 -ml-[17px] bottom-0'}
                />
              )}
            </div>
            <div onClick={() => onEditClick(userName)} className="text-white pr-1 pl-1 rounded border-yellow-600 border bg-gray-900 text-xs z-10 cursor-pointer">{userName}</div>
            {/* Position name and hand result share one row so they can't overlap. */}
            {(!!namePos || showResult) && (
              <div className="absolute top-8 z-20 flex items-center gap-1">
                {
                  !!namePos && (
                    <div
                      title={positionName(namePos) || undefined}
                      className={`${posClassName} font-extrabold text-xs pl-1 pr-1 rounded`}
                    >
                      {namePos}
                    </div>
                  )
                }
                {
                  showResult && <span className="whitespace-nowrap rounded pl-1 pr-1 bg-blue-900 text-white bg-opacity-70 font-bold">{MAP_RS[result]}</span>
                }
              </div>
            )}
            <div className="bg-gray-900 text-blue-400 pr-2 pl-2 rounded z-10 text-xs w-max">${isPlaying && !balance && start ? 'ALL IN' : balance}</div>
            {isUserPlaying && (
              <button
                type="button"
                onClick={hideCard}
                className={`${isHiddenCard ? 'text-red-500' : 'text-white'} absolute left-16 -top-1 z-20 flex h-7 w-7 items-center justify-center cursor-pointer`}
                title={isHiddenCard ? 'Hiện bài của tôi' : 'Ẩn bài của tôi'}
                aria-label={isHiddenCard ? 'Hiện bài của tôi' : 'Ẩn bài của tôi'}
              >
                {isHiddenCard ? <IconEyeOff className="h-5 w-5" /> : <IconEye className="h-5 w-5" />}
              </button>
            )}

            <div className={`${chipClassName} transform transition transition-transform absolute flex w-max flex-col items-center justify-center text-xs font-bold text-white`}>
              {
                !!bet && (
                  <div className="flex items-center justify-center">
                    <img className="w-4 h-4 max-w-none mr-1" src="/chip.svg" alt="chip" />
                    <span>{bet}</span>
                  </div>
                )
              }
              {
                !!visibleAction && <span className={`${actionClassName} ${bet ? 'mt-0.5' : ''} w-max whitespace-nowrap rounded border px-1 uppercase leading-tight shadow-lg`}>{visibleAction}</span>
              }
            </div>
              
            <div className={`${winChipClassName} transform transition transition-transform w-max absolute flex items-center justify-center text-xs font-bold text-white`}>
              <span> {`+ ${winBalance}`}</span>
              <img className="ml-1 w-4 h-4 max-w-none mr-1" src="/chip.svg" alt="chip" />
            </div>

          </>
        )
      }

    </div>
  )
}

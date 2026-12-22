import { useEffect, useState } from 'react'
import { BODIES, WEATHERS, type Facts, type Quick } from '../../data/types'

export const EMPTY_FACTS: Facts = { sleep: null, mood: null, body: null }
export const EMPTY_QUICK: Quick = { weather: null, line: '' }

const SLEEP_HOURS = Array.from({ length: 19 }, (_, i) => 3 + i * 0.5) // 3〜12時間

/** 睡眠・気分・体調をタップだけで残す。同じものをもう一度押すと取り消し */
export function FactsLog({ facts, onChange, disabled }: { facts: Facts; onChange: (f: Facts) => void; disabled: boolean }) {
  return (
    <section className="facts" aria-label="今日の記録">
      <div className="fact">
        <span className="fact-name">睡眠</span>
        <select
          aria-label="睡眠"
          value={facts.sleep ?? ''}
          disabled={disabled}
          onChange={(e) => onChange({ ...facts, sleep: e.target.value === '' ? null : Number(e.target.value) })}
        >
          <option value="">—</option>
          {SLEEP_HOURS.map((h) => <option key={h} value={h}>{h}時間</option>)}
        </select>
      </div>
      <div className="fact">
        <span className="fact-name">気分</span>
        <span className="stars">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-label={`気分 ${n}`}
              aria-pressed={facts.mood === n}
              className={facts.mood !== null && n <= facts.mood ? 'star on' : 'star'}
              disabled={disabled}
              onClick={() => onChange({ ...facts, mood: facts.mood === n ? null : n })}
            >
              ★
            </button>
          ))}
        </span>
      </div>
      <div className="fact">
        <span className="fact-name">体調</span>
        <span className="chips">
          {BODIES.map((b) => (
            <button
              key={b}
              type="button"
              aria-pressed={facts.body === b}
              disabled={disabled}
              onClick={() => onChange({ ...facts, body: facts.body === b ? null : b })}
            >
              {b}
            </button>
          ))}
        </span>
      </div>
    </section>
  )
}

export const HINTS = ['今朝、目が覚めたこと', '温かい飲み物', '眠れる布団があること', '昨日の自分が頑張ったこと', '誰かが作ってくれたごはん']

/** 感謝が浮かばない日の助け舟。無理に探させない */
export function GratitudeHints({ onPick, onQuick }: { onPick: (hint: string) => void; onQuick: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="hints">
      <button type="button" className="link" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        浮かばないときのヒント
      </button>
      {open && (
        <div className="hint-list">
          {HINTS.map((h) => (
            <button key={h} type="button" className="chip-button" onClick={() => onPick(h)}>{h}</button>
          ))}
          <p className="note">
            感謝が浮かばない日は、事実だけ書いても大丈夫です。
            <button type="button" className="link" onClick={onQuick}>1行だけにする</button>
          </p>
        </div>
      )}
    </div>
  )
}

/** 天気と1行だけの記録 */
export function QuickEntry({ quick, onChange, disabled }: { quick: Quick; onChange: (q: Quick) => void; disabled: boolean }) {
  return (
    <section className="quick">
      <p className="note">今日は1行だけ。それで十分です。</p>
      <div className="chips weather" role="group" aria-label="天気">
        {WEATHERS.map((w) => (
          <button
            key={w}
            type="button"
            aria-pressed={quick.weather === w}
            disabled={disabled}
            onClick={() => onChange({ ...quick, weather: quick.weather === w ? null : w })}
          >
            {w}
          </button>
        ))}
      </div>
      <label>
        今日の1行
        <input value={quick.line} disabled={disabled} onChange={(e) => onChange({ ...quick, line: e.target.value })} />
      </label>
    </section>
  )
}

export const FIVE_MINUTES = 5 * 60

/** 書き始めてからの秒数。startedAt が null の間は数えない */
export function useElapsed(startedAt: number | null): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (startedAt === null) return
    setNow(Date.now())
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [startedAt])
  return startedAt === null ? 0 : Math.max(0, Math.floor((now - startedAt) / 1000))
}

/** 5分の目安。急かさず、過ぎたら「途中でも保存してよい」と伝える */
export function FiveMinuteBar({ elapsed }: { elapsed: number }) {
  const done = elapsed >= FIVE_MINUTES
  return (
    <div className="five">
      <div
        className="five-bar"
        role="progressbar"
        aria-label="5分の目安"
        aria-valuemin={0}
        aria-valuemax={FIVE_MINUTES}
        aria-valuenow={Math.min(elapsed, FIVE_MINUTES)}
      >
        <span style={{ width: `${(Math.min(elapsed, FIVE_MINUTES) / FIVE_MINUTES) * 100}%` }} />
      </div>
      {done && <p className="note">5分たちました。埋まっていない欄があっても、保存して大丈夫です</p>}
    </div>
  )
}

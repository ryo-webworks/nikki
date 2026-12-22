import { useEffect } from 'react'

export type Theme = 'morning' | 'night'

/** 5:00〜16:59 は朝、17:00〜翌4:59 は夜（端末のローカル時刻） */
export function themeAt(now: Date): Theme {
  const h = now.getHours()
  return h >= 5 && h < 17 ? 'morning' : 'night'
}

const BAR: Record<Theme, string> = { morning: '#fbf6ef', night: '#0a0e1c' }

/** 今の時間帯を html に反映する。描画前に main.tsx から1回呼び、開いた瞬間の色の変化を防ぐ */
export function applyTimeTheme() {
  const theme = themeAt(new Date())
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BAR[theme])
}

/** 時間帯に合わせて html の data-theme を切り替える。1分ごとと、画面に戻ったときに見直す */
export function TimeTheme() {
  useEffect(() => {
    applyTimeTheme()
    // 開いた直後は動かさず、使っている途中の切り替えだけゆっくり変える
    const anim = setTimeout(() => document.documentElement.classList.add('theme-anim'), 500)
    const id = setInterval(applyTimeTheme, 60_000)
    document.addEventListener('visibilitychange', applyTimeTheme)
    return () => {
      clearTimeout(anim)
      clearInterval(id)
      document.removeEventListener('visibilitychange', applyTimeTheme)
    }
  }, [])
  return null
}

import { describe, expect, it } from 'vitest'
import { addMonths, today } from './date'

describe('today', () => {
  it('日本時間の午前1時は、その日の日付になる（UTCの前日にならない）', () => {
    expect(today(new Date('2026-12-21T16:30:00Z'))).toBe('2026-12-22')
  })
  it('1桁の月日は0で埋める', () => {
    expect(today(new Date('2026-03-04T03:00:00Z'))).toBe('2026-03-04')
  })
})

describe('addMonths', () => {
  it('3か月前', () => expect(addMonths('2026-12-22', -3)).toBe('2026-09-22'))
  it('年をまたぐ', () => expect(addMonths('2026-01-15', -3)).toBe('2025-10-15'))
  it('月末は短い月に丸める', () => expect(addMonths('2026-05-31', -3)).toBe('2026-02-28'))
})

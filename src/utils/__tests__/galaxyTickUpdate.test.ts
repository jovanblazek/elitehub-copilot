import dayjs from 'dayjs'
import { describe, expect, it } from 'vitest'
import { getGalaxyTickUpdate, isTickOverdue } from '../galaxyTickUpdate'

const cachedTickTime = dayjs('2026-12-29T17:23:21Z')
const after = (hours: number) => cachedTickTime.add(hours, 'hour')

describe('isTickOverdue', () => {
  it('allows the next tick to be late', () => {
    expect(isTickOverdue({ tickTime: cachedTickTime, now: after(29) })).toBe(false)
    expect(isTickOverdue({ tickTime: cachedTickTime, now: after(31) })).toBe(true)
  })
})

describe('getGalaxyTickUpdate', () => {
  it('does not report the first known tick', () => {
    expect(getGalaxyTickUpdate({ cachedTickTime: null, tickTime: after(0), now: after(1) })).toBe(
      'save'
    )
  })

  it.each([
    ['a new tick', 24, 24.5, 'saveAndReport'],
    ['a new tick found long after it happened', 24, 40, 'save'],
    ['the same tick again', 0, 1, 'ignore'],
    ['an earlier time for the same tick', -0.4, 1, 'save'],
    ['a later time for the same tick', 0.4, 1, 'save'],
    ['an older tick', -24, 1, 'ignore'],
  ])('%s', (_name, tickTime, now, update) => {
    expect(
      getGalaxyTickUpdate({ cachedTickTime, tickTime: after(tickTime), now: after(now) })
    ).toBe(update)
  })
})

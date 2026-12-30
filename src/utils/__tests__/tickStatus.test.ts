import dayjs from 'dayjs'
import { describe, expect, it } from 'vitest'
import { getSystemTickStatus, getTickPhase, isTickOverdue } from '../tickStatus'

const tickTime = dayjs('2026-12-29T17:00:00Z')
const after = (hours: number) => tickTime.add(hours, 'hour')

describe('getTickPhase', () => {
  it.each([
    [0, 'wave'],
    [11.9, 'wave'],
    [12, 'settled'],
    [23.9, 'settled'],
    [24, 'nextDue'],
  ])('%s hours after the tick is %s', (hours, phase) => {
    expect(getTickPhase({ tickTime, now: after(hours) })).toBe(phase)
  })
})

describe('isTickOverdue', () => {
  it('allows the next tick to be late', () => {
    expect(isTickOverdue({ tickTime, now: after(29) })).toBe(false)
    expect(isTickOverdue({ tickTime, now: after(31) })).toBe(true)
  })
})

describe('getSystemTickStatus', () => {
  it.each([
    ['data older than the tick', -1, [], 'outdated'],
    ['data seen after the wave', 12, [], 'ticked'],
    ['no changes since the tick', 1, [-20, -20, -5], 'pending'],
    ['several factions changed at once', 2, [1, 1, -20], 'ticked'],
    ['a single faction changed', 2, [1, -20, -20], 'pending'],
    ['factions changed one by one', 3, [1, 2, -20], 'pending'],
    ['a state change after the system ticked', 3, [2, 1, 1], 'ticked'],
    ['data seen before the system ticked', 1, [2, 2], 'pending'],
    ['data stored a moment before the change', 1 - 1 / 3_600_000, [1, 1], 'ticked'],
    ['old data although the system has ticked since', -1, [1, 1], 'outdated'],
  ])('%s', (_name, lastUpdate, factionUpdates, status) => {
    expect(
      getSystemTickStatus({
        tickTime,
        lastUpdate: after(lastUpdate),
        factionUpdates: factionUpdates.map((hours) => after(hours).toISOString()),
      })
    ).toBe(status)
  })
})

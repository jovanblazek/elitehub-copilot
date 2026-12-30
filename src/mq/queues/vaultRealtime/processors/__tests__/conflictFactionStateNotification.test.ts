import { GraphQLClient } from 'graphql-request'
import { describe, expect, it } from 'vitest'
import { buildConflictFactionStateNotification } from '../conflictFactionStateNotification'

const storedConflict = {
  factionId: 'us',
  factionStake: 'Our Port',
  factionStakeStation: { stationType: 'Coriolis' },
  factionWonDays: 3,
  opponentStake: 'Their Port',
  opponentStakeStation: { stationType: 'Outpost' },
  opponentWonDays: 1,
  status: 'Active',
  type: 'War',
}

const swappedConflict = {
  ...storedConflict,
  factionId: 'them',
  factionStake: storedConflict.opponentStake,
  factionStakeStation: storedConflict.opponentStakeStation,
  factionWonDays: storedConflict.opponentWonDays,
  opponentStake: storedConflict.factionStake,
  opponentStakeStation: storedConflict.factionStakeStation,
  opponentWonDays: storedConflict.factionWonDays,
}

const createClient = (conflicts: object[]) =>
  new GraphQLClient('https://vault.test/graphql', {
    fetch: () =>
      Promise.resolve(
        Response.json({
          data: {
            system: { name: 'Sol' },
            faction: { name: 'Us' },
            opponentFaction: { name: 'Them' },
            factionConflicts: { nodes: conflicts },
          },
        })
      ),
  })

const build = async (lifecycle: 'pending' | 'active' | 'ended', conflicts: object[] = []) =>
  buildConflictFactionStateNotification({
    client: createClient(conflicts),
    payload: {
      event: 'factionStateChanged',
      stateKind: 'conflict',
      factionId: 'us',
      opponentFactionId: 'them',
      systemId: 'sol',
      state: 'War',
      lifecycle,
      timestamp: '2026-12-28T17:57:46.518Z',
    },
  })

const endedWithoutDetails = {
  faction1: { name: 'Us', stake: '', wonDays: null, stationType: null },
  faction2: { name: 'Them', stake: '', wonDays: null, stationType: null },
  status: 'Concluded',
  conflictType: 'War',
}

describe('buildConflictFactionStateNotification', () => {
  it('gives the same notification whichever way round the conflict is stored', async () => {
    const stored = await build('active', [storedConflict])
    const swapped = await build('active', [swappedConflict])

    expect(swapped).toEqual(stored)
    expect(stored).toMatchObject({
      systemName: 'Sol',
      factionName: 'Us',
      event: {
        type: 'conflictStarted',
        data: {
          conflict: {
            faction1: { name: 'Us', stake: 'Our Port', wonDays: 3 },
            faction2: { name: 'Them', stake: 'Their Port', wonDays: 1 },
          },
        },
      },
    })
  })

  it('describes the event when the conflict has moved on since', async () => {
    const { event } = await build('active', [{ ...storedConflict, status: 'Concluded' }])

    expect(event.data.conflict.status).toBe('Active')
  })

  it('keeps the final score of a concluded conflict', async () => {
    const { event } = await build('ended', [{ ...swappedConflict, status: 'Concluded' }])

    expect(event.data.conflict).toMatchObject({
      faction1: { wonDays: 3 },
      faction2: { wonDays: 1 },
      status: 'Concluded',
    })
  })

  it('announces the end of a conflict that is no longer stored', async () => {
    const { event } = await build('ended')

    expect(event).toEqual({ type: 'conflictEnded', data: { conflict: endedWithoutDetails } })
  })

  it('does not describe an ended conflict with the one that followed it', async () => {
    const active = await build('ended', [storedConflict])
    const otherType = await build('ended', [
      { ...storedConflict, status: 'Concluded', type: 'Election' },
    ])

    expect(active.event.data.conflict).toEqual(endedWithoutDetails)
    expect(otherType.event.data.conflict).toEqual(endedWithoutDetails)
  })
})

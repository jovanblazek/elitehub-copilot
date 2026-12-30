import dayjs from 'dayjs'
import { describe, expect, it } from 'vitest'
import { createConflictPage } from '../conflicts'

const us = { id: 'us', name: 'Us', station: 'Our Port', wonDays: 3 }
const them = { id: 'them', name: 'Them', station: 'Their Port', wonDays: 1 }

const createFields = (first: typeof us, second: typeof us) =>
  createConflictPage({
    factionConflictsConnection: {
      edges: [
        {
          cursor: 'cursor',
          node: {
            factionId: first.id,
            system: {
              name: 'Sol',
              updatedAt: '2026-12-30T08:00:00.000Z',
              factionStates: { nodes: [] },
            },
            faction: { name: first.name },
            factionStake: first.station,
            factionStakeStation: null,
            factionWonDays: first.wonDays,
            opponentFaction: { name: second.name },
            opponentStake: second.station,
            opponentStakeStation: null,
            opponentWonDays: second.wonDays,
            status: 'Active',
            type: 'War',
          },
        },
      ],
      pageInfo: { hasNextPage: false, endCursor: null },
    },
    tickTime: dayjs('2026-12-30T07:00:00.000Z'),
    context: {
      locale: 'en',
      faction: {
        id: 1,
        name: us.name,
        elitehubVaultId: us.id,
        createdAt: new Date(0),
        updatedAt: null,
      },
      guildFaction: {
        id: 1,
        guildId: 'guild',
        factionId: 1,
        shortName: 'US',
        notificationChannelId: null,
        createdAt: new Date(0),
        updatedAt: null,
      },
    },
  }).embed.toJSON().fields

describe('faction conflicts page', () => {
  it('shows our side as ours whichever way round the conflict is stored', () => {
    const fields = createFields(us, them)

    expect(fields?.[1]).toMatchObject({ name: '`3` - US', value: '`1` - Them' })
    expect(fields?.[2]?.name).toContain('Their Port')
    expect(fields?.[2]?.value).toContain('Our Port')
    expect(createFields(them, us)).toEqual(fields)
  })
})

import { describe, expect, it, vi } from 'vitest'
import { StationType } from '../../../constants'
import type { EconomyEnum } from '../../../graphql/generated/graphql'
import { mapNearestStations } from '../nearestStations'
import { getMaterialTraderType, getTechBrokerType } from '../stationServiceTypes'

vi.mock('../../../embeds', () => ({ createEmbed: vi.fn(), usePagination: vi.fn() }))

describe('getMaterialTraderType', () => {
  it.each([
    ['Extraction', 'Raw'],
    ['Refinery', 'Raw'],
    ['Industrial', 'Manufactured'],
    ['HighTech', 'Encoded'],
    ['Agriculture', null],
    [null, null],
  ] as const)('maps %s economy to %s', (economy, expected) => {
    expect(getMaterialTraderType({ economy })).toBe(expected)
  })
})

describe('getTechBrokerType', () => {
  it.each(['Dodec', 'PlanetaryOutpost'] as const)('is always human on %s', (stationType) => {
    const economies = [{ name: 'HighTech', proportion: 1 } as const]
    expect(getTechBrokerType({ economies, stationType })).toBe('Human')
  })

  it.each([
    [{ Industrial: 1 }, 'Human'],
    [{ HighTech: 0.8, Refinery: 0.2 }, 'Guardian'],
    [{ HighTech: 0.67, Industrial: 0.33 }, 'Guardian'],
    [{ Refinery: 0.88, Industrial: 0.12 }, 'Human'],
    [{ Service: 9.9, HighTech: 1 }, 'Guardian'],
    [{ HighTech: 0.5, Industrial: 0.5 }, null],
    [{ Rescue: 1 }, null],
    [{}, null],
  ] as const)('maps economies %o to %s', (shares, expected) => {
    const economies = Object.entries(shares).map(([name, proportion]) => ({
      name: name as EconomyEnum,
      proportion,
    }))
    expect(getTechBrokerType({ economies, stationType: 'Coriolis' })).toBe(expected)
  })
})

describe('mapNearestStations', () => {
  const node = {
    name: 'Patterson Enterprise',
    stationType: 'Coriolis',
    economy: 'Industrial',
    economies: [{ name: 'Industrial', proportion: 1 }],
    distanceFromStar: 961.4,
    system: { name: 'Sirius', distance: 8.59 },
  } as const

  it('maps Vault stations and skips those without a system or distance', () => {
    const nodes = [
      node,
      null,
      { ...node, system: null },
      { ...node, system: { name: 'Sirius', distance: null } },
    ]

    expect(mapNearestStations(nodes, getMaterialTraderType)).toEqual([
      {
        type: 'Manufactured',
        station: 'Patterson Enterprise',
        stationType: StationType.Coriolis,
        system: 'Sirius',
        distanceLs: 961.4,
        distanceLy: 8.59,
      },
    ])
  })
})

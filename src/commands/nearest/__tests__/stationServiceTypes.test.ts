import { describe, expect, it } from 'vitest'
import { getTechBrokerType } from '../stationServiceTypes'

describe('getTechBrokerType', () => {
  it.each(['Dodec', 'PlanetaryOutpost'] as const)(
    'is human on %s despite High Tech',
    (stationType) => {
      const economies = [{ name: 'HighTech', proportion: 1 } as const]
      expect(getTechBrokerType({ economies, stationType })).toBe('Human')
    }
  )

  it.each([
    { highTech: 0.67, industrial: 0.33, expected: 'Guardian' },
    { highTech: 0, industrial: 0.12, expected: 'Human' },
    { highTech: 0.5, industrial: 0.5, expected: null },
  ])(
    'is $expected for $highTech High Tech and $industrial Industrial',
    ({ highTech, industrial, expected }) => {
      const economies = [
        { name: 'Refinery', proportion: 0.88 } as const,
        { name: 'HighTech', proportion: highTech } as const,
        { name: 'Industrial', proportion: industrial } as const,
      ]
      expect(getTechBrokerType({ economies, stationType: 'Coriolis' })).toBe(expected)
    }
  )

  it('is unknown without High Tech and Industrial', () => {
    const economies = [{ name: 'Rescue', proportion: 1 } as const]
    expect(getTechBrokerType({ economies, stationType: 'MegaShip' })).toBeNull()
  })
})

import type { EconomyEnum, StationTypeEnum } from '../../graphql/generated/graphql'

type StationEconomy = {
  name: EconomyEnum
  proportion: number
}

// The game reveals trader and broker types only to the player using them, so no API provides them.

type MaterialTraderType = 'Raw' | 'Manufactured' | 'Encoded'
type TechBrokerType = 'Human' | 'Guardian'

const MaterialTraderTypeByEconomy: Partial<Record<EconomyEnum, MaterialTraderType>> = {
  Extraction: 'Raw',
  Refinery: 'Raw',
  Industrial: 'Manufactured',
  HighTech: 'Encoded',
}

export const getMaterialTraderType = ({
  economy,
}: {
  economy: EconomyEnum | null
}): MaterialTraderType | null => (economy ? (MaterialTraderTypeByEconomy[economy] ?? null) : null)

const getEconomyShare = (economies: StationEconomy[], economyName: EconomyEnum) =>
  economies.find(({ name }) => name === economyName)?.proportion ?? 0

export const getTechBrokerType = ({
  economies,
  stationType,
}: {
  economies: StationEconomy[]
  stationType: StationTypeEnum | null
}): TechBrokerType | null => {
  // Dodecs are the only player-built stations with a broker, and it is always a human one.
  // Vault stores some of them as PlanetaryOutpost, a type that otherwise never has a broker.
  if (stationType === 'Dodec' || stationType === 'PlanetaryOutpost') {
    return 'Human'
  }

  // Some brokers follow a minor economy, so the primary one is not enough.
  const highTechShare = getEconomyShare(economies, 'HighTech')
  const industrialShare = getEconomyShare(economies, 'Industrial')
  if (highTechShare === industrialShare) {
    return null
  }
  return highTechShare > industrialShare ? 'Guardian' : 'Human'
}

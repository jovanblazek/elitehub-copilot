import type { EconomyEnum, StationTypeEnum } from '../../graphql/generated/graphql'

type StationEconomy = {
  name: EconomyEnum
  proportion: number
}

// The game exposes trader and broker types only to the player using them, so they are not in EDDN
// or Vault. These rules derive them, and return null for stations the rules do not cover.

const MaterialTraderTypeByEconomy: Partial<Record<EconomyEnum, string>> = {
  Extraction: 'Raw',
  Refinery: 'Raw',
  Industrial: 'Manufactured',
  HighTech: 'Encoded',
}

export const getMaterialTraderType = ({
  economy,
}: {
  economy: EconomyEnum | null
}): string | null => (economy ? (MaterialTraderTypeByEconomy[economy] ?? null) : null)

const getEconomyShare = (economies: StationEconomy[], economyName: EconomyEnum) =>
  economies.find(({ name }) => name === economyName)?.proportion ?? 0

export const getTechBrokerType = ({
  economies,
  stationType,
}: {
  economies: StationEconomy[]
  stationType: StationTypeEnum | null
}): string | null => {
  // Dodecs are the only player-built stations with a broker, and it is always a human one.
  // Vault stores some of them as PlanetaryOutpost, a type that otherwise never has a broker.
  if (stationType === 'Dodec' || stationType === 'PlanetaryOutpost') {
    return 'Human'
  }

  // The larger share decides even when neither is the primary economy, e.g. 88% Refinery and
  // 12% Industrial is a human broker.
  const highTechShare = getEconomyShare(economies, 'HighTech')
  const industrialShare = getEconomyShare(economies, 'Industrial')
  if (highTechShare === industrialShare) {
    return null
  }
  return highTechShare > industrialShare ? 'Guardian' : 'Human'
}

import { StationType } from '../constants'

const VaultToInternalStationType: Partial<Record<string, StationType>> = {
  AsteroidBase: StationType.AsteroidStation,
  Coriolis: StationType.Coriolis,
  Dodec: StationType.Dodec,
  MegaShip: StationType.Megaship,
  Ocellus: StationType.Ocellus,
  OnFootSettlement: StationType.PlanetarySettlement,
  Orbis: StationType.Orbis,
  Outpost: StationType.Outpost,
  PlanetaryOutpost: StationType.PlanetarySettlement,
  PlanetaryPort: StationType.SurfacePort,
}

/** Input for the tick status of a system. */
export const getFactionUpdates = (factionStates: {
  nodes: Array<{ updatedAt: unknown } | null>
}): string[] => factionStates.nodes.flatMap((node) => (node ? [String(node.updatedAt)] : []))

export const mapVaultStationType = (stationType: string | null): StationType | null =>
  stationType ? (VaultToInternalStationType[stationType] ?? null) : null

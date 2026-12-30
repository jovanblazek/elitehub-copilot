import type { EliteHubVaultClient } from '../../../../graphql/client'
import type {
  ConflictDetailsByOpponentQuery,
  FactionConflictTypeEnum,
} from '../../../../graphql/generated/graphql'
import { ConflictDetailsByOpponentDocument } from '../../../../graphql/generated/graphql'
import { mapVaultStationType } from '../../../../graphql/utils'
import type { FactionStateChangedEvent, FactionStateLifecycle } from '../../../../realtime/types'
import type { Conflict, DiscordNotificationJobData } from '../../discordNotification/types'

type StoredConflict = NonNullable<
  NonNullable<ConflictDetailsByOpponentQuery['factionConflicts']>['nodes'][number]
>

type ConflictFactionStateChangedEvent = Extract<FactionStateChangedEvent, { stateKind: 'conflict' }>

export type ConflictStateNotification = DiscordNotificationJobData<
  'conflictPending' | 'conflictStarted' | 'conflictEnded'
>

const getConflictNotificationType = (lifecycle: FactionStateLifecycle) => {
  if (lifecycle === 'pending') {
    return 'conflictPending' as const
  }
  if (lifecycle === 'active') {
    return 'conflictStarted' as const
  }
  return 'conflictEnded' as const
}

const isConflictType = (state: string): state is FactionConflictTypeEnum =>
  state === 'War' || state === 'CivilWar' || state === 'Election'

const swapSides = (conflict: StoredConflict): StoredConflict => ({
  ...conflict,
  factionWonDays: conflict.opponentWonDays,
  opponentWonDays: conflict.factionWonDays,
  factionStakeStation: conflict.opponentStakeStation,
  opponentStakeStation: conflict.factionStakeStation,
})

const buildConflict = ({
  conflict,
  payload,
  factionName,
  opponentName,
}: {
  conflict: StoredConflict | null
  payload: ConflictFactionStateChangedEvent
  factionName: string
  opponentName: string
}): Conflict => {
  // Vault may delete a conflict when it ends, or already hold the next one between the same factions.
  if (payload.lifecycle === 'ended' && conflict?.status !== 'Concluded') {
    if (!isConflictType(payload.state)) {
      throw new Error(`Unknown conflict type in SSE notification: ${payload.state}`)
    }
    return {
      faction1: { name: factionName, stake: null, wonDays: null, stationType: null },
      faction2: { name: opponentName, stake: null, wonDays: null, stationType: null },
      status: 'Concluded',
      conflictType: payload.state,
    }
  }

  if (!conflict) {
    throw new Error('Missing conflict details for SSE notification')
  }

  return {
    faction1: {
      name: factionName,
      stake: conflict.factionStakeStation?.name ?? '',
      wonDays: conflict.factionWonDays,
      stationType: mapVaultStationType(conflict.factionStakeStation?.stationType ?? null),
    },
    faction2: {
      name: opponentName,
      stake: conflict.opponentStakeStation?.name ?? '',
      wonDays: conflict.opponentWonDays,
      stationType: mapVaultStationType(conflict.opponentStakeStation?.stationType ?? null),
    },
    status: conflict.status,
    conflictType: conflict.type,
  }
}

export const buildConflictFactionStateNotification = async ({
  client,
  payload,
}: {
  client: EliteHubVaultClient
  payload: ConflictFactionStateChangedEvent
}): Promise<ConflictStateNotification> => {
  const response = await client.request(ConflictDetailsByOpponentDocument, {
    factionId: payload.factionId,
    systemId: payload.systemId,
    opponentFactionId: payload.opponentFactionId,
  })
  const systemName = response.system?.name
  const factionName = response.faction?.name
  const opponentName = response.opponentFaction?.name

  if (!systemName || !factionName || !opponentName) {
    throw new Error('Missing faction or system names for conflict SSE notification')
  }

  // Vault stores the two factions of a conflict in either order.
  const storedConflict = response.factionConflicts?.nodes[0] ?? null
  const conflict =
    storedConflict && storedConflict.factionId !== payload.factionId
      ? swapSides(storedConflict)
      : storedConflict

  return {
    source: 'sse',
    systemName,
    factionName,
    factionInfluence: 0,
    timestamp: payload.timestamp,
    event: {
      type: getConflictNotificationType(payload.lifecycle),
      data: {
        conflict: buildConflict({ conflict, payload, factionName, opponentName }),
      },
    },
  }
}

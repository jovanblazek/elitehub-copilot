import type { EliteHubVaultClient } from '../../../../graphql/client'
import type {
  ConflictDetailsByOpponentQuery,
  FactionConflictStatusEnum,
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

const StatusByLifecycle: Record<FactionStateLifecycle, FactionConflictStatusEnum> = {
  pending: 'Pending',
  active: 'Active',
  ended: 'Concluded',
}

const buildConflict = ({
  storedConflict,
  payload,
  factionName,
  opponentName,
}: {
  storedConflict: StoredConflict | null
  payload: ConflictFactionStateChangedEvent
  factionName: string
  opponentName: string
}): Conflict => {
  const { lifecycle, state } = payload
  if (!isConflictType(state)) {
    throw new Error(`Unknown conflict type in SSE notification: ${state}`)
  }
  if (!storedConflict && lifecycle !== 'ended') {
    throw new Error('Missing conflict details for SSE notification')
  }

  // Vault may delete a conflict when it ends, or already hold the next one between the same factions.
  const isEndedConflictGone =
    lifecycle === 'ended' &&
    (storedConflict?.status !== 'Concluded' || storedConflict.type !== state)
  const details = isEndedConflictGone ? null : storedConflict

  const factionSide = {
    stake: details?.factionStake ?? '',
    wonDays: details?.factionWonDays ?? null,
    stationType: mapVaultStationType(details?.factionStakeStation?.stationType ?? null),
  }
  const opponentSide = {
    stake: details?.opponentStake ?? '',
    wonDays: details?.opponentWonDays ?? null,
    stationType: mapVaultStationType(details?.opponentStakeStation?.stationType ?? null),
  }
  // Vault stores the two factions of a conflict in either order.
  const isStoredFirst = details?.factionId === payload.factionId

  return {
    faction1: { name: factionName, ...(isStoredFirst ? factionSide : opponentSide) },
    faction2: { name: opponentName, ...(isStoredFirst ? opponentSide : factionSide) },
    status: StatusByLifecycle[lifecycle],
    conflictType: state,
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

  const storedConflict = response.factionConflicts?.nodes[0] ?? null

  return {
    source: 'sse',
    systemName,
    factionName,
    factionInfluence: 0,
    timestamp: payload.timestamp,
    event: {
      type: getConflictNotificationType(payload.lifecycle),
      data: {
        conflict: buildConflict({ storedConflict, payload, factionName, opponentName }),
      },
    },
  }
}

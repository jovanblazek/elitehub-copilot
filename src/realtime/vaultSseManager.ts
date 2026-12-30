import * as Sentry from '@sentry/node'
import type { EventSource } from 'eventsource'
import { getEliteHubVaultRealtimeSseUrl } from '../graphql/client'
import { VaultRealtimeQueue } from '../mq/queues/vaultRealtime'
import logger from '../utils/logger'
import { Prisma } from '../utils/prismaClient'
import { SseEventSchemaMap, type SseEventType, type SseSubscription } from './types'
import { buildSseSubscriptions, getSseSubscriptionKey } from './utils'
import { openVaultEventSource } from './vaultEventSource'

type ActiveConnection = {
  eventSource: EventSource
}

async function handleVaultSseMessage({
  eventType,
  connectionKey,
  factionIds,
  data,
}: {
  eventType: SseEventType
  connectionKey: string
  factionIds: string[]
  data: string
}) {
  try {
    const parsedJson = JSON.parse(data)
    const payload = SseEventSchemaMap[eventType].parse(parsedJson)

    if (payload.event !== eventType) {
      logger.warn(
        `[Vault SSE] Ignoring mismatched event ${payload.event} on connection ${connectionKey}`
      )
      return
    }

    await VaultRealtimeQueue.add(
      `vault-realtime:${eventType}:${payload.factionId}:${payload.systemId}:${payload.timestamp}`,
      {
        eventType,
        payload,
        receivedAt: new Date().toISOString(),
        subscription: {
          key: connectionKey,
          factionIds,
        },
      },
      {
        jobId:
          'status' in payload
            ? `${eventType}:${payload.factionId}:${payload.systemId}:${payload.status}:${payload.timestamp}`
            : `${eventType}:${payload.factionId}:${payload.systemId}:${payload.lifecycle}:${payload.stateKind}:${payload.state}:${payload.timestamp}`,
      }
    )
  } catch (error) {
    logger.error(error, `[Vault SSE] Failed to process message for ${connectionKey}`)
    Sentry.withScope((scope) => {
      scope.setTag('eventType', eventType)
      scope.setTag('connectionKey', connectionKey)
      scope.setContext('VaultSSEMessage', {
        data,
        factionIds,
      })
      Sentry.captureException(error)
    })
  }
}

function createFactionEventSource(subscription: SseSubscription) {
  const { eventType, factionIds } = subscription
  const connectionKey = getSseSubscriptionKey(subscription)
  const eventSource = openVaultEventSource({
    url: getEliteHubVaultRealtimeSseUrl({ eventType, factionIds }),
    connectionKey,
  })

  eventSource?.addEventListener('open', () => {
    logger.info(
      `[Vault SSE] Opened ${eventType} connection for ${factionIds.length} faction(s): ${connectionKey}`
    )
  })

  eventSource?.addEventListener(eventType, (event) => {
    void handleVaultSseMessage({
      eventType,
      connectionKey,
      factionIds,
      data: event.data as string,
    })
  })

  return eventSource
}

class VaultSseManager {
  private connections = new Map<string, ActiveConnection>()

  async refresh() {
    try {
      const trackedGuildFactions = await Prisma.guildFaction.findMany({
        where: {
          notificationChannelId: {
            not: null,
          },
        },
        include: {
          faction: true,
        },
      })

      const subscriptions = buildSseSubscriptions({
        factionIds: trackedGuildFactions.map(({ faction }) => faction.elitehubVaultId),
      })

      this.reconcileConnections(subscriptions)
    } catch (error) {
      logger.error(error, '[Vault SSE] Failed to refresh subscriptions')
      Sentry.captureException(error)
    }
  }

  shutdown() {
    this.connections.forEach(({ eventSource }, key) => {
      logger.info(`[Vault SSE] Closing connection ${key}`)
      eventSource.close()
    })
    this.connections.clear()
  }

  private reconcileConnections(desiredSubscriptions: SseSubscription[]) {
    const desiredKeys = new Set(desiredSubscriptions.map(getSseSubscriptionKey))

    this.connections.forEach(({ eventSource }, key) => {
      if (desiredKeys.has(key)) {
        return
      }

      logger.info(`[Vault SSE] Closing obsolete connection ${key}`)
      eventSource.close()
      this.connections.delete(key)
    })

    desiredSubscriptions.forEach((subscription) => {
      const key = getSseSubscriptionKey(subscription)
      if (this.connections.has(key)) {
        return
      }

      const eventSource = createFactionEventSource(subscription)
      if (!eventSource) {
        return
      }
      this.connections.set(key, {
        eventSource,
      })
    })
  }
}

const VaultSseManagerInstance = new VaultSseManager()

export const initVaultSseManager = async () => {
  await VaultSseManagerInstance.refresh()
  return VaultSseManagerInstance
}

export const refreshVaultSseSubscriptions = () => VaultSseManagerInstance.refresh()

export const shutdownVaultSseManager = () => VaultSseManagerInstance.shutdown()

import { type ErrorEvent, EventSource } from 'eventsource'
import { setTimeout } from 'node:timers/promises'
import { ELITEHUB_VAULT_API_KEY_HEADER } from '../graphql/client'
import logger from '../utils/logger'

const REJECTED_RETRY_DELAY_MS = 1000 * 60

export function openVaultEventSource({
  url,
  connectionKey,
}: {
  url: string
  connectionKey: string
}) {
  if (process.env.NODE_ENV === 'production' && !process.env.ELITEHUB_VAULT_API_KEY) {
    throw new Error('Missing ELITEHUB_VAULT_API_KEY in production')
  }

  if (!process.env.ELITEHUB_VAULT_API_KEY) {
    logger.warn('[Vault SSE] Missing ELITEHUB_VAULT_API_KEY. SSE connections will be disabled.')
    logger.debug('[Vault SSE] URL: %s', url)
    return null
  }

  const eventSource = new EventSource(url, {
    fetch: async (input, init) => {
      const response = await fetch(input, {
        ...init,
        headers: {
          ...init.headers,
          [ELITEHUB_VAULT_API_KEY_HEADER]: process.env.ELITEHUB_VAULT_API_KEY,
        },
      })
      // EventSource gives up for good on an error status, but reconnects when the request throws.
      if (!response.ok) {
        await response.body?.cancel()
        await setTimeout(REJECTED_RETRY_DELAY_MS, undefined, { signal: init.signal })
        throw new Error(`Rejected with status ${response.status}`)
      }
      return response
    },
  })

  eventSource.addEventListener('error', (error: ErrorEvent) => {
    logger.warn(
      `[Vault SSE] ${connectionKey} error${error.code ? ` (${error.code})` : ''}: ${
        error.message || 'unknown'
      }`
    )
  })

  return eventSource
}

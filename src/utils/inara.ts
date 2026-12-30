import got from 'got'
import { get } from 'lodash'
import { RankNames, Ranks } from '../constants'
import type { InaraEvent, InaraProfile, InaraResponse } from '../types/inara'

const INARA_API_URL = 'https://inara.cz/inapi/v1/'

const APP_NAME = 'elitehub-copilot'
const APP_VERSION = '4' // should match major version of the app

export const inaraRequest = async <T>(events: InaraEvent[]) => {
  const response = await got
    .post(INARA_API_URL, {
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        header: {
          appName: APP_NAME,
          appVersion: APP_VERSION,
          isBeingDeveloped: process.env.NODE_ENV === 'development',
          APIkey: process.env.INARA_API_KEY,
        },
        events: events.map((event) => ({
          eventTimestamp: new Date().toISOString(),
          ...event,
        })),
      }),
    })
    .json<InaraResponse<T>>()
  return response
}

export const parseInaraRanks = (ranks: InaraProfile['commanderRanksPilot']) =>
  ranks.map(({ rankName, rankValue, rankProgress }) => {
    const rank: unknown = get(Ranks, rankName)
    return {
      name: get(RankNames, rankName, rankName),
      value: `${get(rank, rankValue, '---')} (${Math.floor(rankProgress * 100)}%)`,
    }
  })

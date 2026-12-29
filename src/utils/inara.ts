import got from 'got'
import { JSDOM } from 'jsdom'
import { chunk, get } from 'lodash'
import { RankNames, Ranks, StationType } from '../constants'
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

const getInaraStationType = (node: ChildNode | null): StationType | null => {
  if (!node) {
    return null
  }
  const iconBgPosition = get(node, ['style', 'background-position'], '') as string
  const iconBgPositionX = parseInt(iconBgPosition, 10)

  const iconsMap = new Map<number, StationType>([
    [0, StationType.PlanetarySettlement],
    [-13, StationType.Coriolis],
    [-26, StationType.Outpost],
    [-39, StationType.Outpost],
    [-52, StationType.Outpost],
    [-65, StationType.Outpost],
    [-78, StationType.Outpost],
    [-91, StationType.Outpost],
    [-104, StationType.Outpost],
    [-117, StationType.Outpost],
    [-130, StationType.Outpost],
    [-143, StationType.Outpost],
    [-156, StationType.Orbis],
    [-169, StationType.Ocellus],
    [-182, StationType.SurfacePort],
    [-195, StationType.SurfacePort],
    [-247, StationType.AsteroidStation],
    [-442, StationType.Megaship],
    [-780, StationType.PlanetarySettlement],
  ])

  return iconsMap.get(iconBgPositionX) ?? null
}

/**
 * Contains data scraped from Inara.cz. Used for commands broker, trader, factors.
 */
export type ScrapedInaraData = {
  type: string | null
  station: string
  stationType: StationType | null
  system: string
  distanceLs: string
  distanceLy: string
}

export const scrapeInara = async (url: string, cellsPerRow: number) => {
  const website = await got(url)
  const dom = new JSDOM(website.body)

  const tableCells = dom.window.document.querySelectorAll('td')
  if (tableCells.length === 0) {
    return []
  }

  const rows = chunk(tableCells, cellsPerRow)

  return rows.map((row): ScrapedInaraData => {
    const hasTypeColumn = cellsPerRow === 8
    const [stationCell, systemCell] = hasTypeColumn ? row.slice(1) : row

    return {
      type: hasTypeColumn ? (row[0]?.textContent ?? null) : null,
      stationType: getInaraStationType(stationCell?.firstElementChild?.firstElementChild ?? null),
      station: stationCell?.textContent ?? '',
      system: (systemCell?.textContent ?? '').slice(0, -2), // remove copy icon
      distanceLs: row[cellsPerRow - 2]?.textContent ?? '',
      distanceLy: row[cellsPerRow - 1]?.firstChild?.nodeValue ?? '',
    }
  })
}

export const parseInaraRanks = (ranks: InaraProfile['commanderRanksPilot']) =>
  ranks.map(({ rankName, rankValue, rankProgress }) => {
    const rank: unknown = get(Ranks, rankName)
    return {
      name: get(RankNames, rankName, rankName),
      value: `${get(rank, rankValue, '---')} (${Math.floor(rankProgress * 100)}%)`,
    }
  })

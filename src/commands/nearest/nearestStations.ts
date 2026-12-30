import type { ChatInputCommandInteraction } from 'discord.js'
import { chunk } from 'lodash'
import { DataParseError, SystemNotFoundError } from '../../classes'
import { usePagination } from '../../embeds'
import { createEliteHubVaultClient } from '../../graphql/client'
import {
  NearestStationsDocument,
  type NearestStationsQuery,
  type StationServiceEnum,
  SystemByNameDocument,
} from '../../graphql/generated/graphql'
import { mapVaultStationType } from '../../graphql/utils'
import type { Locales } from '../../i18n/i18n-types'
import { fetchSystemCoords } from '../../utils'
import { PARAMS } from './constants'
import { generateNearestStationsEmbed, type NearestStation } from './embed'

const PAGE_COUNT = 3
const ROWS_PER_PAGE = 5
const MAX_DISTANCE_FROM_STAR_LS = 5000

const getInaraUrl = (systemName: string, inaraServiceId: number) =>
  `https://inara.cz/elite/nearest-stations/?formbrief=1&ps1=${encodeURIComponent(systemName)}&pi13=&pi14=0&pi15=0&pi16=&pi1=0&pi18=0&pi19=${MAX_DISTANCE_FROM_STAR_LS}&pi17=2&pi2=1&pa1%5B%5D=${inaraServiceId}&ps2=&pi25=0&pi8=&pi9=0&pi26=0&pi3=&pi4=0&pi5=0&pi7=0&pi23=0&pi6=0&ps3=&pi24=0`

type StationNode = NonNullable<
  NonNullable<NearestStationsQuery['stationsByDistance']>['nodes'][number]
>

type GetServiceType = (station: StationNode) => string | null

const mapNearestStations = (
  nodes: (StationNode | null)[],
  getServiceType: GetServiceType
): NearestStation[] =>
  nodes.flatMap((node) => {
    if (!node?.system) {
      return []
    }

    return [
      {
        type: getServiceType(node),
        station: node.name,
        stationType: mapVaultStationType(node.stationType),
        system: node.system.name,
        distanceLs: node.distanceFromStar,
        distanceLy: node.system.distanceFromPosition,
      },
    ]
  })

export const replyWithNearestStations = async ({
  interaction,
  locale,
  service,
  title,
  inaraServiceId,
  getServiceType,
}: {
  interaction: ChatInputCommandInteraction
  locale: Locales
  service: StationServiceEnum
  title: string
  inaraServiceId: number
  getServiceType: GetServiceType
}) => {
  await interaction.deferReply()
  const systemName = interaction.options.getString(PARAMS.system, true).trim()
  const client = createEliteHubVaultClient()

  const { systems } = await client.request(SystemByNameDocument, { name: systemName })
  // Vault is missing many uninhabited systems
  const referencePosition = systems?.nodes[0] ?? (await fetchSystemCoords(systemName))
  if (!referencePosition) {
    throw new SystemNotFoundError({ locale, systemName })
  }

  const { stationsByDistance } = await client.request(NearestStationsDocument, {
    referencePosition,
    service,
    maxDistanceFromStar: MAX_DISTANCE_FROM_STAR_LS,
    first: PAGE_COUNT * ROWS_PER_PAGE,
  })
  const stations = mapNearestStations(stationsByDistance?.nodes ?? [], getServiceType)
  if (stations.length === 0) {
    throw new DataParseError({ locale })
  }

  const url = getInaraUrl(systemName, inaraServiceId)
  await usePagination({
    interaction,
    locale,
    embeds: chunk(stations, ROWS_PER_PAGE).map((page) =>
      generateNearestStationsEmbed(url, page, title)
    ),
  })
}

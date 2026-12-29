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
import { PARAMS } from './constants'
import { generateNearestStationsEmbed, type NearestStation } from './embed'

const PAGE_COUNT = 3
const ROWS_PER_PAGE = 5
const MAX_DISTANCE_FROM_STAR_LS = 5000

type StationNode = NonNullable<
  NonNullable<NearestStationsQuery['stationsByDistance']>['nodes'][number]
>

type GetServiceType = (station: StationNode) => string | null

export const mapNearestStations = (
  nodes: (StationNode | null)[],
  getServiceType: GetServiceType
): NearestStation[] =>
  nodes.flatMap((node) => {
    if (!node?.system || node.system.distance === null) {
      return []
    }

    return [
      {
        type: getServiceType(node),
        station: node.name,
        stationType: mapVaultStationType(node.stationType),
        system: node.system.name,
        distanceLs: node.distanceFromStar,
        distanceLy: node.system.distance,
      },
    ]
  })

export const replyWithNearestStations = async ({
  interaction,
  locale,
  service,
  title,
  getInaraUrl,
  getServiceType,
}: {
  interaction: ChatInputCommandInteraction
  locale: Locales
  service: StationServiceEnum
  title: string
  getInaraUrl: (encodedSystemName: string) => string
  getServiceType: GetServiceType
}) => {
  await interaction.deferReply()
  const systemName = interaction.options.getString(PARAMS.system, true).trim()
  const client = createEliteHubVaultClient()

  const { systems } = await client.request(SystemByNameDocument, { name: systemName })
  const referenceSystemId = systems?.nodes[0]?.id
  if (!referenceSystemId) {
    throw new SystemNotFoundError({ locale, systemName })
  }

  const { stationsByDistance } = await client.request(NearestStationsDocument, {
    referenceSystemId,
    service,
    maxDistanceFromStar: MAX_DISTANCE_FROM_STAR_LS,
    first: PAGE_COUNT * ROWS_PER_PAGE,
  })
  const stations = mapNearestStations(stationsByDistance?.nodes ?? [], getServiceType)
  if (stations.length === 0) {
    throw new DataParseError({ locale })
  }

  const url = getInaraUrl(encodeURIComponent(systemName))
  await usePagination({
    interaction,
    locale,
    embeds: chunk(stations, ROWS_PER_PAGE).map((page) =>
      generateNearestStationsEmbed(url, page, title)
    ),
  })
}

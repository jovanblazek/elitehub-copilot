import { hyperlink } from 'discord.js'
import type { StationType } from '../../constants'
import { DIVIDER, StationTypeEmojis } from '../../constants'
import { createEmbed } from '../../embeds'

export type NearestStation = {
  type: string | null
  station: string
  stationType: StationType | null
  system: string
  distanceLs: number
  distanceLy: number
}

export const generateNearestStationsEmbed = (
  url: string,
  stations: NearestStation[],
  title: string
) =>
  createEmbed({
    title,
    description: `${hyperlink('INARA', url)}\n${DIVIDER}`,
  }).addFields(
    stations.map(({ type, station, system, stationType, distanceLs, distanceLy }) => ({
      name: `${type ? `${type} - ` : ''}${system}`,
      value: `${stationType ? `${StationTypeEmojis[stationType]} ` : ''}${station} - ${Math.round(distanceLs).toLocaleString('en-US')} Ls\n\`${distanceLy.toFixed(2)} Ly\`\n`,
    }))
  )

import { hyperlink } from 'discord.js'
import { DIVIDER, StationTypeEmojis } from '../../constants'
import { createEmbed } from '../../embeds'
import type { ScrapedInaraData } from '../../utils'

export const generateInaraEmbed = (url: string, data: ScrapedInaraData[], title: string) => {
  const embed = createEmbed({
    title,
    description: `${hyperlink('INARA', url)}\n${DIVIDER}`,
  })

  data.forEach(({ type, station, system, stationType, distanceLs, distanceLy }) => {
    embed.addFields([
      {
        name: `${type ? `${type} - ` : ''}${system}`,
        value: `${stationType ? `${StationTypeEmojis[stationType]} ` : ''}${station} - ${distanceLs}\n\`${distanceLy}\`\n`,
      },
    ])
  })
  return embed
}

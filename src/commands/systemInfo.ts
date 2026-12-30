import dayjs from 'dayjs'
import { hyperlink, SlashCommandBuilder } from 'discord.js'
import got from 'got'
import { isEmpty } from 'lodash'
import { DataParseError, SystemNotFoundError } from '../classes'
import { CommandNames, DIVIDER } from '../constants'
import { createEmbed } from '../embeds'
import { createEliteHubVaultClient } from '../graphql/client'
import { SystemFactionUpdatesDocument } from '../graphql/generated/graphql'
import { getFactionUpdates } from '../graphql/utils'
import L from '../i18n/i18n-node'
import { getTickTime } from '../utils'
import logger from '../utils/logger'
import { getSystemTickStatusEmoji } from '../utils/tickStatus'
import { formatDateTime, formatRelativeTime } from '../utils/time'
import type { Command } from './types'

type Faction = {
  name: string
  influence: number
  activeStates: {
    state: string
  }[]
  pendingStates: {
    state: string
  }[]
  lastUpdate: number
}

type EdsmResponse = {
  name: string
  /** Not present in every response. */
  factions?: Faction[]
}

const parseSystemData = (response: EdsmResponse) => {
  const { name: systemName, factions = [] } = response
  const [firstFaction] = factions
  if (!firstFaction) {
    return null
  }

  const lastUpdate = dayjs.unix(firstFaction.lastUpdate).utc()

  const realFactions = factions.filter(({ influence }) => influence > 0)
  const systemData = realFactions.map(({ name, influence, activeStates, pendingStates }) => ({
    name,
    influence: Math.round(influence * 1000) / 10,
    activeStates,
    pendingStates,
  }))

  return { systemName, systemData, lastUpdate }
}

/** The rest of the command works without Vault, so its errors only make the tick status less exact. */
const fetchFactionUpdates = async (systemName: string) => {
  try {
    const { systems } = await createEliteHubVaultClient().request(SystemFactionUpdatesDocument, {
      name: systemName,
    })
    const system = systems?.nodes[0]
    return system ? getFactionUpdates(system.factionStates) : []
  } catch (error) {
    logger.warn(error, `[System Info] Failed to fetch faction updates of ${systemName}`)
    return []
  }
}

const getStates = (faction: Omit<Faction, 'lastUpdate'>) => {
  const pendingStates = faction.pendingStates.map(({ state }) => state).join(', ')
  const activeStates = faction.activeStates.map(({ state }) => state).join(', ')

  if (pendingStates === '' && activeStates === '') {
    return '\u200b'
  }

  let output = ''
  if (pendingStates !== '') {
    output += `🟠 ${pendingStates}`
  }
  if (activeStates !== '') {
    output += `\n🟢 ${activeStates}`
  }

  output += `\n\u200b`

  return output
}

const SystemInfo: Command = {
  builder: new SlashCommandBuilder()
    .setName(CommandNames.systemInfo)
    .setDescription('Get system BGS info')
    .addStringOption((option) =>
      option.setName('system').setDescription('System to lookup').setRequired(true)
    ),
  handler: async ({ interaction, context: { locale } }) => {
    await interaction.deferReply()

    const systemNameInput = interaction.options.getString('system') || 'Sol'
    const systemNameWeb = encodeURIComponent(systemNameInput)

    const url = `https://www.edsm.net/api-system-v1/factions?systemName=${systemNameWeb}`

    const fetchedData: EdsmResponse = await got(url).json()
    if (isEmpty(fetchedData)) {
      throw new SystemNotFoundError({ locale, systemName: systemNameInput })
    }

    const parsedData = parseSystemData(fetchedData)
    if (!parsedData) {
      throw new DataParseError({ locale })
    }
    const { systemName, systemData, lastUpdate } = parsedData
    const [tickTime, factionUpdates] = await Promise.all([
      getTickTime({ locale }),
      fetchFactionUpdates(systemName),
    ])
    const tickStatus = getSystemTickStatusEmoji({ lastUpdate, tickTime, factionUpdates })

    const embed = createEmbed({
      title: L[locale].systemInfo.title({ systemName }),
      description: [
        hyperlink('INARA', `https://inara.cz/starsystem/?search=${systemNameWeb}`),
        `${tickStatus} ${L[locale].systemInfo.lastUpdate({
          time: formatDateTime(lastUpdate),
          relativeTime: formatRelativeTime(lastUpdate),
        })}`,
        DIVIDER,
      ].join('\n'),
    }).setFooter({ text: L[locale].tick.statusLegend() })

    embed.addFields(
      systemData.map((faction) => ({
        name: `${faction.influence}% - ${faction.name}`,
        value: getStates(faction),
        inline: false,
      }))
    )

    await interaction.editReply({
      embeds: [embed],
    })
  },
}

export default SystemInfo

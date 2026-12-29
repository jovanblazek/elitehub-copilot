import type { Client } from 'discord.js'
import { onGuildJoin, onGuildLeave } from './guild'
import { onInteractionCreate } from './interaction'

export const initEventHandlers = (client: Client) => {
  client.on('interactionCreate', (interaction) => {
    void onInteractionCreate(interaction)
  })
  client.on('guildCreate', (guild) => {
    void onGuildJoin(guild)
  })
  client.on('guildDelete', (guild) => {
    void onGuildLeave(guild)
  })
}

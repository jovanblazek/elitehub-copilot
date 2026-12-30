import L from '../../i18n/i18n-node'
import type { CommandHandler } from '../types'
import { replyWithNearestStations } from './nearestStations'
import { getTechBrokerType } from './stationServiceTypes'

export const nearestTechBrokerHandler: CommandHandler = ({ interaction, context: { locale } }) =>
  replyWithNearestStations({
    interaction,
    locale,
    service: 'techbroker',
    title: L[locale].techBroker.title(),
    inaraServiceId: 26,
    getServiceType: getTechBrokerType,
  })

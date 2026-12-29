import L from '../../i18n/i18n-node'
import type { CommandHandler } from '../types'
import { replyWithNearestStations } from './nearestStations'
import { getMaterialTraderType } from './stationServiceTypes'

export const nearestMaterialTraderHandler: CommandHandler = ({
  interaction,
  context: { locale },
}) =>
  replyWithNearestStations({
    interaction,
    locale,
    service: 'materialtrader',
    title: L[locale].materialTrader.title(),
    inaraServiceId: 25,
    getServiceType: getMaterialTraderType,
  })

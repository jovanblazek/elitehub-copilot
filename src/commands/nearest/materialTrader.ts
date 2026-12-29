import L from '../../i18n/i18n-node'
import type { CommandHandler } from '../types'
import { replyWithNearestStations } from './nearestStations'
import { getMaterialTraderType } from './stationServiceTypes'

const getInaraUrl = (systemNameWeb: string) =>
  `https://inara.cz/elite/nearest-stations/?formbrief=1&ps1=${systemNameWeb}&pi13=&pi14=0&pi15=0&pi16=&pi1=0&pi18=0&pi19=5000&pi17=2&pi2=1&pa1%5B%5D=25&ps2=&pi25=0&pi8=&pi9=0&pi26=0&pi3=&pi4=0&pi5=0&pi7=0&pi23=0&pi6=0&ps3=&pi24=0`

export const nearestMaterialTraderHandler: CommandHandler = ({
  interaction,
  context: { locale },
}) =>
  replyWithNearestStations({
    interaction,
    locale,
    service: 'materialtrader',
    title: L[locale].materialTrader.title(),
    getInaraUrl,
    getServiceType: getMaterialTraderType,
  })

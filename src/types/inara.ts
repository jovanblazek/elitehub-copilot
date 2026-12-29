export type InaraEvent = {
  eventCustomID?: number
  eventName: string
  eventTimestamp?: string
  eventData: unknown
}

export type InaraResponse<T> = {
  header: {
    eventStatus: number
  }
  /** Not present when Inara rejects the whole request. */
  events?: {
    eventCustomID?: number
    eventStatus: number
    eventStatusText?: string
    eventData: T
  }[]
}

export type InaraProfile = {
  userID: number
  userName: string
  commanderName: string
  commanderRanksPilot: {
    rankName: string
    rankValue: number
    rankProgress: number
  }[]
  avatarImageURL?: string
  inaraURL: string
  otherNamesFound: string[]
}

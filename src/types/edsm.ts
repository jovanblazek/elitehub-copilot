type SystemCoords = {
  x: number
  y: number
  z: number
}

/** EDSM returns an empty array when the system does not exist. */
export type GetSystemResponse =
  | {
      name: string
      /** Missing when nobody has submitted the coordinates yet. */
      coords?: SystemCoords
    }
  | []

export type GetCreditsResponse = {
  /** Not present in every response. */
  credits?: {
    balance: number
  }[]
}

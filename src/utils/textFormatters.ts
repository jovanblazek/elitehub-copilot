export const toUpperCaseFirstLetter = (str: string) => str.charAt(0).toUpperCase() + str.slice(1)

export const addCommasToNumber = (x: number): string =>
  x.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')

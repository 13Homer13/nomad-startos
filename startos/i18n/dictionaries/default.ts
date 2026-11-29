export const DEFAULT_LANG = 'en_US'

const dict = {
  // main.ts
  'Starting Project NOMAD!': 0,
  'Web Interface': 1,
  'The web interface is ready': 2,
  'The web interface is not ready': 3,
  'MySQL is ready': 4,
  'MySQL is not ready': 5,
  'Redis is ready': 6,
  'Redis is not ready': 7,
  'Qdrant is ready': 8,
  'Qdrant is not ready': 9,
  'Missing generated secrets; reinstall the service.': 10,

  // interfaces.ts
  'Web UI': 11,
  'The web interface of Project NOMAD': 12,
} as const

/**
 * Plumbing. DO NOT EDIT.
 */
export type I18nKey = keyof typeof dict
export type LangDict = Record<(typeof dict)[I18nKey], string>
export default dict

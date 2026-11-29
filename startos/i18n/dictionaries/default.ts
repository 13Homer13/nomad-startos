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

  'Information Library': 11,
  'The information library is ready': 12,
  'The information library is not ready': 13,
  'Education Platform': 14,
  'The education platform is ready': 15,
  'The education platform is not ready': 16,
  'Notes': 17,
  'Notes is ready': 18,
  'Notes is not ready': 19,
  'Data Tools': 20,
  'Data tools are ready': 21,
  'Data tools are not ready': 22,

  // interfaces.ts
  'Web UI': 23,
  'The web interface of Project NOMAD': 24,
} as const

/**
 * Plumbing. DO NOT EDIT.
 */
export type I18nKey = keyof typeof dict
export type LangDict = Record<(typeof dict)[I18nKey], string>
export default dict

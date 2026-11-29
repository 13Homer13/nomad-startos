import { storeJson } from './fileModels/store.json'
import { i18n } from './i18n'
import { sdk } from './sdk'
import {
  cyberchefPort,
  flatnotesPort,
  kiwixPort,
  kolibriPort,
  kolibriZipPort,
  uiPort,
  uiUsername,
} from './utils'

export const setInterfaces = sdk.setupInterfaces(async ({ effects }) => {
  const password = await storeJson.read((s) => s.uiPassword).const(effects)
  const auth = password
    ? {
        type: 'basic' as const,
        credentials: [{ username: uiUsername, password }],
        realm: null,
      }
    : null

  type Origin = Awaited<
    ReturnType<ReturnType<typeof sdk.MultiHost.of>['bindPort']>
  >
  const receipts: Awaited<ReturnType<Origin['export']>>[] = []
  const bind = async (
    hostId: string,
    internalPort: number,
    iface: ReturnType<typeof sdk.createInterface>,
  ) => {
    const origin = await sdk.MultiHost.of(effects, hostId).bindPort(
      internalPort,
      {
        protocol: 'http',
        preferredExternalPort: internalPort,
        addSsl: { preferredExternalPort: internalPort },
        proxy: auth ? { auth } : null,
      },
    )
    receipts.push(await origin.export([iface]))
  }

  await bind(
    'ui-multi',
    uiPort,
    sdk.createInterface(effects, {
      name: i18n('Web UI'),
      id: 'ui',
      description: i18n('The web interface of Project NOMAD'),
      type: 'ui',
      masked: false,
      schemeOverride: null,
      username: null,
      path: '',
      query: {},
    }),
  )

  await bind(
    'kiwix-multi',
    kiwixPort,
    sdk.createInterface(effects, {
      name: i18n('Information Library'),
      id: 'kiwix',
      description: i18n(
        'Offline Wikipedia, medical references, how-to guides and ebooks.',
      ),
      type: 'ui',
      masked: false,
      schemeOverride: null,
      username: null,
      path: '',
      query: {},
    }),
  )

  await bind(
    'kolibri-multi',
    kolibriPort,
    sdk.createInterface(effects, {
      name: i18n('Education Platform'),
      id: 'kolibri',
      description: i18n('Khan Academy courses with progress tracking.'),
      type: 'ui',
      masked: false,
      schemeOverride: null,
      username: null,
      path: '',
      query: {},
    }),
  )

  // Kolibri derives this origin from window.location at the same hostname and
  // the ZIP_CONTENT_PORT it listens on, so it has to hold the external port too.
  await bind(
    'kolibri-zip-multi',
    kolibriZipPort,
    sdk.createInterface(effects, {
      name: i18n('Kolibri Content'),
      id: 'kolibri-zip',
      description: i18n(
        'Interactive course content served by Kolibri. Opened inside the Education Platform.',
      ),
      type: 'api',
      masked: false,
      schemeOverride: null,
      username: null,
      path: '',
      query: {},
    }),
  )

  await bind(
    'notes-multi',
    flatnotesPort,
    sdk.createInterface(effects, {
      name: i18n('Notes'),
      id: 'notes',
      description: i18n('Local note-taking with Markdown.'),
      type: 'ui',
      masked: false,
      schemeOverride: null,
      username: null,
      path: '',
      query: {},
    }),
  )

  await bind(
    'cyberchef-multi',
    cyberchefPort,
    sdk.createInterface(effects, {
      name: i18n('Data Tools'),
      id: 'cyberchef',
      description: i18n('Data encoding, encryption and analysis tools.'),
      type: 'ui',
      masked: false,
      schemeOverride: null,
      username: null,
      path: '',
      query: {},
    }),
  )

  return receipts
})

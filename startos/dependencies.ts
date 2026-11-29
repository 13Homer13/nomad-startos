import { i18n } from './i18n'
import { sdk } from './sdk'

const ollama = sdk.Dependency.optional('ollama', {
  description: i18n(
    'Optional: local AI chat and embeddings. Install the Ollama package and Project NOMAD uses it automatically.',
  ),
  metadata: {
    title: 'Ollama',
    icon: 'https://raw.githubusercontent.com/Start9Labs/ollama-startos/master/icon.svg',
  },
  versionRange: '>=0.31.2:2',
  kind: 'running',
  healthChecks: ['primary'],
  // Active while the Ollama package is installed. Ids come from
  // ollama-startos/startos/utils.ts; keep them equal to main.ts.
  enabled: async ({ effects }) =>
    !!(await sdk.host
      .getBridgeAddress(effects, {
        packageId: 'ollama',
        hostId: 'api-multi',
        internalPort: 11434,
        ssl: false,
      })
      .const()),
})

export const dependencies = sdk.Dependencies.of().addDependency(ollama)

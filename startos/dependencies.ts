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
  enabled: async () => !!process.env.NOMAD_OLLAMA_URL,
})

export const dependencies = sdk.Dependencies.of().addDependency(ollama)

import { IMPOSSIBLE, VersionInfo } from '@start9labs/start-sdk'

export const current = VersionInfo.of({
  version: '1.35.2:0',
  releaseNotes: {
    en_US:
      'Initial StartOS package of Project NOMAD. StartOS runs every component itself, so there is no Docker socket: the Command Center, Kiwix, Kolibri, FlatNotes, CyberChef, Qdrant, MySQL and Redis are daemons of this one package. The Supply Depot is removed, Ollama is an optional dependency, and every interface is behind a basic-auth gate. Downloaded content is not backed up.',
    es_ES:
      'Paquete inicial de Project NOMAD para StartOS. StartOS ejecuta cada componente por sí mismo, sin socket de Docker: el Centro de Comando, Kiwix, Kolibri, FlatNotes, CyberChef, Qdrant, MySQL y Redis son daemons de este único paquete. Se elimina el Supply Depot, Ollama es una dependencia opcional y cada interfaz está detrás de una autenticación básica. El contenido descargado no se respalda.',
    de_DE:
      'Erstes StartOS-Paket von Project NOMAD. StartOS betreibt jede Komponente selbst, ohne Docker-Socket: Command Center, Kiwix, Kolibri, FlatNotes, CyberChef, Qdrant, MySQL und Redis sind Daemons dieses einen Pakets. Der Supply Depot entfällt, Ollama ist eine optionale Abhängigkeit, und jede Oberfläche liegt hinter einer Basic-Auth-Sperre. Heruntergeladene Inhalte werden nicht gesichert.',
    pl_PL:
      'Pierwszy pakiet Project NOMAD dla StartOS. StartOS sam uruchamia każdy komponent, bez gniazda Dockera: Centrum Dowodzenia, Kiwix, Kolibri, FlatNotes, CyberChef, Qdrant, MySQL i Redis są demonami tego jednego pakietu. Supply Depot zostaje usunięty, Ollama jest opcjonalną zależnością, a każdy interfejs jest za bramką basic auth. Pobrane treści nie są objęte kopią zapasową.',
    fr_FR:
      "Premier paquet StartOS de Project NOMAD. StartOS exécute chaque composant lui-même, sans socket Docker : le centre de commande, Kiwix, Kolibri, FlatNotes, CyberChef, Qdrant, MySQL et Redis sont des démons de ce paquet unique. Le Supply Depot est retiré, Ollama est une dépendance optionnelle et chaque interface est derrière une authentification basique. Les contenus téléchargés ne sont pas sauvegardés.",
  },
  migrations: {
    up: async ({ effects }) => {},
    down: IMPOSSIBLE,
  },
})

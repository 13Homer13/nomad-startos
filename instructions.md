# Project NOMAD

## Documentation

- [Project NOMAD README](https://github.com/Crosstalk-Solutions/project-nomad/blob/main/README.md) — what the project is and every capability it bundles.
- [Project NOMAD FAQ](https://github.com/Crosstalk-Solutions/project-nomad/blob/main/FAQ.md) — common questions, including content sizes.

## What you get on StartOS

Five addresses: the **Command Center** (the dashboard that ties everything together), the **Information Library**, the **Education Platform** with its interactive exercises, **Notes**, and **Data Tools**. Settings, notes, course progress and the AI knowledge base survive a backup.

## Getting set up

1. On the service page, run **Set Web UI Password** from the critical task. Pick a place to save it — the username is `nomad` and the password is shown only once.
2. Open the **Web UI** address and enter those credentials. The browser asks once per address, so expect the prompt again on each app you open.
3. In the Command Center, run **Easy Setup** to pick the first content collections, then let them download.
4. For the AI assistant, install the **Ollama** package from the marketplace. NOMAD finds it automatically, adds an **AI Assistant** tile, and lets you pull models from its settings. Nothing to configure by hand.
5. Download more library and map content from the Command Center whenever you want it.

## Using Project NOMAD

The Command Center dashboard is the hub: each tile opens its app, and the Settings pages manage models, content updates and the systems pages.

### Information Library

Offline Wikipedia, medical references, how-to guides and ebooks, downloaded from the Command Center and read here.

### Education Platform

Khan Academy courses with progress tracking. Interactive exercises load inside this app from its own content address.

### Notes and Data Tools

Notes is a local Markdown notebook; Data Tools is CyberChef for encoding, encrypting and analysing data. Both sit behind the same web password as every other address.

### AI Assistant

Available once the Ollama package is installed. Pull a model in its settings, then chat; documents you upload to the knowledge base are embedded so answers can cite them.

## Limitations

- Downloaded content is large and is **not** included in backups. Settings, notes, progress and the knowledge base are — re-download the library after a restore.
- The Supply Depot is gone: the bundled apps are fixed, with no custom containers.
- Updates, start/stop and resource graphs are handled from StartOS rather than in the app.

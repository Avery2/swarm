# Swarm

A fully client-side, offline-capable agentic web app powered by browser-based LLMs.

> **Note**: The project folder is currently `test-ai-chat-web-llm` — may be renamed to `swarm` later.

## What is this?

Swarm is a browser-based AI agent team platform. Multiple specialized AI agents collaborate on tasks — all running entirely in your browser with no server, no API keys, and no costs.

### Agent Types

- **Coder** — Generates and executes JavaScript in a sandboxed environment
- **PM** — Manages tasks, breaks down work, writes specs and plans
- **Designer** — Creates Mermaid diagrams (Excalidraw planned for v2)
- **General** — Open-ended chat with toggleable tools

### Key Features

- Runs entirely offline after initial model download
- Browser-based LLM inference via [web-llm](https://github.com/mlc-ai/web-llm) (Apache 2.0)
- Agent handoffs — agents can delegate tasks to each other
- Sandboxed code execution (iframe sandbox + postMessage)
- Mermaid diagram rendering from natural language
- Tool system with per-agent toggles
- Persistent state via IndexedDB (Dexie.js) — survives browser restarts
- No databases, no servers, no API keys

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 18 + TypeScript |
| Build | Vite |
| Styling | Tailwind CSS + shadcn/ui |
| LLM | @mlc-ai/web-llm (WebGPU) |
| State | Zustand (memory) + Dexie.js/IndexedDB (persistence) |
| Code Sandbox | iframe sandbox + postMessage |
| Diagrams | Mermaid.js |
| Offline | Service Worker via Vite PWA plugin |

## Requirements

- Modern browser with **WebGPU** support (Chrome 113+, Edge 113+)
- ~2-4 GB free storage for model weights (cached after first download)

## Documentation

- [Product Requirements (PRD)](docs/PRD.md)
- [System Architecture](docs/ARCHITECTURE.md)

## License

TBD

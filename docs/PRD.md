# Product Requirements Document: Agentic Web App with Browser-Based LLM

**Version**: 1.0
**Date**: 2026-03-21
**Author**: PM Agent

---

## 1. Problem Statement & Product Vision

### Problem
Developers and power users want to experiment with agentic AI workflows -- code generation, task management, diagram creation, and general chat -- without relying on cloud APIs, paid subscriptions, or network connectivity. Existing solutions either require server-side inference, API keys with usage costs, or lack the multi-agent orchestration that makes AI assistants truly useful.

### Vision
Build a **fully client-side, offline-capable web application** that runs a large language model entirely in the browser. The app provides multiple specialized AI agents (Coder, PM, Designer, General) that can hand off tasks to each other, use toggleable tools, and persist all state locally. Despite being a test/prototype, it must function as a real, working product -- not a toy demo.

---

## 2. User Personas & Use Cases

### Persona 1: Solo Developer ("Dev Dana")
- Wants to generate and execute JavaScript code snippets without leaving the browser
- Needs offline capability for working on planes, in cafes with poor wifi, etc.
- Values privacy: no code sent to external servers

### Persona 2: Project Manager ("PM Pat")
- Wants to plan tasks, break down work, and manage lightweight project tracking
- Uses the PM agent for brainstorming, writing specs, and organizing ideas
- Needs persistence across browser sessions

### Persona 3: Technical Designer ("Designer Drew")
- Creates architecture diagrams, flowcharts, and system designs
- Wants Mermaid and Excalidraw diagram generation from natural language
- Shares diagrams by exporting from the browser

### Persona 4: General User ("General Gwen")
- Wants a ChatGPT-like experience that works offline and is free
- Toggles tools on/off to customize the assistant's capabilities
- Explores what agents can do by switching between them

### Key Use Cases
1. Generate, preview, and run JavaScript code in a sandboxed environment
2. Create and manage task lists and project plans via conversation
3. Generate Mermaid diagrams and Excalidraw sketches from descriptions
4. Chat freely with a general-purpose assistant, toggling available tools
5. Hand off tasks between agents (e.g., PM defines requirements, Coder implements)
6. Resume previous conversations and projects after closing the browser

---

## 3. Functional Requirements

### 3.1 LLM Engine
- **FR-LLM-1**: Run an LLM entirely in-browser using **@mlc-ai/web-llm** (Apache 2.0) with WebGPU acceleration
- **FR-LLM-2**: Support model loading with progress indication (download + initialization)
- **FR-LLM-3**: Stream tokens to the UI as they are generated via web-llm's OpenAI-compatible chat completion API
- **FR-LLM-4**: Allow model selection from available 1B-8B parameter models with 4-bit quantization (e.g., Llama 3.2, Phi-3.5 Mini, SmolLM2, Qwen2.5)
- **FR-LLM-5**: Cache model weights in browser storage (Cache API / IndexedDB) to avoid re-downloading
- **FR-LLM-6**: Provide **wllama** as a CPU/WASM fallback for browsers without WebGPU support

### 3.2 Agentic Framework (Custom)
- **FR-AGT-1**: Custom lightweight agent framework with tool-calling loop (no external framework dependency)
- **FR-AGT-2**: Support multiple agent types, each with distinct system prompts and tool sets
- **FR-AGT-3**: Implement agent handoff protocol -- one agent can delegate to another with context
- **FR-AGT-4**: Maintain conversation context per agent and across handoffs
- **FR-AGT-5**: Provide a router/orchestrator that determines which agent should handle a request (or let the user choose manually)
- **FR-AGT-6**: Each agent's tools must be individually toggleable by the user
- **FR-AGT-7**: Agent tool-calling loop: LLM generates structured tool calls, framework executes them, feeds results back to LLM until final response

### 3.3 Coder Agent
- **FR-COD-1**: Generate JavaScript/HTML/CSS code from natural language prompts
- **FR-COD-2**: Execute pure JavaScript in a **QuickJS WASM sandbox** (quickjs-emscripten) for complete isolation
- **FR-COD-3**: Preview HTML/CSS/JS in a **sandboxed iframe** (`sandbox="allow-scripts"`, no `allow-same-origin`) with `postMessage` communication
- **FR-COD-4**: Display code with syntax highlighting
- **FR-COD-5**: Show execution results (console output, rendered HTML preview, errors)
- **FR-COD-6**: Tools: code execution (QuickJS), HTML preview (iframe), code formatting, snippet saving

### 3.4 PM Agent
- **FR-PM-1**: Create, update, and manage task lists
- **FR-PM-2**: Break down high-level goals into subtasks
- **FR-PM-3**: Generate text documents (specs, plans, notes)
- **FR-PM-4**: Tools: task CRUD, document generation, priority sorting

### 3.5 Designer Agent
- **FR-DES-1**: Generate Mermaid diagram syntax from natural language
- **FR-DES-2**: Render Mermaid diagrams inline in the chat using **Mermaid.js** (MIT)
- **FR-DES-3**: Generate Excalidraw-compatible JSON for freeform diagrams using **@excalidraw/excalidraw** React component (MIT)
- **FR-DES-4**: Render Excalidraw diagrams in a contextual right panel for interactive editing
- **FR-DES-5**: Allow export/download of generated diagrams (SVG, PNG)
- **FR-DES-6**: Tools: Mermaid rendering, Excalidraw generation, diagram export

### 3.6 General Agent
- **FR-GEN-1**: Provide open-ended chat without domain-specific constraints
- **FR-GEN-2**: All tools from other agents available but off by default
- **FR-GEN-3**: User can toggle any tool on/off from a tool palette
- **FR-GEN-4**: Tools: web search (mocked), calculator, summarizer, etc.

### 3.7 Tool System
- **FR-TOOL-1**: Tools are defined with a name, description, input schema, and execute function
- **FR-TOOL-2**: Tools are initially mocked with realistic stub responses
- **FR-TOOL-3**: Tool interface is designed so mocks can be swapped for real implementations without changing agent code
- **FR-TOOL-4**: Each agent has a default set of enabled tools
- **FR-TOOL-5**: Users can override tool availability per agent via UI toggles
- **FR-TOOL-6**: Tool calls and results are visible in the chat UI

### 3.8 Persistence & State
- **FR-PER-1**: Conversation history persists across browser sessions using **Dexie.js** over IndexedDB
- **FR-PER-2**: Task lists, documents, and generated artifacts persist in IndexedDB via Dexie.js
- **FR-PER-3**: User preferences (tool toggles, selected agent, theme) persist in localStorage
- **FR-PER-4**: Application state managed with **Zustand** for reactive UI updates
- **FR-PER-5**: Support export/import of all persisted data (JSON format)
- **FR-PER-6**: No server-side storage or databases

### 3.9 Chat UI
- **FR-UI-1**: **Three-column layout**: left sidebar (conversations + agent selector), center (chat), right panel (contextual: code preview, diagrams, task board)
- **FR-UI-2**: Chat interface with message bubbles, agent avatars, and typing indicators
- **FR-UI-3**: Agent selector in left sidebar to switch between agents
- **FR-UI-4**: Tool toggle panel per agent (accessible from chat header or right panel)
- **FR-UI-5**: Conversation history in left sidebar with search
- **FR-UI-6**: Right panel adapts to context: code output for Coder, Excalidraw canvas for Designer, task board for PM
- **FR-UI-7**: Built with **React + Tailwind CSS** for rapid, consistent styling
- **FR-UI-8**: Responsive layout (desktop-first three-column; collapses to single column on mobile)
- **FR-UI-9**: Dark/light theme support

---

## 4. Non-Functional Requirements

### 4.1 Offline & Client-Side
- **NFR-OFF-1**: App must work entirely offline after initial load (service worker for asset caching)
- **NFR-OFF-2**: No external API calls required for core functionality
- **NFR-OFF-3**: First model load requires network; subsequent launches use cached weights

### 4.2 Performance
- **NFR-PERF-1**: UI must remain responsive during model inference (offload to Web Worker)
- **NFR-PERF-2**: Token generation should begin within 5 seconds of prompt submission (hardware-dependent)
- **NFR-PERF-3**: App shell should load in under 2 seconds on modern hardware
- **NFR-PERF-4**: Model loading progress must be communicated to the user

### 4.3 Security
- **NFR-SEC-1**: Code execution must be sandboxed -- no access to main page DOM, localStorage, or IndexedDB
- **NFR-SEC-2**: Generated code cannot make network requests outside the sandbox
- **NFR-SEC-3**: No user data leaves the browser
- **NFR-SEC-4**: Content Security Policy headers should restrict inline scripts outside sandbox

### 4.4 Compatibility
- **NFR-COMP-1**: Primary target: Chrome/Edge (WebGPU support for best performance via web-llm)
- **NFR-COMP-2**: CPU fallback via **wllama** (llama.cpp WASM) for browsers without WebGPU -- slower but functional
- **NFR-COMP-3**: Detect WebGPU support at startup and auto-select appropriate backend with user notification

### 4.5 Licensing
- **NFR-LIC-1**: All dependencies must be free and open-source (MIT, Apache 2.0, or similarly permissive)
- **NFR-LIC-2**: LLM model weights must have permissive licenses allowing free use
- **NFR-LIC-3**: No usage-based costs or API keys required

---

## 5. MVP Scope vs Future Scope

### MVP (v1.0)
- web-llm with 1B-8B 4-bit quantized models (WebGPU) + wllama CPU fallback
- Four agent types with distinct system prompts and custom tool-calling loop
- Basic agentic handoff (user-initiated or simple keyword-based routing)
- Coder agent with QuickJS WASM sandbox + iframe HTML preview
- PM agent with task list management (Dexie.js persistence)
- Designer agent with Mermaid.js diagrams + Excalidraw React component
- General agent with toggleable tools from all agents
- Tool toggle UI per agent
- Dexie.js/IndexedDB persistence for conversations, tasks, and artifacts
- Zustand for reactive state management
- Mocked tools with realistic stubs (designed for real swap-in)
- Three-column React + Tailwind CSS UI with contextual right panel
- Offline support via service worker (Workbox/Vite PWA)

### Future Scope (v2.0+)
- Smarter agent routing (LLM-based intent classification)
- Multi-turn tool use (agent chains multiple tool calls autonomously)
- Collaborative multi-agent workflows (agents work in parallel)
- Voice input/output
- Plugin system for community-contributed tools
- Model fine-tuning or adapter support in-browser
- PWA with install prompt
- Import/export of entire workspace
- Real implementations replacing mocked tools
- Larger models as WebGPU/hardware improves

---

## 6. Success Criteria

| Criterion | Measurement |
|-----------|-------------|
| Offline functionality | App loads and runs inference with no network after initial setup |
| Code execution works | Coder agent generates JS that runs in sandbox and displays results |
| Agent handoff works | User or system can switch between agents with context preserved |
| Persistence works | Closing and reopening browser retains all conversations and data |
| Tool toggles work | User can enable/disable tools per agent and changes take effect immediately |
| Mermaid diagrams render | Designer agent produces valid Mermaid that renders inline |
| Task management works | PM agent can create, list, update, and complete tasks |
| Performance acceptable | UI stays responsive during inference; tokens stream visibly |
| Truly working product | Not a demo -- all features function end-to-end as described |

---

## 7. Open Questions

1. **Model context window limits**: Smaller browser models (1B-4B params) have limited context (2K-4K tokens). Need conversation summarization or sliding window strategy for multi-turn agent conversations and handoffs.
2. **Model caching storage limits**: Cached 4-bit quantized model weights range from ~500MB (1B) to ~4GB (8B). Browser storage quotas vary by browser; need graceful quota-exceeded handling and user guidance.
3. **Tool call format**: web-llm supports OpenAI-compatible function calling for some models. Need to verify which quantized models reliably produce structured tool calls vs. needing regex-based parsing fallback.
4. **Excalidraw bundle size**: Excalidraw adds significant bundle weight (~2MB+). Consider lazy-loading the Excalidraw component only when Designer agent is active.
5. **wllama model compatibility**: Verify that the same models work across both web-llm (WebGPU) and wllama (WASM) backends, or define separate model lists per backend.

---

## Appendix A: Technology Decisions

| Component | Decision | Rationale |
|-----------|----------|-----------|
| LLM Runtime | **@mlc-ai/web-llm** | Apache 2.0 license, mature WebGPU support, built-in model caching, streaming, and OpenAI-compatible chat API. Best ecosystem for browser LLM inference. |
| Model (Primary) | **Llama 3.2 1B/3B Instruct** or **Phi-3.5 Mini** | Permissive licenses (Llama: Meta Community License; Phi: MIT), good instruction following, small enough for browser. Offer both as options. |
| Model (Alternative) | **SmolLM2 1.7B** or **Qwen2.5 1.5B** | Apache 2.0, smaller footprint, good for lower-end hardware. |
| JS Sandbox | **iframe sandbox** with `sandbox="allow-scripts"` + `postMessage` API | Strongest isolation with minimal complexity. No access to parent DOM, storage, or network (without `allow-same-origin`). Well-understood security model. Web Workers lack DOM access needed for HTML preview. |
| JS Sandbox (Alt) | **QuickJS WASM** (for pure JS execution without DOM) | Complete isolation via WASM boundary. Use for console-only JS execution. iframe for HTML/CSS/JS preview. |
| Agentic Framework | **Custom lightweight framework** | Browser agentic frameworks are immature. A simple custom router + agent registry + tool system is more maintainable than adapting LangChain.js (heavy, server-oriented). ~500 lines of code. |
| Diagram Rendering | **Mermaid.js** (MVP), Excalidraw (future) | Mermaid is lightweight (~300KB), MIT licensed, renders from text syntax that LLMs generate well. Excalidraw deferred due to bundle size and complexity. |
| UI Framework | **React** with Vite | Ecosystem maturity, component libraries, Excalidraw compatibility (future). Vite for fast dev/build. |
| Storage | **Dexie.js** (IndexedDB wrapper) + localStorage | Dexie provides clean async API over IndexedDB for conversations, tasks, artifacts. localStorage for lightweight preferences. |
| Code Highlighting | **Prism.js** or **highlight.js** | Lightweight, no build complexity. |
| Markdown | **react-markdown** or **marked** | For rendering agent text responses with formatting. |
| Service Worker | **Workbox** (via Vite PWA plugin) | Reliable offline caching with minimal config. |

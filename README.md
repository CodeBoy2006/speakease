# VAPI Chat: Pluggable LLM Prompt and Analysis Workbench

A lightweight, browser-based workbench to chat with LLMs and run structured analyses using configurable prompts and strategies. Supports multiple providers via an abstraction layer, persona prompts, session management, and strategy-driven analysis flows. Built with Vite, no backend required.

Status: Early Alpha — APIs and UI may change.

## Features

- Multi-provider LLM support via a provider factory
- Prompt templates and personas from JSON and .txt files
- Pluggable analysis strategies (e.g., IELTS evaluation, jailbreak testing)
- Session management (save/load local sessions)
- Configurable model parameters (model, temperature, etc.)
- API key handling stored locally (never committed)
- Fast development and optimized builds with Vite

## Screenshots

![Chatbot UI](./chatbot.png)

## Getting Started

### Prerequisites

- Node.js (LTS recommended)
- API key(s) for chosen provider(s) (OpenAI-compatible or custom backends)
- A modern web browser

### Install

```bash
npm install
```

### Development

```bash
npm run dev
```

Open the printed local URL in your terminal (e.g., http://localhost:5173).

### Build

```bash
npm run build
```

### Preview

```bash
npm run preview
```

## Configuration

- App config
  - [`config.js`](config.js): Default UI options, model settings, temperatures, analysis toggles, and other runtime defaults.
  - [`config-metadata.js`](config-metadata.js): Schema/metadata describing config fields for validation and UI rendering.
  - [`configManager.js`](configManager.js): Loads/saves config to localStorage with sane fallbacks.
- API keys
  - [`apiKeyManager.js`](apiKeyManager.js): Manages provider API keys in localStorage and exposes helpers for retrieval/injection.
  - Security: Keys are stored only in the browser; never commit keys to source control.
- Providers
  - [`llmProviderFactory.js`](llmProviderFactory.js): Provider registry/factory. Defines supported providers and required request headers/body formats.
- Transport/API
  - [`vapiService.js`](vapiService.js): Thin fetch/transport layer for invoking provider APIs.
  - CORS notes: Calling third-party providers directly from the browser requires those endpoints to allow browser origins. If blocked, use a small proxy with proper CORS headers.
- Prompts
  - [`public/prompts.json`](public/prompts.json): Index of prompt and persona entries with metadata.
  - [`public/*.txt`](public/): Plain-text prompt/persona bodies referenced by prompts.json entries.
  - Add new prompts/personas:
    1. Create a new .txt file in `public/` with your prompt text.
    2. Add a corresponding entry in `public/prompts.json` referencing the .txt path and metadata (name, description, category).

## Usage

- Launch the app and set the provider and API key in settings.
- Choose or edit a prompt/persona with the Prompt Manager.
- Optionally select analysis strategy/strategies if needed (e.g., IELTS, jailbreak testing).
- Start a chat or run an analysis flow.
- Manage sessions:
  - Save: Persist the current conversation locally.
  - Rename: Keep your sessions organized.
  - Delete: Remove unneeded sessions.

## Architecture Overview

High-level flow:

- [`main.js`](main.js): Bootstraps managers and binds UI events.
- UI: [`index.html`](index.html), [`style.css`](style.css), [`uiManager.js`](uiManager.js).
- Domain managers: prompt, session, config, analysis.
- Provider factory and VAPI service encapsulate provider-specific details.

Mermaid diagram:

```mermaid
flowchart LR
  UI[index.html + style.css + uiManager.js] --> M[Managers]
  M --> PM[PromptManager]
  M --> SM[SessionManager]
  M --> CM[ConfigManager]
  M --> ASM[AnalysisStrategyManager]
  ASM --> PF[Provider Factory (llmProviderFactory.js)]
  PF --> VAPI[VAPI Service (vapiService.js)]
  VAPI --> LLM[(LLM Provider)]
```

## File Structure

- Root
  - [`index.html`](index.html): Application shell and UI containers.
  - [`style.css`](style.css): Global styles and layout.
  - [`main.js`](main.js): App bootstrap and wiring.
  - [`uiManager.js`](uiManager.js): DOM interactions, event handling, and UI state.
  - [`config.js`](config.js): Runtime defaults and tweakable options.
  - [`config-metadata.js`](config-metadata.js): Config schema/metadata for validation and UI rendering.
  - [`configManager.js`](configManager.js): Persist and retrieve config in localStorage.
  - [`apiKeyManager.js`](apiKeyManager.js): Store and retrieve provider API keys locally.
  - [`promptManager.js`](promptManager.js): Load/cache prompts and personas from public assets.
  - [`analysisService.js`](analysisService.js): Execute analysis requests and collate results.
  - [`analysisStrategyManager.js`](analysisStrategyManager.js): Register and orchestrate pluggable strategies.
  - [`sessionManager.js`](sessionManager.js): Save, load, rename, delete sessions in localStorage.
  - [`llmProviderFactory.js`](llmProviderFactory.js): Provider registry and adapter creation.
  - [`vapiService.js`](vapiService.js): HTTP transport to provider endpoints (browser fetch).
  - [`vite.config.js`](vite.config.js): Vite development/build setup.
  - [`public/`](public/)
    - [`prompts.json`](public/prompts.json): Prompt/persona index and metadata.
    - [`*.txt`](public/): Persona/prompt text bodies (e.g., `IETLS.txt`, `jailbreak.txt`, etc.).
    - [`vite.svg`](public/vite.svg): Static asset example.

## Extending the App

- Add providers in [`llmProviderFactory.js`](llmProviderFactory.js)
  - Define the provider key, base URL, required headers, and request/response mapping.
- Add strategies via [`analysisStrategyManager.js`](analysisStrategyManager.js)
  - Register a new strategy with an id, label, enablement flag, and execution function.
- Add prompts/personas in `public/` and [`public/prompts.json`](public/prompts.json)
  - Create .txt content and reference it from prompts.json with descriptive metadata.

## Security Notes

- API keys are stored locally in browser localStorage via [`apiKeyManager.js`](apiKeyManager.js). Avoid hardcoding keys in source files.
- When calling third-party provider endpoints directly from the browser, ensure CORS is configured to allow your origin. If not feasible, deploy a minimal proxy that injects credentials server-side and sets Access-Control-Allow-Origin properly.

## License

MIT License. See included source headers or repository metadata for details.
# PKMAi

PKMAi is a dependency-free, responsive starter dashboard for a personal AI assistant. It includes a local chat preview, browser speech-to-text, a creative tools hub, an integrations page, and a security checklist.

## Run locally

Open `index.html` in a browser, or serve this directory with any static HTTP server, for example:

```sh
python3 -m http.server 8000
```

Then visit `http://localhost:8000`. Microphone access is browser- and permission-dependent; use localhost or HTTPS.

## Run Discord + Roblox backend

```sh
npm install
cp .env.example .env
npm start
```

Open `http://127.0.0.1:8787`. The Discord agent is disabled until `DISCORD_BOT_TOKEN` and `DISCORD_APPLICATION_ID` are set in `.env`. For a guild-only bot, also set `DISCORD_GUILD_ID`. The Roblox integration performs official public profile lookups with a numeric user ID. A future Open Cloud integration can use `ROBLOX_API_KEY` and `ROBLOX_UNIVERSE_ID`.

Create Discord credentials in Discord Developer Portal and Roblox credentials in Roblox Creator Dashboard. Add tokens only to `.env` on the server—never in `app.js`, GitHub, screenshots, or public messages.

## What works in this starter

- Responsive assistant dashboard and navigation
- Chat UI that clearly explains it is a local preview; messages are not sent or persisted
- Optional speech-to-text through the browser Web Speech API
- Installable PWA shell with an offline cache
- Saved local conversation, export to Markdown, clear conversation, themes, and Ctrl/Cmd+K commands
- Demonstration refusal for direct account-takeover requests; this frontend rule is not a production safety or authentication system
- Creative-workflow entry points for image, video/movie, website, and game ideas
- Integration and security pages with explicit unconnected/required states

## Not connected yet

This starter does **not** call an AI model, generate images/video/games/sites, publish projects, run a Discord bot, or connect Roblox, WhatsApp, or Instagram accounts. Those require a backend, provider accounts, official APIs, user consent, and appropriate permissions. Integration cards are informational—not active connections.

## Security before production

- Keep all model and platform secrets on a server; never put API keys in frontend code.
- Add authentication, authorization, CSRF protections, validation, rate limits, audit logging, and abuse monitoring.
- Use official OAuth/API flows with least-privilege scopes and revocable tokens.
- Define retention, encryption, consent, and deletion policies before storing prompts or user data.
- Review each platform's terms and publishing requirements before enabling automation.
- Verify the owner with real authentication and enforce authorization on the server; a voice transcript is not identity verification.
- Require explicit review for safe high-impact actions. Never allow confirmation to override safety boundaries against unauthorized access.

## Suggested build phases

1. Add a backend API and connect one model provider using server-side secrets.
2. Add secure accounts, user settings, and explicit consent for storing conversation history.
3. Implement and test one creative workflow at a time (site/game planning before media generation).
4. Add approved platform integrations individually, beginning with OAuth and a least-privilege Discord bot.
5. Add deployment, monitoring, privacy documentation, and security review before public launch.

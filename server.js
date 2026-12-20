require("dotenv").config();

const http = require("http");
const fs = require("fs");
const path = require("path");
const { Client, GatewayIntentBits, REST, Routes, SlashCommandBuilder } = require("discord.js");

const PORT = Number(process.env.PORT || 8787);
const ROOT = __dirname;
const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json",
};

let discordAgent = null;
let discordStatus = "DISABLED";
let robloxUniverseStatus = process.env.ROBLOX_API_KEY && process.env.ROBLOX_UNIVERSE_ID ? "CONFIGURED" : "PUBLIC_ONLY";

function sendJson(response, status, payload) {
  response.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  });
  response.end(JSON.stringify(payload));
}

async function readJson(request) {
  let body = "";
  for await (const chunk of request) {
    body += chunk;
  }
  if (!body) return {};
  try {
    return JSON.parse(body);
  } catch {
    throw new Error("Invalid JSON");
  }
}

function safeFilePath(urlPath) {
  const decoded = decodeURIComponent(urlPath.split("?")[0]);
  const relative = decoded === "/" ? "index.html" : decoded.replace(/^\/+/, "");
  const resolved = path.resolve(ROOT, relative);
  if (resolved !== ROOT && !resolved.startsWith(`${ROOT}${path.sep}`)) return null;
  return resolved;
}

async function fetchRobloxUser(userId) {
  if (!/^\d+$/.test(String(userId))) throw new Error("Roblox user ID must contain digits only.");
  const response = await fetch(`https://users.roblox.com/v1/users/${encodeURIComponent(userId)}`);
  if (!response.ok) throw new Error("Roblox user not found or Roblox API unavailable.");
  return response.json();
}

async function fetchRobloxPresence(userIds) {
  const response = await fetch("https://presence.roblox.com/v1/presence/users", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userIds }),
  });
  if (!response.ok) throw new Error("Roblox presence unavailable.");
  return response.json();
}

async function startDiscordAgent() {
  const token = process.env.DISCORD_BOT_TOKEN;
  const applicationId = process.env.DISCORD_APPLICATION_ID;
  if (!token || !applicationId) {
    discordStatus = "DISABLED";
    return;
  }

  discordAgent = new Client({ intents: [GatewayIntentBits.Guilds] });
  discordAgent.once("clientReady", () => {
    discordStatus = "ONLINE";
    console.log(`Discord agent online as ${discordAgent.user.tag}`);
  });
  discordAgent.on("interactionCreate", async (interaction) => {
    if (!interaction.isChatInputCommand()) return;
    if (interaction.commandName === "pkmai-status") {
      await interaction.reply({
        content: "PKMAi is online. I can help with safe project planning and account-recovery guidance.",
        ephemeral: true,
      });
    }
    if (interaction.commandName === "pkmai-safety") {
      await interaction.reply({
        content: "I cannot help break into accounts, steal credentials, or harm users. I can help protect or recover an account you own.",
        ephemeral: true,
      });
    }
  });

  const commands = [
    new SlashCommandBuilder().setName("pkmai-status").setDescription("Check PKMAi agent status."),
    new SlashCommandBuilder().setName("pkmai-safety").setDescription("Read PKMAi safety policy."),
  ].map((command) => command.toJSON());

  try {
    discordStatus = "CONNECTING";
    const rest = new REST({ version: "10" }).setToken(token);
    if (process.env.DISCORD_GUILD_ID) {
      await rest.put(Routes.applicationGuildCommands(applicationId, process.env.DISCORD_GUILD_ID), { body: commands });
    } else {
      await rest.put(Routes.applicationCommands(applicationId), { body: commands });
    }
    await discordAgent.login(token);
  } catch (error) {
    discordStatus = "ERROR";
    console.error("Discord agent failed:", error.message);
  }
}

const server = http.createServer(async (request, response) => {
  const url = new URL(request.url, `http://${request.headers.host || "localhost"}`);

  if (url.pathname === "/api/status") {
    sendJson(response, 200, {
      discord: discordStatus,
      roblox: robloxUniverseStatus,
      ai: "NOT_CONFIGURED",
      storage: "LOCAL_BROWSER",
    });
    return;
  }

  if (url.pathname === "/api/roblox/connect" && request.method === "POST") {
    try {
      const body = await readJson(request);
      const user = await fetchRobloxUser(body.userId);
      const presence = await fetchRobloxPresence([Number(body.userId)]);
      sendJson(response, 200, { user, presence: presence.userPresences?.[0] || null });
    } catch (error) {
      sendJson(response, 400, { error: error.message });
    }
    return;
  }

  if (url.pathname === "/api/assistant" && request.method === "POST") {
    sendJson(response, 503, {
      error: "AI provider is not configured.",
      message: "Set a model provider in the server environment and add server-side authentication before enabling live replies.",
    });
    return;
  }

  const filePath = safeFilePath(url.pathname);
  if (!filePath) {
    sendJson(response, 403, { error: "Forbidden" });
    return;
  }
  fs.readFile(filePath, (error, content) => {
    if (error) {
      sendJson(response, 404, { error: "Not found" });
      return;
    }
    response.writeHead(200, { "Content-Type": MIME_TYPES[path.extname(filePath)] || "application/octet-stream" });
    response.end(content);
  });
});

startDiscordAgent();
server.listen(PORT, "127.0.0.1", () => {
  console.log(`PKMAi agent server listening at http://127.0.0.1:${PORT}`);
});

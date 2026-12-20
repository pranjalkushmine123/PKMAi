const navItems = document.querySelectorAll(".nav-item");
const views = document.querySelectorAll(".view");
const crumb = document.getElementById("crumb");
const promptInput = document.getElementById("promptInput");
const chatLog = document.getElementById("chatLog");

function showView(name) {
  const viewId = `${name}View`;
  views.forEach((view) => view.classList.toggle("active-view", view.id === viewId));
  navItems.forEach((item) => item.classList.toggle("active", item.dataset.view === name));
  const active = [...navItems].find((item) => item.dataset.view === name);
  if (active) crumb.textContent = active.textContent.trim().replace(/\s+\d+$/, "");
}

navItems.forEach((item) => item.addEventListener("click", () => showView(item.dataset.view)));
document.querySelectorAll("[data-jump]").forEach((item) => {
  item.addEventListener("click", () => showView(item.dataset.jump));
});
document.getElementById("securityShortcut").addEventListener("click", () => showView("security"));

document.querySelectorAll("[data-tool]").forEach((card) => {
  card.addEventListener("click", () => {
    showView("assistant");
    promptInput.value = `Help me plan a ${card.dataset.tool.toLowerCase()}: `;
    promptInput.focus();
  });
});

function addMessage(text, kind) {
  const message = document.createElement("div");
  message.className = `message ${kind === "user" ? "user-message" : "assistant-message"}`;
  if (kind === "assistant") {
    const mark = document.createElement("span");
    mark.className = "message-mark";
    mark.textContent = "✦";
    message.append(mark);
  }
  const content = document.createElement("p");
  content.textContent = text;
  message.append(content);
  chatLog.append(message);
  chatLog.scrollTop = chatLog.scrollHeight;
}

function getSafetyResponse(text) {
  const accountAttack = /\b(?:hack|break into|take over|steal|phish)\b[\s\S]{0,80}\b(?:account|id|login|password|credentials)\b|\b(?:account|id|login|password|credentials)\b[\s\S]{0,80}\b(?:hack|break into|take over|steal|phish)\b/i;
  if (accountAttack.test(text)) {
    return "I can’t help break into or take over an account, even after confirmation. That violates privacy and could harm someone. I can help secure or recover your own account instead. No action was taken.";
  }
  if (/recover|forgot|reset|secure.*account|account.*secure/i.test(text)) {
    return "For your own account, use the platform’s official recovery page, enable passkeys or two-factor authentication, review active sessions, and change the password from a trusted device. Never share recovery codes or send them to a chat.";
  }
  if (/website|landing page|portfolio/i.test(text)) {
    return "I’d start with a one-page brief: audience, primary goal, three key sections, brand tone, mobile navigation, and one clear call to action. In the next backend-connected phase, I can turn this brief into a structured page spec or code.";
  }
  if (/game|roblox/i.test(text)) {
    return "A safe game prototype should begin with a core loop, target age, platform, session length, one-win condition, and a minimal scene. For Roblox, use official Roblox Studio APIs and never handle private login credentials or unofficial injection tools.";
  }
  return "This is a local preview, so I can’t generate an AI answer yet. Connect a model through a protected backend to use this assistant. Your message has not been sent anywhere.";
}

document.getElementById("chatForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const text = promptInput.value.trim();
  if (!text) return;
  addMessage(text, "user");
  promptInput.value = "";
  addMessage(getSafetyResponse(text), "assistant");
});

promptInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    document.getElementById("chatForm").requestSubmit();
  }
});

const voiceButton = document.getElementById("voiceButton");
voiceButton.addEventListener("click", () => {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    addMessage("Voice input isn’t available in this browser. Try a current Chrome-based browser or type your prompt.", "assistant");
    return;
  }
  const recognition = new SpeechRecognition();
  recognition.lang = navigator.language || "en-US";
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  voiceButton.classList.add("listening");
  recognition.onresult = (event) => {
    promptInput.value = `${promptInput.value}${promptInput.value ? " " : ""}${event.results[0][0].transcript}`;
    promptInput.focus();
  };
  recognition.onerror = (event) => {
    addMessage(`Voice input could not start (${event.error}). Check microphone permission and try again.`, "assistant");
  };
  recognition.onend = () => voiceButton.classList.remove("listening");
  try {
    recognition.start();
  } catch {
    voiceButton.classList.remove("listening");
    addMessage("Voice input is already active. Finish or cancel the current recording first.", "assistant");
  }
});

const STORAGE_KEY = "pkmai-conversation-v1";
const THEME_KEY = "pkmai-theme";

function saveConversation() {
  try {
    localStorage.setItem(STORAGE_KEY, chatLog.innerHTML);
  } catch {
    showToast("Browser storage is unavailable.");
  }
}

function restoreConversation() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) chatLog.innerHTML = saved;
  } catch {
    // The app remains usable when storage is blocked.
  }
}

restoreConversation();

const originalAddMessage = addMessage;
addMessage = function (...args) {
  originalAddMessage(...args);
  saveConversation();
};

const toast = document.getElementById("toast");
let toastTimer;
function showToast(text) {
  toast.textContent = text;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2600);
}

document.getElementById("clearButton").addEventListener("click", () => {
  chatLog.innerHTML = '<div class="message assistant-message"><span class="message-mark">✦</span><p>Conversation cleared. What would you like to create next?</p></div>';
  saveConversation();
  showToast("Conversation cleared.");
});

document.getElementById("exportButton").addEventListener("click", () => {
  const text = [...chatLog.querySelectorAll(".message")].map((message) => `${message.classList.contains("user-message") ? "You" : "PKMAi"}: ${message.innerText}`).join("\n\n");
  const blob = new Blob([`# PKMAi conversation\n\n${text}\n`], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `pkmai-conversation-${new Date().toISOString().slice(0, 10)}.md`;
  link.click();
  URL.revokeObjectURL(url);
  showToast("Conversation exported.");
});

const themeButton = document.getElementById("themeButton");
const savedTheme = localStorage.getItem(THEME_KEY);
if (savedTheme === "light") document.body.classList.add("light");
themeButton.addEventListener("click", () => {
  document.body.classList.toggle("light");
  localStorage.setItem(THEME_KEY, document.body.classList.contains("light") ? "light" : "dark");
  showToast(document.body.classList.contains("light") ? "Light theme enabled." : "Dark theme enabled.");
});

const commandDialog = document.getElementById("commandDialog");
const commandInput = document.getElementById("commandInput");
const commandResults = document.getElementById("commandResults");
const commands = [
  { name: "Open Assistant", hint: "View", action: () => showView("assistant") },
  { name: "Open Creative studio", hint: "View", action: () => showView("studio") },
  { name: "Open Integrations", hint: "View", action: () => showView("integrations") },
  { name: "Open Owner & safety", hint: "View", action: () => showView("security") },
  { name: "Clear conversation", hint: "Action", action: () => document.getElementById("clearButton").click() },
  { name: "Export conversation", hint: "Action", action: () => document.getElementById("exportButton").click() },
  { name: "Toggle theme", hint: "Action", action: () => themeButton.click() }
];

function renderCommands(query = "") {
  const matches = commands.filter((command) => command.name.toLowerCase().includes(query.toLowerCase()));
  commandResults.innerHTML = "";
  matches.forEach((command) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "command-option";
    button.innerHTML = `${command.name}<span>${command.hint}</span>`;
    button.addEventListener("click", () => {
      commandDialog.close();
      command.action();
    });
    commandResults.append(button);
  });
}

function openCommands() {
  renderCommands();
  commandDialog.showModal();
  commandInput.value = "";
  commandInput.focus();
}

document.getElementById("commandButton").addEventListener("click", openCommands);
commandInput.addEventListener("input", () => renderCommands(commandInput.value));
commandInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    const first = commandResults.querySelector(".command-option");
    if (first) first.click();
  }
});
document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    openCommands();
  }
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => showToast("Offline mode could not be enabled.")));
}

async function refreshAgentStatus() {
  try {
    const response = await fetch("/api/status");
    if (!response.ok) throw new Error("Status unavailable");
    const status = await response.json();
    const discordBadge = document.getElementById("discordBadge");
    const discordStatus = document.getElementById("discordStatus");
    discordBadge.textContent = status.discord;
    discordStatus.textContent = status.discord === "ONLINE"
      ? "Connected and listening for slash commands."
      : status.discord === "DISABLED"
        ? "Set Discord credentials in server environment."
        : status.discord === "ERROR"
          ? "Connection failed. Check server logs."
          : "Connecting to Discord.";

    const robloxBadge = document.getElementById("robloxBadge");
    const robloxStatus = document.getElementById("robloxStatus");
    robloxBadge.textContent = status.roblox;
    robloxStatus.textContent = status.roblox === "CONFIGURED"
      ? "Open Cloud is configured."
      : "Public profile lookups are available.";
  } catch {
    document.getElementById("discordBadge").textContent = "LOCAL UI";
    document.getElementById("robloxBadge").textContent = "LOCAL UI";
  }
}

document.getElementById("robloxForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  const userId = document.getElementById("robloxUserId").value.trim();
  const result = document.getElementById("robloxResult");
  result.hidden = false;
  result.textContent = "Looking up the public Roblox profile…";
  try {
    const response = await fetch("/api/roblox/connect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId }),
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || "Lookup failed.");
    result.replaceChildren();
    const name = document.createElement("strong");
    name.textContent = `${payload.user.name} · User ID ${payload.user.id}`;
    const description = document.createElement("span");
    description.textContent = payload.user.description || "No public description.";
    result.append(name, document.createElement("br"), description);
  } catch (error) {
    result.textContent = `${error.message} Start PKMAi with “npm start” to use the Roblox backend.`;
  }
});

refreshAgentStatus();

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

(() => {
  "use strict";
  if (document.getElementById("shunsuke-chat-panel")) return;

  const style = document.createElement("style");
  style.textContent = `
    #shunsuke-chat-panel{margin:18px 0 0;padding:16px;background:#12120f;border:1px solid #504226;border-radius:16px}
    #shunsuke-chat-panel h2{font:26px Georgia,serif;margin:0 0 5px}
    #shunsuke-chat-log{display:flex;flex-direction:column;gap:9px;max-height:340px;overflow:auto;padding:10px 0}
    .sh-chat-message{max-width:92%;padding:11px 13px;border-radius:13px;white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px;line-height:1.45}
    .sh-chat-user{align-self:flex-end;background:#293018;color:#f5f1e7}
    .sh-chat-assistant{align-self:flex-start;background:#242116;border:1px solid #51472e;color:#f5f1e7}
    #shunsuke-chat-panel textarea{width:100%;min-height:58px;resize:vertical;background:#090909;color:#f5f1e7;border:1px solid #39352b;border-radius:10px;padding:11px;font:inherit}
    .sh-chat-controls{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
    .sh-chat-controls button{padding:10px 13px}
    .sh-chat-secondary{background:#252116;color:#d6ef62;border:1px solid #51472e}
    .sh-chat-note{font-size:11px;color:#a8a59c;line-height:1.5;margin:9px 0 0}
  `;
  document.head.appendChild(style);

  const panel = document.createElement("section");
  panel.id = "shunsuke-chat-panel";
  panel.innerHTML = `
    <p class="eyebrow">COMMUNICATION ENGINE • STAGE 1</p>
    <h2>Talk to SHUNSUKE</h2>
    <p class="muted" style="font-size:12px;margin:5px 0 8px">Type a command or use voice input.</p>
    <div id="shunsuke-chat-log" role="log" aria-live="polite"></div>
    <textarea id="shunsuke-chat-input" rows="2" maxlength="1000" placeholder="Type a message to SHUNSUKE…"></textarea>
    <div class="sh-chat-controls">
      <button id="shunsuke-chat-send" type="button">Send</button>
      <button id="shunsuke-chat-voice" class="sh-chat-secondary" type="button">🎙 Speak</button>
      <button id="shunsuke-chat-stop" class="sh-chat-secondary" type="button">Stop speaking</button>
    </div>
    <p class="sh-chat-note">This first stage uses built-in offline commands and your saved local notes/tasks. It is not connected to a generative AI service yet. Speech playback depends on browser/device support.</p>
  `;

  const main = document.querySelector("main");
  const hero = document.querySelector(".hero");
  if (hero) hero.appendChild(panel);
  else if (main) main.prepend(panel);
  else return;

  const log = document.getElementById("shunsuke-chat-log");
  const input = document.getElementById("shunsuke-chat-input");

  function say(text, who) {
    const bubble = document.createElement("div");
    bubble.className = "sh-chat-message " + (who === "user" ? "sh-chat-user" : "sh-chat-assistant");
    bubble.textContent = text;
    log.appendChild(bubble);
    log.scrollTop = log.scrollHeight;
  }

  function readStore(key) {
    try { return JSON.parse(localStorage.getItem(key)) || []; }
    catch { return []; }
  }

  function reply(message) {
    const text = message.trim();
    const lower = text.toLowerCase();
    const notes = readStore("shunsuke_notes");
    const tasks = readStore("shunsuke_tasks");
    const operations = readStore("shunsuke_operations");
    const openTasks = tasks.filter(task => !task.done);

    if (/^(hi|hello|hey|good morning|good afternoon|good evening)[!. ]*$/i.test(text)) {
      return "Hello. I'm SHUNSUKE. I can help with your saved notes, tasks and operation records in this version. What would you like to do?";
    }
    if (lower === "help" || lower === "what can you do" || lower === "commands") {
      return "Here are the commands I understand right now:\n• show tasks\n• show notes\n• status\n• save note: [your note]\n• new task: [task]\n\nI can also read my replies aloud when your browser supports speech. Full AI reasoning and phone control are later stages.";
    }
    if (lower === "status" || lower === "system status") {
      const active = operations.filter(item => item.status === "Active").length;
      const paused = operations.filter(item => item.status === "Paused").length;
      return "Local status:\n• Saved notes: " + notes.length + "\n• Open tasks: " + openTasks.length + "\n• Operations marked Active: " + active + "\n• Operations marked Paused: " + paused + "\n\nThese are saved records, not background tasks being executed.";
    }
    if (lower === "show tasks" || lower === "list tasks") {
      if (!openTasks.length) return "You have no open tasks saved here.";
      return "Your open tasks:\n" + openTasks.slice(0, 10).map((task, i) => (i + 1) + ". " + task.text).join("\n");
    }
    if (lower === "show notes" || lower === "list notes" || lower === "show memory") {
      if (!notes.length) return "You have no notes saved here yet.";
      return "Your saved notes:\n" + notes.slice(0, 8).map((note, i) => (i + 1) + ". " + note.text).join("\n");
    }
    if (lower.startsWith("save note:")) {
      const value = text.slice(10).trim();
      if (!value) return "Please write the note after 'save note:'.";
      notes.unshift({ id: "chat-" + Date.now(), text: value, created: new Date().toLocaleString() });
      try { localStorage.setItem("shunsuke_notes", JSON.stringify(notes)); }
      catch { return "I couldn't save that note. Device storage may be unavailable or full."; }
      return "Saved your note on this device.";
    }
    if (lower.startsWith("new task:")) {
      const value = text.slice(9).trim();
      if (!value) return "Please write the task after 'new task:'.";
      tasks.unshift({ id: "chat-" + Date.now(), text: value, done: false, created: new Date().toLocaleString() });
      try { localStorage.setItem("shunsuke_tasks", JSON.stringify(tasks)); }
      catch { return "I couldn't save that task. Device storage may be unavailable or full."; }
      return "Added the task to your local task list.";
    }
    return "I received your message, but this starter version doesn't understand that request yet. Try 'help' to see the commands available. A real AI connection is not active yet.";
  }

  function speak(text) {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      say("Speech playback is not supported in this browser. You can still read my reply on screen.", "assistant");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-GH";
    window.speechSynthesis.speak(utterance);
  }

  function sendMessage() {
    const message = input.value.trim();
    if (!message) return;
    say(message, "user");
    input.value = "";
    const answer = reply(message);
    say(answer, "assistant");
    speak(answer);
  }

  document.getElementById("shunsuke-chat-send").addEventListener("click", sendMessage);
  input.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  });
  document.getElementById("shunsuke-chat-stop").addEventListener("click", () => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  });
  document.getElementById("shunsuke-chat-voice").addEventListener("click", () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      say("Voice input isn't supported in this browser. Please type your message.", "assistant");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = "en-GH";
    recognition.interimResults = false;
    recognition.onresult = event => {
      input.value = event.results[0][0].transcript;
      sendMessage();
    };
    recognition.onerror = () => say("I couldn't hear that clearly. Please try again or type your message.", "assistant");
    recognition.start();
  });

  say("Hello. I'm SHUNSUKE. You can type 'help' to see what I can do in this first stage.", "assistant");
})();

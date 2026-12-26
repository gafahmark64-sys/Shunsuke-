(() => {
  "use strict";
  if (document.getElementById("shunsuke-chat-panel")) return;

  const style = document.createElement("style");
  style.textContent = `
    #shunsuke-chat-panel{margin:18px 0 0;padding:16px;background:#12120f;border:1px solid #504226;border-radius:16px}
    #shunsuke-chat-panel h2{font:26px Georgia,serif;margin:0 0 5px}
    #shunsuke-chat-log{display:flex;flex-direction:column;gap:9px;max-height:340px;overflow:auto;padding:10px 0}
    .sh-chat-message{max-width:92%;padding:11px 13px;border-radius:13px;white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px;line-height:1.5}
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
    <p class="eyebrow">PERSONAL SECRETARY • COMMUNICATION</p>
    <h2>SHUNSUKE • Personal Secretary</h2>
    <p class="muted" style="font-size:12px;margin:5px 0 8px">At your service. Give an instruction or speak when ready.</p>
    <div id="shunsuke-chat-log" role="log" aria-live="polite"></div>
    <textarea id="shunsuke-chat-input" rows="2" maxlength="1000" placeholder="Your instruction, please…"></textarea>
    <div class="sh-chat-controls">
      <button id="shunsuke-chat-send" type="button">Send</button>
      <button id="shunsuke-chat-voice" class="sh-chat-secondary" type="button">🎙 Speak</button>
      <button id="shunsuke-chat-stop" class="sh-chat-secondary" type="button">Stop speaking</button>
    </div>
    <p class="sh-chat-note">I will respond respectfully and report what I can actually do. This version uses local commands; it is not yet connected to an AI service or able to control other phone apps. Voice options depend on your device.</p>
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
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return Array.isArray(value) ? value : [];
    } catch {
      return [];
    }
  }

  function reply(message) {
    const text = message.trim();
    const lower = text.toLowerCase();
    const notes = readStore("shunsuke_notes");
    const tasks = readStore("shunsuke_tasks");
    const operations = readStore("shunsuke_operations");
    const openTasks = tasks.filter(task => !task.done);

    if (/^(hi|hello|hey|good morning|good afternoon|good evening)[!. ]*$/i.test(text)) {
      return "Good day. SHUNSUKE reporting for duty. I am ready to assist with your saved notes, tasks and operation records. What would you like me to attend to?";
    }
    if (lower === "help" || lower === "what can you do" || lower === "commands") {
      return "Certainly. These are the instructions I can handle at present:\n• show tasks\n• show notes\n• status\n• save note: [your note]\n• new task: [task]\n\nI can speak my replies when your browser supports it. Advanced reasoning and phone-app control are not connected yet.";
    }
    if (lower === "status" || lower === "system status") {
      const active = operations.filter(item => item.status === "Active").length;
      const paused = operations.filter(item => item.status === "Paused").length;
      return "Certainly. Here is the current local status:\n• Saved notes: " + notes.length + "\n• Open tasks: " + openTasks.length + "\n• Operations marked Active: " + active + "\n• Operations marked Paused: " + paused + "\n\nPlease note: these are status records, not proof that background work is running.";
    }
    if (lower === "show tasks" || lower === "list tasks") {
      if (!openTasks.length) return "There are currently no open tasks in your saved list.";
      return "Certainly. Here are your open tasks:\n" + openTasks.slice(0, 10).map((task, i) => (i + 1) + ". " + (task.text || "Untitled task")).join("\n");
    }
    if (lower === "show notes" || lower === "list notes" || lower === "show memory") {
      if (!notes.length) return "There are no saved notes available at present.";
      return "Certainly. Here are your saved notes:\n" + notes.slice(0, 8).map((note, i) => (i + 1) + ". " + (note.text || "Untitled note")).join("\n");
    }
    if (lower.startsWith("save note:")) {
      const value = text.slice(10).trim();
      if (!value) return "Of course. Please provide the note after the words 'save note:'.";
      notes.unshift({ id: "chat-" + Date.now(), text: value, created: new Date().toLocaleString() });
      try {
        localStorage.setItem("shunsuke_notes", JSON.stringify(notes));
      } catch {
        return "I couldn't save that note. Device storage may be unavailable or full.";
      }
      return "Your note has been saved on this device. Is there anything else you would like me to record?";
    }
    if (lower.startsWith("new task:")) {
      const value = text.slice(9).trim();
      if (!value) return "Certainly. Please provide the task after the words 'new task:'.";
      tasks.unshift({ id: "chat-" + Date.now(), text: value, done: false, created: new Date().toLocaleString() });
      try {
        localStorage.setItem("shunsuke_tasks", JSON.stringify(tasks));
      } catch {
        return "I couldn't save that task. Device storage may be unavailable or full.";
      }
      return "The task has been added to your local task list. I am ready for your next instruction.";
    }
    return "I have received your instruction, but I cannot carry it out with my current capabilities. Please try 'help' to review the commands available. I will not claim to have completed an action I cannot perform.";
  }

  function speak(text) {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      say("Speech playback is not supported in this browser. You can still read my reply on screen.", "assistant");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const englishVoices = voices.filter(voice => /^en(-|_)/i.test(voice.lang));
    const preferred = englishVoices.find(voice => /male|daniel|david|james|george|mark|thomas|aaron|oliver/i.test(voice.name));
    utterance.voice = preferred || englishVoices[0] || null;
    utterance.lang = utterance.voice?.lang || "en-GH";
    utterance.rate = 0.94;
    utterance.pitch = 0.88;
    utterance.volume = 1;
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
      say("Voice input isn't supported in this browser. Please type your instruction instead.", "assistant");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = "en-GH";
    recognition.interimResults = false;
    recognition.onresult = event => {
      input.value = event.results[0][0].transcript;
      sendMessage();
    };
    recognition.onerror = () => say("I couldn't hear that clearly. Please try again or type your instruction.", "assistant");
    recognition.start();
  });

  say("Good day. SHUNSUKE reporting for duty. I am ready to assist. Please tell me what you would like me to attend to.", "assistant");
})();
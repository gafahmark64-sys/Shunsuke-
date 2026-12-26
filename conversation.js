(() => {
  "use strict";

  if (document.getElementById("shunsuke-chat-panel")) return;

  const VOICE_KEY = "shunsuke_selected_voice";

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
    <p class="sh-chat-note">Voice availability depends on Chrome and your device. This version uses local commands and is not connected to an AI service or phone-app control.</p>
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
    bubble.className = "sh-chat-message " +
      (who === "user" ? "sh-chat-user" : "sh-chat-assistant");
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

  function getEnglishVoices() {
    if (!("speechSynthesis" in window)) return [];
    return speechSynthesis.getVoices().filter(v =>
      /^en([_-]|$)/i.test(v.lang)
    );
  }

  function voiceId(v) {
    return v.voiceURI || v.name + "|" + v.lang;
  }

  function getSelectedVoice() {
    const voices = getEnglishVoices();
    let saved = null;

    try {
      saved = localStorage.getItem(VOICE_KEY);
    } catch {}

    return voices.find(v => voiceId(v) === saved) || null;
  }

  function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  async function loadVoices() {
    if (!("speechSynthesis" in window)) return [];

    let voices = getEnglishVoices();
    if (voices.length) return voices;

    await new Promise(resolve => {
      let finished = false;

      const done = () => {
        if (finished) return;
        finished = true;
        speechSynthesis.removeEventListener("voiceschanged", done);
        resolve();
      };

      speechSynthesis.addEventListener("voiceschanged", done);
      setTimeout(done, 2500);

      try {
        speechSynthesis.getVoices();
      } catch {
        done();
      }
    });

    voices = getEnglishVoices();
    if (voices.length) return voices;

    await wait(1500);
    return getEnglishVoices();
  }

  async function listVoices() {
    const voices = await loadVoices();

    if (!voices.length) {
      return "Chrome can speak, but it is not currently providing SHUNSUKE with its list of English voices. Your default voice can still work. Please check the Android text-to-speech engine and try again later.";
    }

    const selected = getSelectedVoice();

    return "English voices available to SHUNSUKE:\n" +
      voices.map((v, i) =>
        (i + 1) + ". " + v.name + " — " + v.lang +
        (selected && voiceId(v) === voiceId(selected) ? " (SELECTED)" : "")
      ).join("\n") +
      "\n\nSelect one by typing: voice 2";
  }

  async function chooseVoice(number) {
    const voices = await loadVoices();

    if (!voices.length) {
      return "Chrome has not provided its voice list yet. Your current default voice can still speak.";
    }

    if (number < 1 || number > voices.length) {
      return "That number is unavailable. Type list voices to see the available choices.";
    }

    const voice = voices[number - 1];

    try {
      localStorage.setItem(VOICE_KEY, voiceId(voice));
    } catch {
      return "I found the voice but could not save your selection on this device.";
    }

    return "Voice selected successfully: " + voice.name +
      ". I will use this voice when Chrome makes it available.";
  }

  async function chooseVoiceByName(name) {
    const voices = await loadVoices();
    if (!voices.length) return "Chrome has not provided its voice list yet.";

    const search = name.trim().toLowerCase();
    const matches = voices.filter(v =>
      v.name.toLowerCase().includes(search)
    );

    if (matches.length !== 1) {
      return matches.length
        ? "More than one voice matches. Please select its number using the voice list."
        : "I couldn't find that voice. Type list voices to see the available names.";
    }

    try {
      localStorage.setItem(VOICE_KEY, voiceId(matches[0]));
    } catch {
      return "I found the voice but could not save your selection.";
    }

    return "Voice selected successfully: " + matches[0].name + ".";
  }

  async function reply(message) {
    const text = message.trim();
    const lower = text.toLowerCase();

    const notes = readStore("shunsuke_notes");
    const tasks = readStore("shunsuke_tasks");
    const operations = readStore("shunsuke_operations");
    const openTasks = tasks.filter(t => !t.done);

    if (["list voices", "show voices", "voices"].includes(lower)) {
      return await listVoices();
    }

    const numberMatch = lower.match(/^voice\s+(\d+)$/);
    if (numberMatch) return await chooseVoice(Number(numberMatch[1]));

    if (lower.startsWith("use voice:")) {
      return await chooseVoiceByName(text.slice(10));
    }

    if (/^(hi|hello|hey|good morning|good afternoon|good evening)[!. ]*$/i.test(text)) {
      return "Good day. SHUNSUKE reporting for duty. I am ready to assist with your saved notes, tasks and operation records. What would you like me to attend to?";
    }

    if (["help", "what can you do", "commands"].includes(lower)) {
      return "Certainly. These are the instructions I can handle:\n• show tasks\n• show notes\n• status\n• save note: [your note]\n• new task: [task]\n• list voices\n• voice 2\n• use voice: [voice name]\n\nAdvanced reasoning and phone-app control are not connected yet.";
    }

    if (["status", "system status"].includes(lower)) {
      const active = operations.filter(x => x.status === "Active").length;
      const paused = operations.filter(x => x.status === "Paused").length;

      return "Current local status:\n• Saved notes: " + notes.length +
        "\n• Open tasks: " + openTasks.length +
        "\n• Operations marked Active: " + active +
        "\n• Operations marked Paused: " + paused;
    }

    if (["show tasks", "list tasks"].includes(lower)) {
      return openTasks.length
        ? "Your open tasks:\n" + openTasks.slice(0, 10).map((t, i) =>
            (i + 1) + ". " + (t.text || "Untitled task")
          ).join("\n")
        : "There are currently no open tasks.";
    }

    if (["show notes", "list notes", "show memory"].includes(lower)) {
      return notes.length
        ? "Your saved notes:\n" + notes.slice(0, 8).map((n, i) =>
            (i + 1) + ". " + (n.text || "Untitled note")
          ).join("\n")
        : "There are no saved notes available.";
    }

    if (lower.startsWith("save note:")) {
      const value = text.slice(10).trim();
      if (!value) return "Please provide the note after 'save note:'.";
      notes.unshift({
        id: "chat-" + Date.now(),
        text: value,
        created: new Date().toLocaleString()
      });
      try {
        localStorage.setItem("shunsuke_notes", JSON.stringify(notes));
        return "Your note has been saved on this device.";
      } catch {
        return "I couldn't save that note. Device storage may be unavailable or full.";
      }
    }

    if (lower.startsWith("new task:")) {
      const value = text.slice(9).trim();
      if (!value) return "Please provide the task after 'new task:'.";
      tasks.unshift({
        id: "chat-" + Date.now(),
        text: value,
        done: false,
        created: new Date().toLocaleString()
      });
      try {
        localStorage.setItem("shunsuke_tasks", JSON.stringify(tasks));
        return "The task has been added to your local task list.";
      } catch {
        return "I couldn't save that task. Device storage may be unavailable or full.";
      }
    }

    return "I have received your instruction, but I cannot carry it out with my current capabilities. Please try 'help' to review the commands available. I will not claim to have completed an action I cannot perform.";
  }

  function speak(text) {
    if (!("speechSynthesis" in window) ||
        !("SpeechSynthesisUtterance" in window)) return;

    speechSynthesis.cancel();

    const voices = getEnglishVoices();
    const selected = getSelectedVoice();

    const voice = selected ||
      voices.find(v => /daniel|david|james|george|mark|thomas|aaron|oliver/i.test(v.name)) ||
      voices[0] || null;

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice ? voice.lang : "en-GH";
    utterance.rate = 0.94;
    utterance.pitch = 0.95;
    utterance.volume = 1;

    speechSynthesis.speak(utterance);
  }

  async function sendMessage() {
    const message = input.value.trim();
    if (!message) return;

    say(message, "user");
    input.value = "";

    const sendButton = document.getElementById("shunsuke-chat-send");
    sendButton.disabled = true;

    try {
      const answer = await reply(message);
      say(answer, "assistant");
      speak(answer);
    } catch (error) {
      const answer = "I couldn't complete that command. Please try again.";
      say(answer, "assistant");
      speak(answer);
    } finally {
      sendButton.disabled = false;
    }
  }

  document.getElementById("shunsuke-chat-send")
    .addEventListener("click", sendMessage);

  input.addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendMessage();
    }
  });

  document.getElementById("shunsuke-chat-stop")
    .addEventListener("click", () => {
      if ("speechSynthesis" in window) speechSynthesis.cancel();
    });

  document.getElementById("shunsuke-chat-voice")
    .addEventListener("click", () => {
      const Recognition = window.SpeechRecognition ||
        window.webkitSpeechRecognition;

      if (!Recognition) {
        say("Voice input isn't supported here. Please type your instruction.", "assistant");
        return;
      }

      const recognition = new Recognition();
      recognition.lang = "en-GH";
      recognition.interimResults = false;

      recognition.onresult = event => {
        input.value = event.results[0][0].transcript;
        sendMessage();
      };

      recognition.onerror = () => {
        say("I couldn't hear that clearly. Please try again or type your instruction.", "assistant");
      };

      try {
        recognition.start();
      } catch {
        say("Voice input could not start. Please try again.", "assistant");
      }
    });

  if ("speechSynthesis" in window) {
    speechSynthesis.addEventListener("voiceschanged", () => {
      speechSynthesis.getVoices();
    });
  }

  say("Good day. SHUNSUKE reporting for duty. I am ready to assist. Please tell me what you would like me to attend to.", "assistant");
})();

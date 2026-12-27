const $ = (id) => document.getElementById(id);

const read = (key, fallback) => {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
};

let notes = read("shunsuke_notes", []);
let tasks = read("shunsuke_tasks", []);

const makeId = () =>
  (window.crypto && typeof crypto.randomUUID === "function")
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

const save = () => {
  try {
    localStorage.setItem("shunsuke_notes", JSON.stringify(notes));
    localStorage.setItem("shunsuke_tasks", JSON.stringify(tasks));
    render();
  } catch {
    $("commandHint").textContent =
      "Storage is unavailable or full. Your changes could not be saved.";
  }
};

const esc = (value) =>
  String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));

function showTab(name) {
  document.querySelectorAll(".panel").forEach((panel) => {
    panel.classList.toggle("hidden", panel.id !== name);
  });

  document.querySelectorAll(".tab").forEach((button) => {
    button.classList.toggle("active", button.dataset.tab === name);
  });
}

document.querySelectorAll(".tab").forEach((button) => {
  button.addEventListener("click", () => showTab(button.dataset.tab));
});

document.querySelectorAll("[data-open]").forEach((button) => {
  button.addEventListener("click", () => showTab(button.dataset.open));
});

$("noteForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const text = $("noteInput").value.trim();
  if (!text) return;

  notes.unshift({
    id: makeId(),
    text,
    created: new Date().toLocaleString()
  });

  $("noteInput").value = "";
  save();
  $("commandHint").textContent = "Note saved on this device.";
});

$("taskForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const text = $("taskInput").value.trim();
  if (!text) return;

  tasks.unshift({
    id: makeId(),
    text,
    done: false,
    created: new Date().toLocaleString()
  });

  $("taskInput").value = "";
  save();
});

function render() {
  $("noteCount").textContent = notes.length;
  $("taskCount").textContent =
    tasks.filter((task) => !task.done).length;

  $("homeNotes").textContent = notes.length;
  $("homeTasks").textContent =
    tasks.filter((task) => !task.done).length;

  const hide = $("hidePreviews").checked;

  $("notesList").innerHTML = notes.length
    ? notes.map((note) => `
      <article class="item">
        <div class="item-main">
          <p>${hide ? "••••••••••••" : esc(note.text)}</p>
          <small>${esc(note.created)}</small>
        </div>
        <div class="item-actions">
          <button type="button" data-reveal="${esc(note.id)}">Reveal</button>
          <button type="button" class="danger"
            data-del-note="${esc(note.id)}">Delete</button>
        </div>
      </article>`).join("")
    : '<p class="muted">No notes saved yet.</p>';

  $("tasksList").innerHTML = tasks.length
    ? tasks.map((task) => `
      <article class="item ${task.done ? "done" : ""}">
        <input class="check" type="checkbox"
          data-done="${esc(task.id)}"
          ${task.done ? "checked" : ""}
          aria-label="Complete task">

        <div class="item-main">
          <p>${esc(task.text)}</p>
          <small>${esc(task.created)}</small>
        </div>

        <div class="item-actions">
          <button type="button"
            data-open-task="${esc(task.id)}">Details</button>
          <button type="button" class="danger"
            data-del-task="${esc(task.id)}">Delete</button>
        </div>
      </article>`).join("")
    : '<p class="muted">No tasks yet.</p>';
}

function openTaskDetails(id) {
  const task = tasks.find((item) => item.id === id);
  if (!task) return;

  let dialog = $("taskDetailsDialog");

  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "taskDetailsDialog";

    dialog.style.cssText =
      "width:min(92%,480px);border:1px solid #c7a35b;" +
      "border-radius:16px;background:#141414;color:#f5f1e7;" +
      "padding:22px;box-shadow:0 20px 60px #000";

    dialog.innerHTML = `
      <h2 style="font:26px Georgia,serif;color:#d6ef62;margin:0 0 14px">
        Task details
      </h2>

      <p id="taskDetailsText"
        style="white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.5">
      </p>

      <small id="taskDetailsDate" style="color:#a8a59c"></small>

      <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:22px">
        <button type="button" id="taskDetailsToggle">Mark complete</button>
        <button type="button" class="danger" id="taskDetailsDelete">
          Delete task
        </button>
        <button type="button" class="secondary" id="taskDetailsClose">
          Close
        </button>
      </div>
    `;

    document.body.appendChild(dialog);

    $("taskDetailsClose").addEventListener("click", () => {
      dialog.close();
    });

    $("taskDetailsToggle").addEventListener("click", () => {
      const current = tasks.find(
        (item) => item.id === dialog.dataset.taskId
      );

      if (!current) return;

      current.done = !current.done;
      save();
      dialog.close();
    });

    $("taskDetailsDelete").addEventListener("click", () => {
      const idToDelete = dialog.dataset.taskId;

      tasks = tasks.filter((item) => item.id !== idToDelete);
      save();
      dialog.close();
    });
  }

  dialog.dataset.taskId = task.id;
  $("taskDetailsText").textContent = task.text;
  $("taskDetailsDate").textContent = "Added: " + task.created;

  $("taskDetailsToggle").textContent =
    task.done ? "Reopen task" : "Mark complete";

  if (!dialog.open) dialog.showModal();
}

document.addEventListener("click", (event) => {
  const target = event.target.closest("button");
  if (!target) return;

  if (target.dataset.openTask) {
    openTaskDetails(target.dataset.openTask);
    return;
  }

  const delNote = target.dataset.delNote;
  const delTask = target.dataset.delTask;
  const reveal = target.dataset.reveal;

  if (delNote) {
    notes = notes.filter((note) => note.id !== delNote);
    save();
  }

  if (delTask) {
    tasks = tasks.filter((task) => task.id !== delTask);
    save();
  }

  if (reveal) {
    const note = notes.find((item) => item.id === reveal);
    if (note) window.alert(note.text);
  }
});

document.addEventListener("change", (event) => {
  const id = event.target.dataset.done;
  if (!id) return;

  const task = tasks.find((item) => item.id === id);

  if (task) {
    task.done = event.target.checked;
    save();
  }
});

$("hidePreviews").addEventListener("change", render);

$("exportBtn").addEventListener("click", () => {
  const backup = {
    notes,
    tasks,
    exported: new Date().toISOString()
  };

  const blob = new Blob(
    [JSON.stringify(backup, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "shunsuke-backup.json";

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

$("clearBtn").addEventListener("click", () => {
  if (window.confirm(
    "Delete all SHUNSUKE notes and tasks from this browser? This cannot be undone."
  )) {
    notes = [];
    tasks = [];
    save();
  }
});

function command() {
  const input = $("commandInput");
  const value = input.value.trim();
  const lower = value.toLowerCase();

  if (!value) return;

  if (
    lower === "help" ||
    lower === "commands" ||
    lower === "what can you do"
  ) {
    $("commandHint").textContent =
      "Commands: show tasks, show notes, save note: your text, new task: your task.";

  } else if (lower === "show tasks" || lower === "open tasks") {
    showTab("tasks");

    $("commandHint").textContent =
      `You have ${tasks.filter((task) => !task.done).length} open task(s).`;

  } else if (lower === "show notes" || lower === "open memory") {
    showTab("memory");

    $("commandHint").textContent =
      `You have ${notes.length} saved note(s).`;

  } else if (lower.startsWith("save note:")) {
    const text = value.slice(10).trim();

    if (text) {
      notes.unshift({
        id: makeId(),
        text,
        created: new Date().toLocaleString()
      });

      save();
      showTab("memory");
      $("commandHint").textContent = "Note saved on this device.";
    } else {
      $("commandHint").textContent = "Add text after save note:.";
    }

  } else if (lower.startsWith("new task:")) {
    const text = value.slice(9).trim();

    if (text) {
      tasks.unshift({
        id: makeId(),
        text,
        done: false,
        created: new Date().toLocaleString()
      });

      save();
      showTab("tasks");
      $("commandHint").textContent = "Task added.";
    } else {
      $("commandHint").textContent = "Add text after new task:.";
    }

  } else {
    $("commandHint").textContent =
      "Command not recognised. Type help to see available commands.";
  }

  input.value = "";
}

$("runCommand").addEventListener("click", command);

$("commandInput").addEventListener("keydown", (event) => {
  if (event.key === "Enter") command();
});

$("voiceBtn").addEventListener("click", () => {
  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    $("commandHint").textContent =
      "Voice input is not supported here. You can still type commands.";
    return;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = "en-GH";
  recognition.interimResults = false;

  recognition.onresult = (event) => {
    $("commandInput").value = event.results[0][0].transcript;
    command();
  };

  recognition.onerror = () => {
    $("commandHint").textContent =
      "Voice input did not work. Please type your command.";
  };

  recognition.onend = () => {
    if ($("commandHint").textContent === "Listening…") {
      $("commandHint").textContent =
        "Voice input ended. You can type a command.";
    }
  };

  try {
    recognition.start();
    $("commandHint").textContent = "Listening…";
  } catch {
    $("commandHint").textContent =
      "Voice input could not start. Please type a command.";
  }
});

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      $("commandHint").textContent =
        "App is available online, but offline setup could not be completed.";
    });
  });
}

render();

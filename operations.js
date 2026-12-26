(() => {
  "use strict";

  const KEY = "shunsuke_operations";
  const read = () => {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || [];
    } catch {
      return [];
    }
  };

  let operations = read();
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(operations));
      render();
    } catch {
      alert("Could not save this operation on this device.");
    }
  };

  const esc = (value) => String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
  }[c]));

  const nav = document.querySelector(".tabs");
  const main = document.querySelector("main");

  if (!nav || !main) return;

  const tab = document.createElement("button");
  tab.className = "tab";
  tab.dataset.tab = "operations";
  tab.textContent = "Operations";
  nav.appendChild(tab);

  const panel = document.createElement("section");
  panel.id = "operations";
  panel.className = "panel hidden";
  panel.innerHTML = `
    <div class="section-heading">
      <div><p class="eyebrow">TASK CONTROL</p><h2>Operations Manager</h2></div>
    </div>

    <form id="operationForm" class="entry-form">
      <label for="operationTitle">What should SHUNSUKE work on?</label>
      <textarea id="operationTitle" rows="3" maxlength="500"
        placeholder="Describe the assignment..." required></textarea>

      <label for="operationProject">Project</label>
      <select id="operationProject">
        <option>HACORA</option>
        <option>InkAura</option>
        <option>Phone management</option>
        <option>Personal</option>
        <option>Other</option>
      </select>

      <label for="operationPriority">Priority</label>
      <select id="operationPriority">
        <option>High</option>
        <option selected>Normal</option>
        <option>Low</option>
      </select>

      <button type="submit">Add operation</button>
    </form>

    <div class="section-heading">
      <h2>My operations</h2>
      <button id="stopAllOperations" class="danger" type="button">STOP ALL</button>
    </div>

    <p class="notice">
      This version records and organises assignments only.
      It does not yet execute tasks, control other apps or manage your phone.
    </p>

    <div id="operationsList" class="items"></div>
  `;
  main.appendChild(panel);

  function openOperations() {
    document.querySelectorAll(".panel").forEach(item =>
      item.classList.toggle("hidden", item.id !== "operations")
    );
    document.querySelectorAll(".tab").forEach(item =>
      item.classList.toggle("active", item.dataset.tab === "operations")
    );
  }

  tab.addEventListener("click", openOperations);

  document.getElementById("operationForm").addEventListener("submit", event => {
    event.preventDefault();

    const title = document.getElementById("operationTitle").value.trim();
    if (!title) return;

    operations.unshift({
      id: Date.now().toString(),
      title,
      project: document.getElementById("operationProject").value,
      priority: document.getElementById("operationPriority").value,
      status: "Queued",
      created: new Date().toLocaleString()
    });

    document.getElementById("operationTitle").value = "";
    save();
  });

  document.getElementById("stopAllOperations").addEventListener("click", () => {
    if (!operations.some(item => item.status === "Active")) {
      alert("There are no active operations to stop.");
      return;
    }

    if (!confirm("Stop all operations currently marked Active?")) return;

    operations.forEach(item => {
      if (item.status === "Active") item.status = "Stopped";
    });
    save();
  });

  document.getElementById("operationsList").addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;

    const item = operations.find(op => op.id === button.dataset.id);
    if (!item) return;

    switch (button.dataset.action) {
      case "start":
        item.status = "Active";
        break;
      case "pause":
        item.status = "Paused";
        break;
      case "complete":
        item.status = "Completed";
        break;
      case "stop":
        item.status = "Stopped";
        break;
      case "delete":
        if (!confirm("Delete this operation record?")) return;
        operations = operations.filter(op => op.id !== item.id);
        break;
    }
    save();
  });

  function render() {
    const list = document.getElementById("operationsList");
    if (!list) return;

    if (!operations.length) {
      list.innerHTML = '<p class="muted">No operations added yet.</p>';
      return;
    }

    list.innerHTML = operations.map(item => `
      <article class="item">
        <div class="item-main">
          <p><strong>${esc(item.title)}</strong></p>
          <small>
            ${esc(item.project)} · ${esc(item.priority)} priority<br>
            ${esc(item.created)} · Status: ${esc(item.status)}
          </small>
        </div>
        <div class="item-actions">
          ${item.status !== "Active" && item.status !== "Completed" &&
            item.status !== "Stopped" ? `
            <button data-action="start" data-id="${esc(item.id)}">Start</button>` : ""}
          ${item.status === "Active" ? `
            <button data-action="pause" data-id="${esc(item.id)}">Pause</button>` : ""}
          ${item.status !== "Completed" && item.status !== "Stopped" ? `
            <button data-action="complete" data-id="${esc(item.id)}">Complete</button>
            <button class="danger" data-action="stop" data-id="${esc(item.id)}">Stop</button>` : ""}
          <button class="danger" data-action="delete" data-id="${esc(item.id)}">Delete</button>
        </div>
      </article>
    `).join("");
  }

  render();
})();

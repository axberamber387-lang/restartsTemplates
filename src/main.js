const form = document.querySelector("#restart-form");
const fileInput = document.querySelector("#csv-file");
const fileHint = document.querySelector("#file-hint");
const restartTimeInput = document.querySelector("#restart-time");
const reasonInput = document.querySelector("#restart-reason");
const skipDedupeInput = document.querySelector("#skip-dedupe");
const clearButton = document.querySelector("#clear-form");
const historyBody = document.querySelector("#history-body");
const confirmDialog = document.querySelector("#confirm-dialog");
const confirmText = document.querySelector("#confirm-text");
const cancelDialog = document.querySelector("#cancel-dialog");
const cancelText = document.querySelector("#cancel-text");

const currentUser = "ivan.petrov";
let sequence = 1003;
let pendingTask = null;
let pendingCancelId = null;

const tasks = [
  {
    id: 1001,
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 4),
    restartAt: new Date(Date.now() - 1000 * 60 * 60 * 3),
    reason: "Плановое обновление конфигурации после релиза",
    initiator: "anna.smirnova",
    status: "Завершен",
  },
  {
    id: 1002,
    createdAt: new Date(Date.now() - 1000 * 60 * 36),
    restartAt: new Date(Date.now() + 1000 * 60 * 90),
    reason: "Повторная обработка объектов из клиентского CSV",
    initiator: currentUser,
    status: "Ожидание",
  },
];

function pad(value) {
  return String(value).padStart(2, "0");
}

function toInputDateTime(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

function formatDateTime(date) {
  return new Intl.DateTimeFormat("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function getStatusClass(status) {
  if (status === "Завершен") return "done";
  if (status === "Ожидание") return "waiting";
  return "canceled";
}

function renderHistory() {
  if (tasks.length === 0) {
    historyBody.innerHTML = '<tr class="empty-row"><td colspan="7">История пока пустая</td></tr>';
    return;
  }

  historyBody.innerHTML = tasks
    .map((task) => {
      const cancelControl =
        task.status === "Ожидание"
          ? `<button class="cancel-button" data-cancel-id="${task.id}" type="button">Отменить</button>`
          : "";

      return `
        <tr>
          <td>${task.id}</td>
          <td>${formatDateTime(task.createdAt)}</td>
          <td>${formatDateTime(task.restartAt)}</td>
          <td class="reason-cell">${task.reason}</td>
          <td>${task.initiator}</td>
          <td><span class="status ${getStatusClass(task.status)}">${task.status}</span></td>
          <td>${cancelControl}</td>
        </tr>
      `;
    })
    .join("");
}

function resetForm() {
  form.reset();
  restartTimeInput.min = toInputDateTime(new Date());
  restartTimeInput.value = toInputDateTime(new Date());
  fileHint.textContent = "Только формат .csv";
}

fileInput.addEventListener("change", () => {
  const file = fileInput.files[0];
  fileHint.textContent = file ? `Выбран файл: ${file.name}` : "Только формат .csv";
});

clearButton.addEventListener("click", resetForm);

form.addEventListener("submit", (event) => {
  event.preventDefault();

  if (!form.reportValidity()) return;

  const file = fileInput.files[0];
  if (!file || !file.name.toLowerCase().endsWith(".csv")) {
    fileInput.setCustomValidity("Выберите файл в формате .csv");
    fileInput.reportValidity();
    fileInput.setCustomValidity("");
    return;
  }

  const restartAt = restartTimeInput.value ? new Date(restartTimeInput.value) : new Date();

  pendingTask = {
    id: sequence,
    createdAt: new Date(),
    restartAt,
    reason: reasonInput.value.trim(),
    initiator: currentUser,
    status: restartAt <= new Date() ? "Завершен" : "Ожидание",
    skipDedupe: skipDedupeInput.checked,
  };

  confirmText.textContent = `Будет создана задача №${pendingTask.id} на ${formatDateTime(
    pendingTask.restartAt,
  )}.`;
  confirmDialog.showModal();
});

confirmDialog.addEventListener("close", () => {
  if (confirmDialog.returnValue !== "ok" || !pendingTask) {
    pendingTask = null;
    return;
  }

  tasks.unshift(pendingTask);
  sequence += 1;
  pendingTask = null;
  renderHistory();
  resetForm();
});

historyBody.addEventListener("click", (event) => {
  const cancelButton = event.target.closest("[data-cancel-id]");
  if (!cancelButton) return;

  const task = tasks.find((item) => item.id === Number(cancelButton.dataset.cancelId));
  if (!task || task.status !== "Ожидание") return;

  pendingCancelId = task.id;
  cancelText.textContent = `Задача №${task.id} будет переведена в статус "Отменен".`;
  cancelDialog.showModal();
});

cancelDialog.addEventListener("close", () => {
  if (cancelDialog.returnValue !== "ok" || pendingCancelId === null) {
    pendingCancelId = null;
    return;
  }

  const task = tasks.find((item) => item.id === pendingCancelId);
  if (!task || task.status !== "Ожидание") {
    pendingCancelId = null;
    return;
  }

  task.status = "Отменен";
  pendingCancelId = null;
  renderHistory();
});

restartTimeInput.min = toInputDateTime(new Date());
restartTimeInput.value = toInputDateTime(new Date());
renderHistory();

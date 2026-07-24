const STORAGE_KEY = "expense-tracker-transactions-v3";
const CATEGORY_KEY = "expense-tracker-categories-v2";
const THEME_KEY = "expense-tracker-theme-v2";
const BUDGET_KEY = "expense-tracker-budget-v1";

const defaultCategories = ["Food", "Transport", "Fun", "Other"];

const state = {
  transactions: loadTransactions(),
  categories: loadCategories(),
  budget: loadBudget(),
  chart: null
};

const elements = {
  form: document.getElementById("expenseForm"),
  description: document.getElementById("description"),
  amount: document.getElementById("amount"),
  category: document.getElementById("category"),
  date: document.getElementById("date"),
  formMessage: document.getElementById("formMessage"),
  transactionList: document.getElementById("transactionList"),
  emptyState: document.getElementById("emptyState"),
  totalAmount: document.getElementById("totalAmount"),
  transactionCount: document.getElementById("transactionCount"),
  averageAmount: document.getElementById("averageAmount"),
  sortSelect: document.getElementById("sortSelect"),
  themeToggle: document.getElementById("themeToggle"),
  addCategoryButton: document.getElementById("addCategoryButton"),
  categoryForm: document.getElementById("categoryForm"),
  newCategory: document.getElementById("newCategory"),
  modal: document.getElementById("modal"),
  exportButton: document.getElementById("exportButton"),
  clearButton: document.getElementById("clearButton"),
  chartCanvas: document.getElementById("expenseChart"),
  chartLegend: document.getElementById("chartLegend"),
  budgetLimit: document.getElementById("budgetLimit"),
  saveBudgetButton: document.getElementById("saveBudgetButton"),
  budgetStatus: document.getElementById("budgetStatus"),
  budgetProgress: document.getElementById("budgetProgress"),
  budgetMessage: document.getElementById("budgetMessage")
};

function safeParse(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function loadTransactions() {
  const parsed = safeParse(STORAGE_KEY, []);
  return Array.isArray(parsed) ? parsed.filter(isValidTransaction) : [];
}

function loadCategories() {
  const parsed = safeParse(CATEGORY_KEY, defaultCategories);
  const categories = Array.isArray(parsed) ? parsed : defaultCategories;
  return [...new Set([...defaultCategories, ...categories].filter(Boolean))];
}

function loadBudget() {
  const value = Number(localStorage.getItem(BUDGET_KEY));
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function isValidTransaction(item) {
  return item &&
    typeof item.id === "string" &&
    typeof item.description === "string" &&
    Number.isFinite(Number(item.amount)) &&
    Number(item.amount) > 0 &&
    typeof item.category === "string" &&
    typeof item.date === "string";
}

function saveTransactions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.transactions));
}

function saveCategories() {
  localStorage.setItem(CATEGORY_KEY, JSON.stringify(state.categories));
}

function saveBudget() {
  if (state.budget > 0) {
    localStorage.setItem(BUDGET_KEY, String(state.budget));
  } else {
    localStorage.removeItem(BUDGET_KEY);
  }
}

function formatCurrency(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(value);
}

function formatDate(dateString) {
  const date = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateString;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  }).format(date);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function setToday() {
  const today = new Date();
  const localDate = new Date(today.getTime() - today.getTimezoneOffset() * 60000)
    .toISOString()
    .split("T")[0];
  elements.date.value = localDate;
}

function renderCategories() {
  elements.category.innerHTML = state.categories
    .map(category => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`)
    .join("");
}

function getSortedTransactions() {
  const items = [...state.transactions];

  switch (elements.sortSelect.value) {
    case "oldest":
      return items.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
    case "highest":
      return items.sort((a, b) => Number(b.amount) - Number(a.amount));
    case "lowest":
      return items.sort((a, b) => Number(a.amount) - Number(b.amount));
    default:
      return items.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  }
}

function renderTransactions() {
  const items = getSortedTransactions();

  elements.transactionList.innerHTML = items.map(transaction => `
    <article class="transaction-item">
      <div class="transaction-main">
        <p class="transaction-description">${escapeHtml(transaction.description)}</p>
        <p class="transaction-meta">
          <span class="category-stamp">${escapeHtml(transaction.category)}</span>
          <span class="transaction-date">${formatDate(transaction.date)}</span>
        </p>
      </div>
      <div class="transaction-amount">${formatCurrency(Number(transaction.amount))}</div>
      <button class="delete-button" type="button" data-delete-id="${escapeHtml(transaction.id)}" aria-label="Hapus ${escapeHtml(transaction.description)}" title="Hapus transaksi">×</button>
    </article>
  `).join("");

  elements.emptyState.style.display = items.length ? "none" : "block";
}

function getTotal() {
  return state.transactions.reduce((sum, item) => sum + Number(item.amount), 0);
}

function renderSummary() {
  const total = getTotal();
  const count = state.transactions.length;
  const average = count ? total / count : 0;

  elements.totalAmount.textContent = formatCurrency(total);
  elements.transactionCount.textContent = count.toLocaleString("id-ID");
  elements.averageAmount.textContent = formatCurrency(average);
}

function renderBudget() {
  const total = getTotal();

  if (!state.budget) {
    elements.budgetLimit.value = "";
    elements.budgetStatus.textContent = "Belum diatur";
    elements.budgetStatus.className = "";
    elements.budgetProgress.style.width = "0%";
    elements.budgetMessage.textContent = "Atur limit untuk memantau penggunaan budget.";
    return;
  }

  elements.budgetLimit.value = state.budget;
  const percentage = Math.min((total / state.budget) * 100, 100);
  const remaining = state.budget - total;
  const isOver = remaining < 0;

  elements.budgetProgress.style.width = `${percentage}%`;
  elements.budgetStatus.textContent = isOver ? "Melewati limit" : "Dalam batas";
  elements.budgetStatus.className = isOver ? "over" : "safe";

  if (isOver) {
    elements.budgetMessage.textContent = `Pengeluaran melebihi limit sebesar ${formatCurrency(Math.abs(remaining))}.`;
    elements.budgetProgress.style.background = "var(--danger)";
  } else {
    elements.budgetMessage.textContent = `Sisa budget: ${formatCurrency(remaining)} dari ${formatCurrency(state.budget)}.`;
    elements.budgetProgress.style.background = "var(--primary)";
  }
}

function getCategoryTotals() {
  return state.transactions.reduce((totals, item) => {
    totals[item.category] = (totals[item.category] || 0) + Number(item.amount);
    return totals;
  }, {});
}

function renderChart() {
  const totals = getCategoryTotals();
  const labels = Object.keys(totals);
  const values = Object.values(totals);
  const ledgerPalette = ["#2f6b4f", "#b8892f", "#a83f2c", "#4d7a9c", "#7a5c3e", "#5f6d5e"];

  elements.chartLegend.innerHTML = labels.length
    ? labels.map((label, i) => `
      <div class="legend-item">
        <span><i class="legend-dot" style="background:${ledgerPalette[i % ledgerPalette.length]}"></i>${escapeHtml(label)}</span>
        <strong>${formatCurrency(totals[label])}</strong>
      </div>
    `).join("")
    : `<p class="helper-text">Grafik akan muncul setelah Anda menambahkan transaksi.</p>`;

  if (!window.Chart) return;

  if (state.chart) {
    state.chart.destroy();
  }

  const sliceColors = (values.length ? values : [1]).map((_, i) => ledgerPalette[i % ledgerPalette.length]);

  state.chart = new Chart(elements.chartCanvas, {
    type: "doughnut",
    data: {
      labels: labels.length ? labels : ["Belum ada data"],
      datasets: [{
        data: values.length ? values : [1],
        backgroundColor: sliceColors,
        borderColor: getComputedStyle(document.body).getPropertyValue("--surface").trim() || "#f8faf6",
        borderWidth: 2,
        hoverOffset: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "68%",
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          callbacks: {
            label(context) {
              if (!values.length) return "Belum ada data";
              return `${context.label}: ${formatCurrency(context.raw)}`;
            }
          }
        }
      }
    }
  });
}

function render() {
  renderCategories();
  renderTransactions();
  renderSummary();
  renderBudget();
  renderChart();
}

function showFormMessage(message = "") {
  elements.formMessage.textContent = message;
}

function addTransaction(event) {
  event.preventDefault();

  const description = elements.description.value.trim();
  const amount = Number(elements.amount.value);
  const category = elements.category.value;
  const date = elements.date.value;

  if (!description) {
    showFormMessage("Nama transaksi wajib diisi.");
    elements.description.focus();
    return;
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    showFormMessage("Jumlah harus lebih besar dari 0.");
    elements.amount.focus();
    return;
  }

  if (!date) {
    showFormMessage("Tanggal wajib diisi.");
    elements.date.focus();
    return;
  }

  state.transactions.push({
    id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
    description,
    amount,
    category,
    date
  });

  saveTransactions();
  elements.form.reset();
  setToday();
  showFormMessage("");
  render();
  elements.description.focus();
}

function deleteTransaction(id) {
  const transaction = state.transactions.find(item => item.id === id);
  if (!transaction) return;

  if (!window.confirm(`Hapus transaksi "${transaction.description}"?`)) return;

  state.transactions = state.transactions.filter(item => item.id !== id);
  saveTransactions();
  render();
}

function openModal() {
  elements.modal.classList.remove("hidden");
  elements.newCategory.value = "";
  elements.newCategory.focus();
}

function closeModal() {
  elements.modal.classList.add("hidden");
}

function addCategory(event) {
  event.preventDefault();

  const category = elements.newCategory.value.trim();
  if (!category) return;

  const existing = state.categories.find(item => item.toLowerCase() === category.toLowerCase());
  if (existing) {
    elements.newCategory.setCustomValidity("Kategori sudah tersedia.");
    elements.newCategory.reportValidity();
    elements.newCategory.setCustomValidity("");
    return;
  }

  state.categories.push(category);
  saveCategories();
  renderCategories();
  elements.category.value = category;
  closeModal();
}

function saveBudgetValue() {
  const value = Number(elements.budgetLimit.value);

  if (!Number.isFinite(value) || value <= 0) {
    state.budget = 0;
    saveBudget();
    renderBudget();
    return;
  }

  state.budget = value;
  saveBudget();
  renderBudget();
}

function toggleTheme() {
  const isDark = document.body.classList.toggle("dark");
  localStorage.setItem(THEME_KEY, isDark ? "dark" : "light");
  updateThemeButton();
}

function loadTheme() {
  const savedTheme = localStorage.getItem(THEME_KEY);
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;

  if (savedTheme === "dark" || (!savedTheme && prefersDark)) {
    document.body.classList.add("dark");
  }

  updateThemeButton();
}

function updateThemeButton() {
  const isDark = document.body.classList.contains("dark");
  elements.themeToggle.textContent = isDark ? "☀️" : "🌙";
  elements.themeToggle.setAttribute("aria-label", isDark ? "Gunakan mode terang" : "Gunakan mode gelap");
  elements.themeToggle.title = isDark ? "Gunakan mode terang" : "Gunakan mode gelap";
}

function exportData() {
  const payload = {
    exportedAt: new Date().toISOString(),
    budget: state.budget,
    categories: state.categories,
    transactions: state.transactions
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");

  anchor.href = url;
  anchor.download = `expense-tracker-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function clearAllData() {
  if (!state.transactions.length) return;

  if (!window.confirm("Hapus semua transaksi? Data yang sudah dihapus tidak dapat dikembalikan.")) return;

  state.transactions = [];
  saveTransactions();
  render();
}

elements.form.addEventListener("submit", addTransaction);
elements.sortSelect.addEventListener("change", renderTransactions);
elements.themeToggle.addEventListener("click", toggleTheme);
elements.addCategoryButton.addEventListener("click", openModal);
elements.categoryForm.addEventListener("submit", addCategory);
elements.saveBudgetButton.addEventListener("click", saveBudgetValue);
elements.exportButton.addEventListener("click", exportData);
elements.clearButton.addEventListener("click", clearAllData);

elements.transactionList.addEventListener("click", event => {
  const button = event.target.closest("[data-delete-id]");
  if (button) deleteTransaction(button.dataset.deleteId);
});

elements.modal.addEventListener("click", event => {
  if (event.target.matches("[data-close-modal]")) closeModal();
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !elements.modal.classList.contains("hidden")) {
    closeModal();
  }
});

loadTheme();
setToday();
render();

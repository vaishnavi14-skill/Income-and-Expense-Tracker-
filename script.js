const form = document.getElementById("transactionForm");
const description = document.getElementById("description");
const amount = document.getElementById("amount");
const type = document.getElementById("type");
const category = document.getElementById("category");
const date = document.getElementById("date");
const transactionList = document.getElementById("transactionList");
const errorMessage = document.getElementById("errorMessage");
const totalIncome = document.getElementById("totalIncome");
const totalExpense = document.getElementById("totalExpense");
const balance = document.getElementById("balance");
const searchInput = document.getElementById("searchInput");
const filterType = document.getElementById("filterType");
const submitBtn = document.getElementById("submitBtn");
let transactions = JSON.parse(
    localStorage.getItem("finoraTransactions") || "[]"
);
let editId = null;
date.value = new Date().toISOString().split("T")[0];
const formatMoney = value =>
    "₹" + value.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
function saveTransactions() {
    localStorage.setItem(
        "finoraTransactions",
        JSON.stringify(transactions)
    );
}
function updateSummary() {
    const income = transactions
        .filter(item => item.type === "income")
        .reduce((sum, item) => sum + item.amount, 0);
    const expense = transactions
        .filter(item => item.type === "expense")
        .reduce((sum, item) => sum + item.amount, 0);
    totalIncome.textContent = formatMoney(income);
    totalExpense.textContent = formatMoney(expense);
    balance.textContent = formatMoney(income - expense);
}
function displayTransactions() {
    const search = searchInput.value.toLowerCase();
    const selectedType = filterType.value;
    const filtered = transactions.filter(item => {
        const matchesSearch =
            item.description.toLowerCase().includes(search) ||
            item.category.toLowerCase().includes(search);
        const matchesType =
            selectedType === "all" ||
            item.type === selectedType;
        return matchesSearch && matchesType;
    });
    transactionList.innerHTML = "";
    if (filtered.length === 0) {
        transactionList.innerHTML = `
            <div class="empty-state">
                <span>✧</span>
                <h3>No transactions found!</h3>
                <p>Add a transaction to see your records here.</p>
            </div>
        `;
        return;
    }
    filtered.sort((a, b) =>
        b.date.localeCompare(a.date) || b.id - a.id
    );
    filtered.forEach(item => {
        const transaction = document.createElement("div");
        transaction.className = "transaction-item";
        const sign = item.type === "income" ? "+" : "-";
        const amountClass =
            item.type === "income"
                ? "amount-income"
                : "amount-expense";
        transaction.innerHTML = `
            <div class="transaction-info">
                <h3>${escapeHTML(item.description)}</h3>
                <p>${escapeHTML(item.category)} • ${escapeHTML(item.date)}</p>
            </div>
            <div class="transaction-right">
                <span class="${amountClass}">
                    ${sign}${formatMoney(item.amount)}
                </span>
                <button class="action-btn"
                    data-action="edit" data-id="${item.id}">
                    Edit
                </button>
                <button class="action-btn delete-btn"
                    data-action="delete" data-id="${item.id}">
                    Delete
                </button>
            </div>
        `;
        transactionList.appendChild(transaction);
    });
}
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}
form.addEventListener("submit", function(event) {
    event.preventDefault();
    const desc = description.value.trim();
    const money = Number(amount.value);
    const transactionType = type.value;
    const transactionCategory = category.value;
    const transactionDate = date.value;
    if (!desc || !amount.value.trim() ||
        !transactionType || !transactionCategory ||
        !transactionDate) {

        errorMessage.textContent = "Please fill in all fields.";
        return;
    }
    if (!Number.isFinite(money) || money <= 0) {
        errorMessage.textContent =
            "Amount must be a positive number.";
        return;
    }
    if (money > 1000000000000) {
        errorMessage.textContent = "Please enter a smaller amount.";
        return;
    }
    if (transactionDate > new Date().toISOString().split("T")[0]) {
        errorMessage.textContent = "Future dates are not allowed.";
        return;
    }
    errorMessage.textContent = "";
    const transactionData = {
        id: editId || Date.now(),
        description: desc,
        amount: money,
        type: transactionType,
        category: transactionCategory,
        date: transactionDate
    };
    if (editId !== null) {
        transactions = transactions.map(item =>
            item.id === editId ? transactionData : item
        );
        editId = null;
        submitBtn.textContent = "+ Add Transaction";
    } else {
        transactions.push(transactionData);
    }
    saveTransactions();
    updateSummary();
    displayTransactions();
    form.reset();
    date.value = new Date().toISOString().split("T")[0];
    updateCategoryChart();
});
transactionList.addEventListener("click", function(event) {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const id = Number(button.dataset.id);
    if (button.dataset.action === "delete") {
        transactions = transactions.filter(item => item.id !== id);
        if (editId === id) {
            editId = null;
            form.reset();
            date.value = new Date().toISOString().split("T")[0];
            submitBtn.textContent = "+ Add Transaction";
        }
    } else if (button.dataset.action === "edit") {
        const item = transactions.find(item => item.id === id);
        if (!item) return;
        description.value = item.description;
        amount.value = item.amount;
        type.value = item.type;
        category.value = item.category;
        date.value = item.date;
        editId = id;
        submitBtn.textContent = "Update Transaction";
        document.getElementById("addTransaction")
            .scrollIntoView({ behavior: "smooth" });
    }
    saveTransactions();
    updateSummary();
    displayTransactions();
    updateCategoryChart();
});
searchInput.addEventListener("input", displayTransactions);
filterType.addEventListener("change", displayTransactions);
document.getElementById("resetBtn").addEventListener("click", () => {
    editId = null;
    errorMessage.textContent = "";
    submitBtn.textContent = "+ Add Transaction";
    setTimeout(() => {
        date.value = new Date().toISOString().split("T")[0];
    }, 0);

});
function updateCategoryChart() {
    const expenses = transactions.filter(
        item => item.type === "expense"
    );
    const categoryTotals = {};
    expenses.forEach(item => {
        categoryTotals[item.category] =
            (categoryTotals[item.category] || 0) + item.amount;

    });
    const chart = document.getElementById("categoryChart");
    chart.innerHTML = "";
    const entries = Object.entries(categoryTotals)
        .sort((a, b) => b[1] - a[1]);
    if (entries.length === 0) {
        chart.innerHTML = "<p>No category data available yet.</p>";
        return;
    }
    const highest = Math.max(...entries.map(item => item[1]));
    entries.forEach(([name, value]) => {

        const percentage = (value / highest) * 100;

        const row = document.createElement("div");

        row.innerHTML = `
            <div class="category-heading">
                <span>${escapeHTML(name)}</span>
                <strong>${formatMoney(value)}</strong>
            </div>

            <div class="bar-track">
                <div class="bar-fill"
                    style="width: ${percentage}%">
                </div>
            </div>
        `;

        chart.appendChild(row);
    });
}
const themeToggle = document.getElementById("themeToggle");
themeToggle.addEventListener("click", () => {
    document.body.classList.toggle("dark");
    const darkMode = document.body.classList.contains("dark");
    themeToggle.textContent =
        darkMode ? "☀ Light Mode" : "☾ Dark Mode";
    localStorage.setItem("finoraTheme", darkMode ? "dark" : "light");
});
if (localStorage.getItem("finoraTheme") === "dark") {
    document.body.classList.add("dark");
    themeToggle.textContent = "☀ Light Mode";
}
document.getElementById("exportBtn").addEventListener("click", () => {
    if (transactions.length === 0) {
        alert("No transactions available to export!");
        return;
    }
    const headers = [
        "Description", "Amount", "Type", "Category", "Date"
    ];
    const rows = transactions.map(item => [
        item.description,
        item.amount,
        item.type,
        item.category,
        item.date
    ]);
    const csv = [headers, ...rows]
        .map(row =>
            row.map(value =>
                '"' + String(value).replace(/"/g, '""') + '"'
            ).join(",")
        )
        .join("\n");
    const blob = new Blob(
        ["\uFEFF" + csv],
        { type: "text/csv;charset=utf-8;" }
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "FINORA_Transactions.csv";
    link.click();
    URL.revokeObjectURL(url);
});
updateSummary();
displayTransactions();
updateCategoryChart();

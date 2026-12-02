/**
 * MessMate - Smart Hostel Mess Management System
 * Main Controller & View Router (API-Backed)
 */

document.addEventListener("DOMContentLoaded", () => {
  initApp();
});

const state = {
  selectedLoginRole: "student",
  activeTab: "today-meal",
  adminActiveTab: "admin-analytics",
  selectedDay: getCurrentDayName(),
  pendingRequests: 0
};

function getCurrentDayName() {
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return days[new Date().getDay()];
}

function getDayNameFromDate(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return days[dt.getUTCDay()];
}

function setLoading(isLoading) {
  state.pendingRequests = Math.max(0, state.pendingRequests + (isLoading ? 1 : -1));
  const indicator = document.getElementById("globalLoadingIndicator");
  if (!indicator) return;
  if (state.pendingRequests > 0) {
    indicator.classList.remove("hidden");
    indicator.classList.add("flex");
  } else {
    indicator.classList.add("hidden");
    indicator.classList.remove("flex");
  }
}

async function initApp() {
  setupNavigation();
  setDefaultDayPill();
  setLoading(true);
  try {
    await window.messStore.loadMeta();
    updateHeaderMeta();
    const user = await window.messStore.restoreSession();
    if (user) {
      await window.messStore.loadDashboardData();
    }
    renderAuthView();
  } catch (err) {
    showToast(err.message || "Failed to initialize application.", "error");
  } finally {
    setLoading(false);
  }

  setInterval(updateLiveMealStatus, 30000);
}

function setDefaultDayPill() {
  document.querySelectorAll("[data-day-pill]").forEach((p) => {
    if (p.getAttribute("data-day-pill") === state.selectedDay) {
      p.classList.add("active-day-pill");
    } else {
      p.classList.remove("active-day-pill");
    }
  });
}

function updateHeaderMeta() {
  const metaEl = document.getElementById("headerHostelMeta");
  if (!metaEl) return;
  const info = window.messStore.getHostelInfo();
  const countText = info.totalStudents > 0 ? ` • ${info.totalStudents} Students` : "";
  metaEl.innerText = `${info.name || "Hostel-6"}${countText}`;
}

// Global Toast Notification Helper (XSS-safe)
function showToast(message, type = "success") {
  const container = document.getElementById("toastContainer");
  if (!container) return;

  const toast = document.createElement("div");
  const bgColors = {
    success: "bg-emerald-600 text-white",
    info: "bg-blue-600 text-white",
    warning: "bg-amber-600 text-white",
    error: "bg-rose-600 text-white"
  };

  const icon = type === "success" ? "✓" : type === "warning" ? "⚠" : type === "error" ? "✕" : "ℹ";
  toast.className = `flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg font-medium text-sm transform transition-all duration-300 translate-y-2 opacity-0 ${bgColors[type] || bgColors.success}`;

  const iconSpan = document.createElement("span");
  iconSpan.textContent = icon;
  const msgSpan = document.createElement("span");
  msgSpan.textContent = message;

  toast.appendChild(iconSpan);
  toast.appendChild(msgSpan);

  container.appendChild(toast);
  requestAnimationFrame(() => {
    toast.classList.remove("translate-y-2", "opacity-0");
  });

  setTimeout(() => {
    toast.classList.add("opacity-0", "translate-y-2");
    setTimeout(() => toast.remove(), 350);
  }, 3500);
}

// -------------------------------------------------------------
// 1. AUTHENTICATION & LOGIN WORKFLOW
// -------------------------------------------------------------

window.switchLoginRole = function (role) {
  state.selectedLoginRole = role;

  const tabStudent = document.getElementById("loginTabStudent");
  const tabAdmin = document.getElementById("loginTabAdmin");
  const usernameLabel = document.getElementById("loginUsernameLabel");
  const submitBtn = document.getElementById("loginSubmitBtn");
  const usernameInput = document.getElementById("loginUsername");
  const errorBox = document.getElementById("loginErrorBox");

  if (errorBox) errorBox.classList.add("hidden");

  if (role === "student") {
    tabStudent.className = "py-2.5 rounded-xl bg-white text-emerald-700 shadow-sm transition";
    tabAdmin.className = "py-2.5 rounded-xl text-slate-600 hover:text-slate-900 transition";
    usernameLabel.innerText = "Student Username / Roll No";
    usernameInput.placeholder = "e.g. disha or CS21B042";
    submitBtn.innerText = "Sign In as Student";
    submitBtn.className = "w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md shadow-emerald-600/20 transition disabled:opacity-60";
  } else {
    tabAdmin.className = "py-2.5 rounded-xl bg-white text-blue-700 shadow-sm transition";
    tabStudent.className = "py-2.5 rounded-xl text-slate-600 hover:text-slate-900 transition";
    usernameLabel.innerText = "Warden / Admin Username";
    usernameInput.placeholder = "e.g. warden";
    submitBtn.innerText = "Sign In as Mess Warden";
    submitBtn.className = "w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md shadow-blue-600/20 transition disabled:opacity-60";
  }
};

window.handleLoginSubmit = async function (event) {
  event.preventDefault();
  const username = document.getElementById("loginUsername").value.trim();
  const password = document.getElementById("loginPassword").value;
  const role = state.selectedLoginRole;
  const submitBtn = document.getElementById("loginSubmitBtn");
  const errorBox = document.getElementById("loginErrorBox");

  if (!username || !password) {
    showToast("Please enter both username and password.", "warning");
    return;
  }

  if (errorBox) errorBox.classList.add("hidden");
  submitBtn.disabled = true;
  setLoading(true);

  try {
    const user = await window.messStore.login(username, password, role);
    await window.messStore.loadDashboardData();
    updateHeaderMeta();
    document.getElementById("loginForm").reset();
    showToast(`Welcome back, ${user.name}!`, "success");
    renderAuthView();
  } catch (err) {
    if (errorBox) {
      errorBox.textContent = err.message || "Invalid credentials.";
      errorBox.classList.remove("hidden");
    }
    showToast(err.message || "Sign in failed.", "error");
  } finally {
    submitBtn.disabled = false;
    setLoading(false);
  }
};

window.handleLogout = async function () {
  setLoading(true);
  try {
    await window.messStore.logout();
    showToast("You have been signed out.", "info");
    renderAuthView();
  } finally {
    setLoading(false);
  }
};

// -------------------------------------------------------------
// 2. VIEW ROUTING & AUTH CHECK
// -------------------------------------------------------------

function renderAuthView() {
  const sessionUser = window.messStore.getSessionUser();
  updateHeaderMeta();

  const loginView = document.getElementById("loginViewContainer");
  const studentView = document.getElementById("studentViewContainer");
  const adminView = document.getElementById("adminViewContainer");
  const headerControls = document.getElementById("headerAuthControls");
  const headerUserName = document.getElementById("headerUserName");
  const headerRoleBadge = document.getElementById("headerUserRoleBadge");

  if (!sessionUser) {
    loginView.classList.remove("hidden");
    studentView.classList.add("hidden");
    adminView.classList.add("hidden");
    headerControls.classList.add("hidden");
    return;
  }

  loginView.classList.add("hidden");
  headerControls.classList.remove("hidden");
  headerUserName.innerText = sessionUser.name;

  if (sessionUser.role === "student") {
    headerRoleBadge.innerText = `Student (${sessionUser.room || "N/A"})`;
    headerRoleBadge.className = "text-[10px] px-1.5 py-0.5 rounded font-semibold bg-emerald-100 text-emerald-800";

    studentView.classList.remove("hidden");
    adminView.classList.add("hidden");

    renderStudentSections();
    updateStudentTabUI();
  } else {
    headerRoleBadge.innerText = "Mess Warden / Admin";
    headerRoleBadge.className = "text-[10px] px-1.5 py-0.5 rounded font-semibold bg-blue-100 text-blue-800";

    studentView.classList.add("hidden");
    adminView.classList.remove("hidden");

    renderAdminSections();
    updateAdminTabUI();
  }

  updateLiveMealStatus();
}

function setupNavigation() {
  document.querySelectorAll("[data-student-tab]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      state.activeTab = e.currentTarget.getAttribute("data-student-tab");
      updateStudentTabUI();
    });
  });

  document.querySelectorAll("[data-admin-tab]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      state.adminActiveTab = e.currentTarget.getAttribute("data-admin-tab");
      updateAdminTabUI();
    });
  });

  document.querySelectorAll("[data-day-pill]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      state.selectedDay = e.currentTarget.getAttribute("data-day-pill");
      document.querySelectorAll("[data-day-pill]").forEach((p) => p.classList.remove("active-day-pill"));
      e.currentTarget.classList.add("active-day-pill");
      renderWeeklyMenu();
    });
  });
}

function updateStudentTabUI() {
  document.querySelectorAll("[data-student-tab]").forEach((btn) => {
    const tab = btn.getAttribute("data-student-tab");
    if (tab === state.activeTab) {
      btn.className = "flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-500 text-white font-medium text-sm shadow-sm transition whitespace-nowrap";
    } else {
      btn.className = "flex items-center gap-2 px-3.5 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-medium text-sm transition whitespace-nowrap";
    }
  });

  const tabContents = {
    "today-meal": "studentTodayMealSection",
    "weekly-schedule": "studentWeeklyScheduleSection",
    "rate-meals": "studentRateMealSection",
    "polls": "studentPollsSection",
    "feedback": "studentFeedbackSection"
  };

  Object.entries(tabContents).forEach(([tabKey, elId]) => {
    const el = document.getElementById(elId);
    if (el) {
      el.classList.toggle("hidden", tabKey !== state.activeTab);
    }
  });
}

function updateAdminTabUI() {
  document.querySelectorAll("[data-admin-tab]").forEach((btn) => {
    const tab = btn.getAttribute("data-admin-tab");
    if (tab === state.adminActiveTab) {
      btn.className = "flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-600 text-white font-medium text-sm shadow-sm transition whitespace-nowrap";
    } else {
      btn.className = "flex items-center gap-2 px-3.5 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-medium text-sm transition whitespace-nowrap";
    }
  });

  const tabContents = {
    "admin-analytics": "adminAnalyticsSection",
    "admin-menu-editor": "adminMenuEditorSection",
    "admin-polls-mgr": "adminPollsMgrSection",
    "admin-feedback-desk": "adminFeedbackDeskSection",
    "admin-students": "adminStudentsSection"
  };

  Object.entries(tabContents).forEach(([tabKey, elId]) => {
    const el = document.getElementById(elId);
    if (el) {
      const active = tabKey === state.adminActiveTab;
      el.classList.toggle("hidden", !active);
      if (active && tabKey === "admin-analytics") {
        setTimeout(() => {
          window.messAnalytics.initCharts();
        }, 50);
      }
    }
  });
}

// -------------------------------------------------------------
// 3. STUDENT PORTAL RENDERING
// -------------------------------------------------------------

function renderStudentSections() {
  renderTodayLiveHero();
  renderWeeklyMenu();
  renderRateMealSection();
  renderStudentPolls();
  renderStudentFeedback();
}

function renderTodayLiveHero() {
  const container = document.getElementById("todayMealSlotsContainer");
  const dateInput = document.getElementById("attendanceDateInput");
  if (!container) return;

  const esc = window.MessHelpers.escapeHtml;
  const todayStr = getLocalDateString();
  const targetDate = window.messStore.getAttendanceDate() || todayStr;

  if (dateInput) {
    dateInput.min = todayStr;
    dateInput.value = targetDate;
  }

  const dayName = getDayNameFromDate(targetDate);
  const dayMenu = window.messStore.getDayMenu(dayName);
  if (!dayMenu) {
    container.innerHTML = `<div class="col-span-full p-4 rounded-xl bg-slate-100 text-xs text-slate-500">Menu data unavailable for ${esc(dayName)}.</div>`;
    return;
  }

  const timings = window.messStore.getTimings();
  const mealSlots = [
    { key: "breakfast", title: "Breakfast", icon: "🍳", time: timings.breakfast?.window || "08:30 AM - 10:00 AM", data: dayMenu.breakfast || { items: [] } },
    { key: "lunch", title: "Lunch", icon: "🍲", time: timings.lunch?.window || "12:30 PM - 02:00 PM", data: dayMenu.lunch || { items: [] } },
    { key: "snacks", title: "Evening Snacks", icon: "☕", time: timings.snacks?.window || "05:30 PM - 06:30 PM", data: dayMenu.snacks || { items: [] } },
    { key: "dinner", title: "Dinner", icon: "🍛", time: timings.dinner?.window || "07:45 PM - 09:30 PM", data: dayMenu.dinner || { items: [] } }
  ];

  container.innerHTML = mealSlots
    .map((slot) => {
      const isOptedOut = window.messStore.isMealOptedOut(slot.key);

      return `
        <div class="relative bg-white rounded-2xl p-5 border ${
          isOptedOut ? "border-rose-200/80 bg-rose-50/20" : "border-slate-200/80"
        } shadow-sm hover:shadow-md transition flex flex-col justify-between">
          <div>
            <div class="flex items-center justify-between mb-3">
              <div class="flex items-center gap-2.5">
                <span class="text-2xl">${slot.icon}</span>
                <div>
                  <h3 class="font-bold text-base text-slate-800">${slot.title}</h3>
                  <span class="text-xs text-slate-500 font-medium">${esc(slot.time)}</span>
                </div>
              </div>
              ${
                slot.data.specialTag
                  ? `<span class="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">${esc(slot.data.specialTag)}</span>`
                  : ""
              }
            </div>

            <ul class="space-y-1.5 my-3 text-sm text-slate-700">
              ${(slot.data.items || [])
                .map(
                  (item) => `
                <li class="flex items-start gap-2">
                  <span class="text-emerald-500 text-xs mt-1">●</span>
                  <span>${esc(item)}</span>
                </li>
              `
                )
                .join("")}
            </ul>
          </div>

          <div class="mt-4 pt-3 border-t border-slate-100">
            <div class="flex items-center justify-between">
              <div class="flex flex-col">
                <span class="text-xs font-semibold ${isOptedOut ? "text-rose-600" : "text-emerald-600"}">
                  ${isOptedOut ? "✕ Skipping Meal" : "✓ Attending"}
                </span>
                <span class="text-[10px] text-slate-400">Eating outside? Skip this meal</span>
              </div>
              <button
                onclick="handleToggleAttendance('${esc(targetDate)}', '${slot.key}', ${!isOptedOut})"
                class="px-3 py-1.5 rounded-xl font-medium text-xs transition ${
                  isOptedOut
                    ? "bg-emerald-600 text-white hover:bg-emerald-700"
                    : "bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100"
                }">
                ${isOptedOut ? "I Will Eat" : "Skip Meal"}
              </button>
            </div>
          </div>
        </div>
      `;
    })
    .join("");
}

window.handleAttendanceDateChange = async function (dateStr) {
  if (!dateStr) return;
  setLoading(true);
  try {
    await window.messStore.loadAttendanceForDate(dateStr);
    renderTodayLiveHero();
  } catch (err) {
    showToast(err.message || "Failed to load attendance for selected date.", "error");
  } finally {
    setLoading(false);
  }
};

window.handleToggleAttendance = async function (dateStr, mealType, shouldOptOut) {
  setLoading(true);
  try {
    await window.messStore.toggleMealAttendance(dateStr, mealType, shouldOptOut);
    showToast(
      shouldOptOut
        ? `Marked as skipping ${mealType} on ${dateStr}.`
        : `Marked as attending ${mealType} on ${dateStr}. Enjoy your meal!`,
      shouldOptOut ? "warning" : "success"
    );
    renderTodayLiveHero();
  } catch (err) {
    showToast(err.message || "Could not update meal attendance.", "error");
  } finally {
    setLoading(false);
  }
};

function updateLiveMealStatus() {
  const banner = document.getElementById("currentActiveMealBanner");
  if (!banner) return;

  const now = new Date();
  const timeInMinutes = now.getHours() * 60 + now.getMinutes();

  let activeMeal = null;
  let nextMeal = null;

  if (timeInMinutes >= 510 && timeInMinutes < 600) {
    activeMeal = { name: "Breakfast", closes: "10:00 AM" };
  } else if (timeInMinutes >= 750 && timeInMinutes < 840) {
    activeMeal = { name: "Lunch", closes: "02:00 PM" };
  } else if (timeInMinutes >= 1050 && timeInMinutes < 1110) {
    activeMeal = { name: "Evening Snacks", closes: "06:30 PM" };
  } else if (timeInMinutes >= 1185 && timeInMinutes < 1290) {
    activeMeal = { name: "Dinner", closes: "09:30 PM" };
  }

  if (timeInMinutes < 510) {
    nextMeal = { name: "Breakfast", opens: "08:30 AM" };
  } else if (timeInMinutes < 750) {
    nextMeal = { name: "Lunch", opens: "12:30 PM" };
  } else if (timeInMinutes < 1050) {
    nextMeal = { name: "Evening Snacks", opens: "05:30 PM" };
  } else if (timeInMinutes < 1185) {
    nextMeal = { name: "Dinner", opens: "07:45 PM" };
  } else {
    nextMeal = { name: "Tomorrow's Breakfast", opens: "08:30 AM" };
  }

  const esc = window.MessHelpers.escapeHtml;
  const hostelName = esc(window.messStore.getHostelInfo().name || "Hostel-6");

  if (activeMeal) {
    banner.innerHTML = `
      <div class="flex items-center gap-3">
        <span class="relative flex h-3 w-3">
          <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span class="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
        </span>
        <span class="font-bold text-emerald-800">
          ${activeMeal.name} is currently LIVE in ${hostelName} Dining Hall!
        </span>
      </div>
      <span class="text-xs text-emerald-700 font-medium bg-emerald-100 px-2.5 py-1 rounded-full border border-emerald-200">
        Closes at ${activeMeal.closes}
      </span>
    `;
    banner.className = "mb-6 flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200/80";
  } else {
    banner.innerHTML = `
      <div class="flex items-center gap-2 text-slate-700 text-sm">
        <span>🕒</span>
        <span>Next meal: <strong>${nextMeal.name}</strong></span>
      </div>
      <span class="text-xs text-slate-600 font-medium bg-slate-100 px-2.5 py-1 rounded-full border border-slate-200">
        Doors open at ${nextMeal.opens}
      </span>
    `;
    banner.className = "mb-6 flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200";
  }
}

function renderWeeklyMenu() {
  const container = document.getElementById("weeklyMenuCardsContainer");
  if (!container) return;

  const esc = window.MessHelpers.escapeHtml;
  const dayMenu = window.messStore.getDayMenu(state.selectedDay);
  if (!dayMenu) {
    container.innerHTML = `<div class="col-span-full p-4 rounded-xl bg-slate-100 text-xs text-slate-500">Menu data unavailable.</div>`;
    return;
  }

  const timings = window.messStore.getTimings();
  const mealSlots = [
    { key: "breakfast", title: "Breakfast", icon: "🍳", time: timings.breakfast?.window || "08:30 AM - 10:00 AM", data: dayMenu.breakfast || { items: [] } },
    { key: "lunch", title: "Lunch", icon: "🍲", time: timings.lunch?.window || "12:30 PM - 02:00 PM", data: dayMenu.lunch || { items: [] } },
    { key: "snacks", title: "Snacks", icon: "☕", time: timings.snacks?.window || "05:30 PM - 06:30 PM", data: dayMenu.snacks || { items: [] } },
    { key: "dinner", title: "Dinner", icon: "🍛", time: timings.dinner?.window || "07:45 PM - 09:30 PM", data: dayMenu.dinner || { items: [] } }
  ];

  container.innerHTML = mealSlots
    .map(
      (slot) => `
    <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between">
      <div>
        <div class="flex items-center justify-between mb-3">
          <div class="flex items-center gap-2">
            <span class="text-2xl">${slot.icon}</span>
            <div>
              <h4 class="font-bold text-slate-800">${slot.title}</h4>
              <span class="text-xs text-slate-500">${esc(slot.time)}</span>
            </div>
          </div>
          <span class="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
            ${esc(slot.data.specialTag || "Regular")}
          </span>
        </div>

        <ul class="space-y-1.5 my-3 text-sm text-slate-700">
          ${(slot.data.items || [])
            .map(
              (it) => `
            <li class="flex items-start gap-2">
              <span class="text-emerald-500 text-xs mt-1">✔</span>
              <span>${esc(it)}</span>
            </li>
          `
            )
            .join("")}
        </ul>
      </div>
    </div>
  `
    )
    .join("");
}

function renderRateMealSection() {
  const esc = window.MessHelpers.escapeHtml;
  const mealSelect = document.getElementById("ratingMealType");

  if (mealSelect) {
    const todayMenu = window.messStore.getDayMenu(getCurrentDayName());
    const mealOptions = [
      { value: "breakfast", label: "Breakfast" },
      { value: "lunch", label: "Lunch" },
      { value: "snacks", label: "Evening Snacks" },
      { value: "dinner", label: "Dinner" }
    ];

    const previousValue = mealSelect.value || "lunch";

    mealSelect.innerHTML = mealOptions
      .map((meal) => {
        const items = todayMenu?.[meal.value]?.items || [];
        const dishes = items.length ? ` (${items.slice(0, 3).join(", ")})` : "";
        return `<option value="${meal.value}">${esc(meal.label + dishes)}</option>`;
      })
      .join("");

    mealSelect.value = previousValue;
  }

  const historyContainer = document.getElementById("ratingHistoryList");
  if (!historyContainer) return;

  const ratings = window.messStore.getRatings() || [];
  if (ratings.length === 0) {
    historyContainer.innerHTML = `
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500">
        No ratings submitted in the past 48 hours yet. Be the first to review today's meal!
      </div>
    `;
    return;
  }

  historyContainer.innerHTML = ratings
    .map(
      (r) => `
    <div class="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
      <div class="flex items-center justify-between mb-2">
        <div>
          <span class="text-xs font-semibold uppercase tracking-wider text-emerald-600">${esc(r.mealType)}</span>
          <h4 class="font-bold text-sm text-slate-800">${esc(r.dishSummary)}</h4>
          <span class="text-xs text-slate-400">${esc(r.date)} • by ${esc(r.studentName)}</span>
        </div>
        <div class="flex items-center gap-1 bg-amber-50 text-amber-600 font-bold px-2.5 py-1 rounded-lg border border-amber-200">
          <span>★</span>
          <span>${Number(r.average).toFixed(2)}</span>
        </div>
      </div>
      <div class="grid grid-cols-4 gap-2 text-center text-xs py-2 bg-slate-50 rounded-lg my-2">
        <div>Taste: <strong>${Number(r.scores.taste)}</strong></div>
        <div>Hygiene: <strong>${Number(r.scores.hygiene)}</strong></div>
        <div>Quantity: <strong>${Number(r.scores.quantity)}</strong></div>
        <div>Service: <strong>${Number(r.scores.service)}</strong></div>
      </div>
      ${r.comment ? `<p class="text-xs text-slate-600 italic mt-2">"${esc(r.comment)}"</p>` : ""}
    </div>
  `
    )
    .join("");
}

window.submitMealRatingForm = async function (event) {
  event.preventDefault();
  const mealType = document.getElementById("ratingMealType").value;
  const taste = parseFloat(document.getElementById("scoreTaste").value);
  const hygiene = parseFloat(document.getElementById("scoreHygiene").value);
  const quantity = parseFloat(document.getElementById("scoreQuantity").value);
  const service = parseFloat(document.getElementById("scoreService").value);
  const comment = document.getElementById("ratingComment").value.trim();

  const todayMenu = window.messStore.getDayMenu(getCurrentDayName());
  const dishSummary =
    todayMenu && todayMenu[mealType] && todayMenu[mealType].items.length > 0
      ? todayMenu[mealType].items.slice(0, 3).join(", ")
      : "Hostel Meal";

  setLoading(true);
  try {
    await window.messStore.addRating({
      date: getLocalDateString(),
      mealType,
      dishSummary,
      scores: { taste, hygiene, quantity, service },
      comment
    });
    showToast("Meal rating submitted! Thank you.", "success");
    document.getElementById("mealRatingForm").reset();
    renderRateMealSection();
  } catch (err) {
    showToast(err.message || "Could not submit meal rating.", "error");
  } finally {
    setLoading(false);
  }
};

function renderStudentPolls() {
  const container = document.getElementById("studentPollsContainer");
  if (!container) return;

  const esc = window.MessHelpers.escapeHtml;
  const polls = window.messStore.getPolls() || [];

  if (polls.length === 0) {
    container.innerHTML = `<div class="col-span-full p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500">No polls available yet.</div>`;
    return;
  }

  container.innerHTML = polls
    .map((poll) => {
      const isClosed = poll.status === "closed" || poll.isExpired || !poll.isActive;
      const studentVote = poll.userVoteOptionId || null;
      const hasVoted = Boolean(studentVote);

      return `
      <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between">
        <div>
          <div class="flex items-center justify-between gap-2 mb-2">
            <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold ${
              isClosed ? "bg-slate-100 text-slate-600" : "bg-emerald-100 text-emerald-800"
            }">
              ${isClosed ? "Closed" : "Active Poll"}
            </span>
            <span class="text-xs text-slate-400">Total votes: <strong>${Number(poll.totalVotes)}</strong></span>
          </div>

          <h3 class="font-bold text-base text-slate-800">${esc(poll.title)}</h3>
          <p class="text-xs text-slate-500 mt-1 mb-4">${esc(poll.description)}</p>

          <div class="space-y-3">
            ${(poll.options || [])
              .map((opt) => {
                const pct = poll.totalVotes > 0 ? Math.round((opt.votes / poll.totalVotes) * 100) : 0;
                const isSelected = studentVote === opt.id;
                const canVote = !isClosed && !hasVoted;

                return `
                <div
                  class="relative overflow-hidden rounded-xl border ${
                    isSelected ? "border-emerald-500 bg-emerald-50/30" : "border-slate-200"
                  } p-3 ${canVote ? "cursor-pointer hover:border-emerald-400" : "cursor-not-allowed"} transition"
                  ${canVote ? `onclick="handleVote('${esc(poll.id)}', '${esc(opt.id)}')"` : ""}
                >
                  <div
                    class="absolute inset-y-0 left-0 ${isSelected ? "bg-emerald-100" : "bg-slate-100"} transition-all duration-500"
                    style="width: ${pct}%"
                  ></div>

                  <div class="relative flex items-center justify-between z-10 text-xs">
                    <div class="flex items-center gap-2">
                      <span class="w-4 h-4 rounded-full border flex items-center justify-center ${
                        isSelected
                          ? "border-emerald-600 bg-emerald-600 text-white font-bold text-[9px]"
                          : "border-slate-400"
                      }">
                        ${isSelected ? "✓" : ""}
                      </span>
                      <span class="font-medium text-slate-800">${esc(opt.text)}</span>
                    </div>
                    <span class="font-bold text-slate-700 ml-2">${pct}% (${Number(opt.votes)})</span>
                  </div>
                </div>
              `;
              })
              .join("")}
          </div>

          <p class="text-xs mt-4 font-medium ${
            hasVoted ? "text-emerald-700" : isClosed ? "text-slate-500" : "text-blue-600"
          }">
            ${
              hasVoted
                ? "✓ You have already voted in this poll."
                : isClosed
                ? "This poll is closed."
                : "Select an option to cast your vote."
            }
          </p>
        </div>

        <div class="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
          <span>By ${esc(poll.createdBy)}</span>
          <span>Expires: ${new Date(poll.expiresAt).toLocaleDateString()}</span>
        </div>
      </div>
    `;
    })
    .join("");
}

window.handleVote = async function (pollId, optionId) {
  setLoading(true);
  try {
    await window.messStore.voteInPoll(pollId, optionId);
    showToast("Vote recorded successfully!", "success");
    renderStudentPolls();
  } catch (err) {
    showToast(err.message || "Could not record vote.", "warning");
  } finally {
    setLoading(false);
  }
};

window.submitStudentFeedbackForm = async function (event) {
  event.preventDefault();
  const category = document.getElementById("feedbackCategory").value;
  const priority = document.getElementById("feedbackPriority").value;
  const subject = document.getElementById("feedbackSubject").value.trim();
  const message = document.getElementById("feedbackMessage").value.trim();

  if (subject.length < 3 || message.length < 5) {
    showToast("Please provide a clear subject and description.", "warning");
    return;
  }

  setLoading(true);
  try {
    await window.messStore.addFeedback({ category, priority, subject, message });
    showToast("Grievance ticket created for Warden.", "success");
    document.getElementById("studentFeedbackForm").reset();
    renderStudentFeedback();
  } catch (err) {
    showToast(err.message || "Failed to submit grievance.", "error");
  } finally {
    setLoading(false);
  }
};

function renderStudentFeedback() {
  const container = document.getElementById("studentFeedbackList");
  if (!container) return;

  const esc = window.MessHelpers.escapeHtml;
  const feedbacks = window.messStore.getFeedback() || [];

  if (feedbacks.length === 0) {
    container.innerHTML = `
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500">
        You have not submitted any grievances or suggestions yet.
      </div>
    `;
    return;
  }

  container.innerHTML = feedbacks
    .map(
      (item) => `
    <div class="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
      <div class="flex items-center justify-between gap-2 mb-1">
        <span class="text-xs font-mono font-bold text-slate-500">${esc(item.id)} • ${esc(item.category || "General")}</span>
        <span class="text-[11px] px-2 py-0.5 rounded-full font-semibold ${
          item.status === "Resolved"
            ? "bg-emerald-100 text-emerald-800"
            : item.status === "In Progress"
            ? "bg-amber-100 text-amber-800"
            : "bg-blue-100 text-blue-800"
        }">${esc(item.status)}</span>
      </div>
      <h4 class="font-bold text-sm text-slate-800">${esc(item.subject)}</h4>
      <p class="text-xs text-slate-600 mt-1">${esc(item.message)}</p>
      <div class="text-[11px] text-slate-400 mt-2">
        Room ${esc(item.room)} • Priority: ${esc(item.priority || "Medium")} • ${new Date(item.createdAt).toLocaleString()}
      </div>
      ${
        item.adminResponse
          ? `<div class="mt-2.5 p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
               <strong>Warden Response:</strong> ${esc(item.adminResponse)}
             </div>`
          : ""
      }
    </div>
  `
    )
    .join("");
}

// -------------------------------------------------------------
// 4. ADMIN & MESS WARDEN VIEW RENDERING
// -------------------------------------------------------------

function renderAdminSections() {
  renderAdminKPIs();
  renderAdminMenuEditor();
  renderAdminPollsDesk();
  renderAdminFeedbackDesk();
  renderAdminStudentsTable();
}

function renderAdminKPIs() {
  const analytics = window.messStore.getAnalytics();
  const feedback = window.messStore.getFeedback() || [];
  const polls = window.messStore.getPolls() || [];

  const satEl = document.getElementById("adminKpiSatisfaction");
  const satDeltaEl = document.getElementById("adminKpiSatisfactionDelta");
  const totalStudentsEl = document.getElementById("adminKpiTotalStudents");
  const pendingGrievancesEl = document.getElementById("adminKpiPendingFeedback");
  const activePollsEl = document.getElementById("adminKpiActivePolls");
  const totalVotesEl = document.getElementById("adminKpiTotalPollVotes");

  if (analytics) {
    if (satEl) {
      satEl.innerText = analytics.totalRatings > 0 ? `${Number(analytics.weeklySatisfactionRate).toFixed(2)} ★` : "-- ★";
    }
    if (satDeltaEl) {
      if (analytics.satisfactionDelta !== null && analytics.satisfactionDelta !== undefined) {
        const sign = analytics.satisfactionDelta >= 0 ? "↑ +" : "↓ ";
        satDeltaEl.innerText = `${sign}${analytics.satisfactionDelta} vs last week`;
        satDeltaEl.className = `text-[10px] font-semibold ${
          analytics.satisfactionDelta >= 0 ? "text-emerald-600" : "text-rose-600"
        }`;
      } else {
        satDeltaEl.innerText = `${analytics.totalRatings || 0} rating(s) recorded`;
        satDeltaEl.className = "text-[10px] text-slate-400 font-semibold";
      }
    }
    if (totalStudentsEl) {
      totalStudentsEl.innerText = String(analytics.totalStudents ?? 0);
    }
  }

  const openTickets = feedback.filter((f) => f.status === "Open" || f.status === "In Progress").length;
  if (pendingGrievancesEl) pendingGrievancesEl.innerText = String(openTickets);

  const activePollsCount = polls.filter((p) => p.status === "active").length;
  if (activePollsEl) activePollsEl.innerText = String(activePollsCount);

  const totalVotes = polls.reduce((sum, poll) => sum + (Number(poll.totalVotes) || 0), 0);
  if (totalVotesEl) {
    totalVotesEl.innerText = `${totalVotes} total votes`;
  }
}

function renderAdminMenuEditor() {
  const daySelect = document.getElementById("adminMenuDaySelect");
  const mealSelect = document.getElementById("adminMenuMealSelect");
  if (!daySelect || !mealSelect) return;

  const day = daySelect.value || "Monday";
  const meal = mealSelect.value || "lunch";

  const menu = window.messStore.getDayMenu(day);
  if (!menu || !menu[meal]) return;

  const currentMealData = menu[meal];
  document.getElementById("adminEditSpecialTag").value = currentMealData.specialTag || "";
  document.getElementById("adminEditItemsList").value = (currentMealData.items || []).join("\n");
}

window.handleAdminMenuChange = function () {
  renderAdminMenuEditor();
};

window.saveAdminMenuEdits = async function (event) {
  event.preventDefault();
  const day = document.getElementById("adminMenuDaySelect").value;
  const meal = document.getElementById("adminMenuMealSelect").value;
  const specialTag = document.getElementById("adminEditSpecialTag").value.trim();
  const itemsText = document.getElementById("adminEditItemsList").value.trim();

  const items = itemsText
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

  if (items.length === 0) {
    showToast("Please enter at least one menu item.", "warning");
    return;
  }

  setLoading(true);
  try {
    await window.messStore.updateMealMenu(day, meal, {
      items,
      specialTag: specialTag || null
    });
    showToast(`Updated ${day} ${meal.toUpperCase()} menu successfully!`, "success");
    renderAdminMenuEditor();
  } catch (err) {
    showToast(err.message || "Failed to update menu.", "error");
  } finally {
    setLoading(false);
  }
};

function renderAdminPollsDesk() {
  const container = document.getElementById("adminPollsList");
  if (!container) return;

  const esc = window.MessHelpers.escapeHtml;
  const polls = window.messStore.getPolls() || [];

  if (polls.length === 0) {
    container.innerHTML = `<div class="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500">No polls created yet.</div>`;
    return;
  }

  container.innerHTML = polls
    .map((p) => {
      const isClosed = p.status === "closed";
      return `
    <div class="p-4 rounded-xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between">
      <div>
        <div class="flex items-center justify-between mb-2">
          <span class="text-xs font-semibold px-2 py-0.5 rounded-full ${
            !isClosed ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"
          }">
            ${isClosed ? "CLOSED" : "ACTIVE"}
          </span>
          <span class="text-xs text-slate-400">Votes: <strong>${Number(p.totalVotes)}</strong> • Expires ${new Date(p.expiresAt).toLocaleDateString()}</span>
        </div>
        <h4 class="font-bold text-sm text-slate-800">${esc(p.title)}</h4>
        <p class="text-xs text-slate-500 mt-1 mb-3">${esc(p.description)}</p>
        <div class="space-y-1.5 text-xs text-slate-700">
          ${(p.options || [])
            .map(
              (opt) => `
            <div class="flex justify-between py-1 border-b border-slate-100">
              <span>${esc(opt.text)}</span>
              <span class="font-bold">${Number(opt.votes)} (${p.totalVotes > 0 ? Math.round((opt.votes / p.totalVotes) * 100) : 0}%)</span>
            </div>
          `
            )
            .join("")}
        </div>
      </div>

      <div class="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
        <button onclick="togglePoll('${esc(p.id)}')" class="text-xs px-3 py-1.5 rounded-lg font-medium border ${
        p.isActive ? "border-amber-300 text-amber-700 hover:bg-amber-50" : "border-emerald-300 text-emerald-700 hover:bg-emerald-50"
      }">
          ${p.isActive ? "Close Poll" : "Reactivate"}
        </button>
        <button onclick="deletePoll('${esc(p.id)}')" class="text-xs px-3 py-1.5 rounded-lg font-medium text-rose-600 hover:bg-rose-50 border border-rose-200">
          Delete
        </button>
      </div>
    </div>
  `;
    })
    .join("");
}

window.togglePoll = async function (id) {
  setLoading(true);
  try {
    await window.messStore.togglePollStatus(id);
    showToast("Poll status updated.", "info");
    renderAdminPollsDesk();
    renderAdminKPIs();
  } catch (err) {
    showToast(err.message || "Could not update poll status.", "error");
  } finally {
    setLoading(false);
  }
};

window.deletePoll = async function (id) {
  if (!confirm("Delete this poll permanently?")) return;
  setLoading(true);
  try {
    await window.messStore.deletePoll(id);
    showToast("Poll deleted.", "warning");
    renderAdminPollsDesk();
    renderAdminKPIs();
  } catch (err) {
    showToast(err.message || "Failed to delete poll.", "error");
  } finally {
    setLoading(false);
  }
};

window.createNewPollForm = async function (event) {
  event.preventDefault();
  const title = document.getElementById("newPollTitle").value.trim();
  const description = document.getElementById("newPollDesc").value.trim();
  const category = document.getElementById("newPollCategory").value;
  const expiresInput = document.getElementById("newPollExpiresAt").value;
  const optionsText = document.getElementById("newPollOptions").value.trim();

  const options = optionsText
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

  if (options.length < 2) {
    showToast("Provide at least 2 distinct poll options.", "warning");
    return;
  }

  const payload = { title, description, category, options };
  if (expiresInput) {
    payload.expiresAt = new Date(expiresInput).toISOString();
  }

  setLoading(true);
  try {
    await window.messStore.createPoll(payload);
    showToast("New poll published!", "success");
    document.getElementById("createPollModalForm").reset();
    renderAdminPollsDesk();
    renderAdminKPIs();
  } catch (err) {
    showToast(err.message || "Failed to create poll.", "error");
  } finally {
    setLoading(false);
  }
};

function renderAdminFeedbackDesk() {
  const container = document.getElementById("adminFeedbackTableBody");
  if (!container) return;

  const esc = window.MessHelpers.escapeHtml;
  const feedbacks = window.messStore.getFeedback() || [];

  if (feedbacks.length === 0) {
    container.innerHTML = `<tr><td colspan="6" class="p-4 text-center text-xs text-slate-400">No grievances submitted yet.</td></tr>`;
    return;
  }

  container.innerHTML = feedbacks
    .map(
      (item) => `
    <tr class="border-b border-slate-100 hover:bg-slate-50 transition">
      <td class="p-3 text-xs font-mono font-bold text-slate-500">${esc(item.id)}</td>
      <td class="p-3">
        <p class="text-xs font-bold text-slate-800">${esc(item.studentName)}</p>
        <span class="text-[11px] text-slate-400">Room: ${esc(item.room)}</span>
      </td>
      <td class="p-3">
        <span class="text-xs font-semibold text-slate-700">${esc(item.subject)}</span>
        <p class="text-[11px] text-slate-500">${esc(item.message)}</p>
        ${
          item.adminResponse
            ? `<p class="text-[11px] text-blue-700 mt-1"><strong>Reply:</strong> ${esc(item.adminResponse)}</p>`
            : ""
        }
      </td>
      <td class="p-3">
        <span class="text-[11px] px-2 py-0.5 rounded-full font-semibold ${
          item.priority === "High"
            ? "bg-rose-100 text-rose-800"
            : item.priority === "Medium"
            ? "bg-amber-100 text-amber-800"
            : "bg-slate-100 text-slate-700"
        }">${esc(item.priority)}</span>
      </td>
      <td class="p-3">
        <select onchange="updateTicketStatus('${esc(item.id)}', this.value)" class="text-xs p-1 rounded-lg border border-slate-300 bg-white font-medium">
          <option value="Open" ${item.status === "Open" ? "selected" : ""}>Open</option>
          <option value="In Progress" ${item.status === "In Progress" ? "selected" : ""}>In Progress</option>
          <option value="Resolved" ${item.status === "Resolved" ? "selected" : ""}>Resolved</option>
        </select>
      </td>
      <td class="p-3">
        <button onclick="openResponseModal('${esc(item.id)}')" class="text-xs px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 font-medium">
          ${item.adminResponse ? "Edit Reply" : "Reply"}
        </button>
      </td>
    </tr>
  `
    )
    .join("");
}

window.updateTicketStatus = async function (id, newStatus) {
  setLoading(true);
  try {
    await window.messStore.updateFeedbackStatus(id, { status: newStatus });
    showToast(`Ticket status changed to ${newStatus}`, "info");
    renderAdminFeedbackDesk();
    renderAdminKPIs();
  } catch (err) {
    showToast(err.message || "Failed to update ticket status.", "error");
    renderAdminFeedbackDesk();
  } finally {
    setLoading(false);
  }
};

window.openResponseModal = function (id) {
  const item = (window.messStore.getFeedback() || []).find((f) => f.id === id);
  if (!item) return;

  document.getElementById("replyModalTicketId").value = item.id;
  document.getElementById("replyModalContext").textContent = `${item.id} • ${item.studentName} (Room ${item.room}): "${item.subject}"`;
  document.getElementById("replyModalStatus").value = item.status === "Open" ? "In Progress" : item.status;
  document.getElementById("replyModalText").value = item.adminResponse || "";
  document.getElementById("adminReplyModal").classList.remove("hidden");
};

window.closeResponseModal = function () {
  document.getElementById("adminReplyModal").classList.add("hidden");
};

window.submitResponseModal = async function (event) {
  event.preventDefault();
  const id = document.getElementById("replyModalTicketId").value;
  const status = document.getElementById("replyModalStatus").value;
  const adminResponse = document.getElementById("replyModalText").value.trim();

  setLoading(true);
  try {
    await window.messStore.updateFeedbackStatus(id, { status, adminResponse });
    closeResponseModal();
    showToast("Response saved and sent to student portal.", "success");
    renderAdminFeedbackDesk();
    renderAdminKPIs();
  } catch (err) {
    showToast(err.message || "Failed to save response.", "error");
  } finally {
    setLoading(false);
  }
};

window.exportGrievancesCSV = async function () {
  setLoading(true);
  try {
    const response = await window.messApi.downloadFeedbackCsv();
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "MessMate_Grievances.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast("Grievances CSV downloaded.", "success");
  } catch (err) {
    showToast(err.message || "Failed to export grievances CSV.", "error");
  } finally {
    setLoading(false);
  }
};

function renderAdminStudentsTable() {
  const tbody = document.getElementById("adminStudentsTableBody");
  if (!tbody) return;

  const esc = window.MessHelpers.escapeHtml;
  const students = window.messStore.getStudents() || [];

  if (students.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="p-4 text-center text-xs text-slate-400">No students found.</td></tr>`;
    return;
  }

  tbody.innerHTML = students
    .map(
      (s) => `
    <tr class="border-b border-slate-100 hover:bg-slate-50 transition">
      <td class="p-3">
        <p class="text-xs font-bold text-slate-800">${esc(s.name)}</p>
        <span class="text-[11px] font-mono text-slate-400">${esc(s.id)}</span>
      </td>
      <td class="p-3 text-xs font-mono text-slate-700">${esc(s.username)}</td>
      <td class="p-3 text-xs font-semibold text-slate-700">${esc(s.rollNo)}</td>
      <td class="p-3 text-xs text-slate-600">${esc(s.room)}</td>
      <td class="p-3 text-xs text-slate-500">${esc(s.email)}</td>
    </tr>
  `
    )
    .join("");
}

window.createStudentAccountForm = async function (event) {
  event.preventDefault();
  const fullName = document.getElementById("newStudentName").value.trim();
  const username = document.getElementById("newStudentUsername").value.trim();
  const rollNumber = document.getElementById("newStudentRoll").value.trim();
  const roomNumber = document.getElementById("newStudentRoom").value.trim();
  const password = document.getElementById("newStudentPassword").value;
  const email = document.getElementById("newStudentEmail").value.trim();

  setLoading(true);
  try {
    const created = await window.messStore.createStudentAccount({
      fullName,
      username,
      rollNumber,
      roomNumber,
      password,
      email
    });
    showToast(`Created student account for ${created.name} (${created.rollNo}).`, "success");
    document.getElementById("createStudentForm").reset();
    renderAdminStudentsTable();
    renderAdminKPIs();
    updateHeaderMeta();
  } catch (err) {
    showToast(err.message || "Failed to create student account.", "error");
  } finally {
    setLoading(false);
  }
};

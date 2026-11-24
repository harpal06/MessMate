/**
 * MessMate - Smart Hostel Mess Management System
 * Main Controller & View Router
 */

document.addEventListener("DOMContentLoaded", () => {
  initApp();
});

// Current Application State
const state = {
  selectedLoginRole: "student", // 'student' or 'admin' for the login screen
  activeTab: "today-meal",      // Student active tab
  adminActiveTab: "admin-analytics", // Admin active tab
  selectedDay: getCurrentDayName()
};

function getCurrentDayName() {
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return days[new Date().getDay()];
}

function getUserId(user) {
  if (!user) return null;
  return user.id || user.username || null;
}

function initApp() {
  setupNavigation();
  checkAuthAndRender();

  // Subscribe to store updates
  window.messStore.subscribe(() => {
    checkAuthAndRender();
  });

  // Periodic meal tracking
  setInterval(updateLiveMealStatus, 30000);
}

// Global Toast Notification Helper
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

  toast.className = `flex items-center gap-2 px-4 py-3 rounded-xl shadow-lg font-medium text-sm transform transition-all duration-300 translate-y-2 opacity-0 ${bgColors[type] || bgColors.success}`;
  toast.innerHTML = `
    <span>${type === 'success' ? '✓' : type === 'warning' ? '⚠' : type === 'error' ? '✕' : 'ℹ'}</span>
    <span>${message}</span>
  `;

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

// Switch role tabs on login form
window.switchLoginRole = function(role) {
  state.selectedLoginRole = role;

  const tabStudent = document.getElementById("loginTabStudent");
  const tabAdmin = document.getElementById("loginTabAdmin");
  const usernameLabel = document.getElementById("loginUsernameLabel");
  const submitBtn = document.getElementById("loginSubmitBtn");
  const usernameInput = document.getElementById("loginUsername");

  if (role === "student") {
    tabStudent.className = "py-2.5 rounded-xl bg-white text-emerald-700 shadow-sm transition";
    tabAdmin.className = "py-2.5 rounded-xl text-slate-600 hover:text-slate-900 transition";
    usernameLabel.innerText = "Student Username / Roll No";
    usernameInput.placeholder = "e.g. student";
    submitBtn.innerText = "Sign In as Student";
    submitBtn.className = "w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md shadow-emerald-600/20 transition";
  } else {
    tabAdmin.className = "py-2.5 rounded-xl bg-white text-blue-700 shadow-sm transition";
    tabStudent.className = "py-2.5 rounded-xl text-slate-600 hover:text-slate-900 transition";
    usernameLabel.innerText = "Warden / Admin Username";
    usernameInput.placeholder = "e.g. admin";
    submitBtn.innerText = "Sign In as Mess Warden";
    submitBtn.className = "w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md shadow-blue-600/20 transition";
  }
};

// 1-Click Demo credential fill
window.quickFillCredentials = function(role) {
  switchLoginRole(role);
  const usernameInput = document.getElementById("loginUsername");
  const passwordInput = document.getElementById("loginPassword");

  if (role === "student") {
    usernameInput.value = "student";
    passwordInput.value = "123";
  } else {
    usernameInput.value = "admin";
    passwordInput.value = "123";
  }
};

// Handle Login Submission
window.handleLoginSubmit = function(event) {
  event.preventDefault();
  const username = document.getElementById("loginUsername").value.trim();
  const password = document.getElementById("loginPassword").value.trim();
  const role = state.selectedLoginRole;

  const user = window.messStore.login(username, password, role);

  if (user) {
    showToast(`Welcome back, ${user.name}!`, "success");
    document.getElementById("loginForm").reset();
    checkAuthAndRender();
  } else {
    showToast(`Invalid credentials for ${role === 'admin' ? 'Warden' : 'Student'}. Hint: password is 123`, "error");
  }
};

// Handle Logout
window.handleLogout = function() {
  window.messStore.logout();
  showToast("You have been signed out.", "info");
  checkAuthAndRender();
};

// -------------------------------------------------------------
// 2. VIEW ROUTING & AUTH CHECK
// -------------------------------------------------------------

function checkAuthAndRender() {
  const sessionUser = window.messStore.getSessionUser();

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

// Setup Navigation Clicks
function setupNavigation() {
  document.querySelectorAll("[data-student-tab]").forEach(btn => {
    btn.addEventListener("click", (e) => {
      state.activeTab = e.currentTarget.getAttribute("data-student-tab");
      updateStudentTabUI();
    });
  });

  document.querySelectorAll("[data-admin-tab]").forEach(btn => {
    btn.addEventListener("click", (e) => {
      state.adminActiveTab = e.currentTarget.getAttribute("data-admin-tab");
      updateAdminTabUI();
    });
  });

  document.querySelectorAll("[data-day-pill]").forEach(btn => {
    btn.addEventListener("click", (e) => {
      state.selectedDay = e.currentTarget.getAttribute("data-day-pill");
      document.querySelectorAll("[data-day-pill]").forEach(p => p.classList.remove("active-day-pill"));
      e.currentTarget.classList.add("active-day-pill");
      renderWeeklyMenu();
    });
  });
}

function updateStudentTabUI() {
  document.querySelectorAll("[data-student-tab]").forEach(btn => {
    const tab = btn.getAttribute("data-student-tab");
    if (tab === state.activeTab) {
      btn.className = "flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-500 text-white font-medium text-sm shadow-sm transition";
    } else {
      btn.className = "flex items-center gap-2 px-3.5 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-medium text-sm transition";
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
      if (tabKey === state.activeTab) {
        el.classList.remove("hidden");
      } else {
        el.classList.add("hidden");
      }
    }
  });
}

function updateAdminTabUI() {
  document.querySelectorAll("[data-admin-tab]").forEach(btn => {
    const tab = btn.getAttribute("data-admin-tab");
    if (tab === state.adminActiveTab) {
      btn.className = "flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-600 text-white font-medium text-sm shadow-sm transition";
    } else {
      btn.className = "flex items-center gap-2 px-3.5 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-medium text-sm transition";
    }
  });

  const tabContents = {
    "admin-analytics": "adminAnalyticsSection",
    "admin-menu-editor": "adminMenuEditorSection",
    "admin-polls-mgr": "adminPollsMgrSection",
    "admin-feedback-desk": "adminFeedbackDeskSection"
  };

  Object.entries(tabContents).forEach(([tabKey, elId]) => {
    const el = document.getElementById(elId);
    if (el) {
      if (tabKey === state.adminActiveTab) {
        el.classList.remove("hidden");
        if (tabKey === "admin-analytics") {
          setTimeout(() => {
            window.messAnalytics.initCharts();
          }, 50);
        }
      } else {
        el.classList.add("hidden");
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
  if (!container) return;

  const currentDay = getCurrentDayName();
  const dayMenu = window.messStore.getDayMenu(currentDay);
  const todayStr = getLocalDateString();

  if (!dayMenu) return;

  const mealSlots = [
    { key: "breakfast", title: "Breakfast", icon: "🍳", time: "08:30 AM - 10:00 AM", data: dayMenu.breakfast },
    { key: "lunch", title: "Lunch", icon: "🍲", time: "12:30 PM - 02:00 PM", data: dayMenu.lunch },
    { key: "snacks", title: "Evening Snacks", icon: "☕", time: "05:30 PM - 06:30 PM", data: dayMenu.snacks },
    { key: "dinner", title: "Dinner", icon: "🍛", time: "07:45 PM - 09:30 PM", data: dayMenu.dinner }
  ];

  container.innerHTML = mealSlots.map(slot => {
    const isOptedOut = window.messStore.getAttendanceStatus(todayStr, slot.key);

    return `
      <div class="relative bg-white rounded-2xl p-5 border ${
        isOptedOut ? 'border-rose-200/80 bg-rose-50/20' : 'border-slate-200/80'
      } shadow-sm hover:shadow-md transition flex flex-col justify-between">
        <div>
          <div class="flex items-center justify-between mb-3">
            <div class="flex items-center gap-2.5">
              <span class="text-2xl">${slot.icon}</span>
              <div>
                <h3 class="font-bold text-base text-slate-800">${slot.title}</h3>
                <span class="text-xs text-slate-500 font-medium">${slot.time}</span>
              </div>
            </div>
            ${slot.data.specialTag ? `
              <span class="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                ${slot.data.specialTag}
              </span>
            ` : ''}
          </div>

          <ul class="space-y-1.5 my-3 text-sm text-slate-700">
            ${slot.data.items.map(item => `
              <li class="flex items-start gap-2">
                <span class="text-emerald-500 text-xs mt-1">●</span>
                <span>${item}</span>
              </li>
            `).join("")}
          </ul>
        </div>

        <div class="mt-4 pt-3 border-t border-slate-100">
          <div class="flex items-center justify-between">
            <div class="flex flex-col">
              <span class="text-xs font-semibold ${isOptedOut ? 'text-rose-600' : 'text-emerald-600'}">
                ${isOptedOut ? '✕ Skipping Meal' : '✓ Attending'}
              </span>
              <span class="text-[10px] text-slate-400">Eating outside? Skip this meal</span>
            </div>
            <button 
              onclick="handleToggleAttendance('${todayStr}', '${slot.key}', ${!isOptedOut})"
              class="px-3 py-1.5 rounded-xl font-medium text-xs transition ${
                isOptedOut 
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700' 
                  : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100'
              }">
              ${isOptedOut ? 'I Will Eat' : 'Skip Meal'}
            </button>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

window.handleToggleAttendance = function(dateStr, mealType, shouldOptOut) {
  window.messStore.toggleMealAttendance(dateStr, mealType, shouldOptOut);
  showToast(
    shouldOptOut 
      ? `Marked as skipping ${mealType}.` 
      : `Marked as attending ${mealType}. Enjoy your meal!`,
    shouldOptOut ? "warning" : "success"
  );
  renderTodayLiveHero();
};

function updateLiveMealStatus() {
  const banner = document.getElementById("currentActiveMealBanner");
  if (!banner) return;

  const now = new Date();
  const timeInMinutes = now.getHours() * 60 + now.getMinutes();

  let activeMeal = null;
  let nextMeal = null;

  // Check which meal is currently available
  if (timeInMinutes >= 510 && timeInMinutes < 600) {
    activeMeal = { name: "Breakfast", closes: "10:00 AM" };
  }
  else if (timeInMinutes >= 750 && timeInMinutes < 840) {
    activeMeal = { name: "Lunch", closes: "02:00 PM" };
  }
  else if (timeInMinutes >= 1050 && timeInMinutes < 1110) {
    activeMeal = { name: "Evening Snacks", closes: "06:30 PM" };
  }
  else if (timeInMinutes >= 1185 && timeInMinutes < 1290) {
    activeMeal = { name: "Dinner", closes: "09:30 PM" };
  }

  // Find the next meal
  if (timeInMinutes < 510) {
    nextMeal = { name: "Breakfast", opens: "08:30 AM" };
  }
  else if (timeInMinutes < 750) {
    nextMeal = { name: "Lunch", opens: "12:30 PM" };
  }
  else if (timeInMinutes < 1050) {
    nextMeal = { name: "Evening Snacks", opens: "05:30 PM" };
  }
  else if (timeInMinutes < 1185) {
    nextMeal = { name: "Dinner", opens: "07:45 PM" };
  }
  else {
    nextMeal = { name: "Tomorrow's Breakfast", opens: "08:30 AM" };
  }

  if (activeMeal) {
    banner.innerHTML = `
      <div class="flex items-center gap-3">
        <span class="relative flex h-3 w-3">
          <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span class="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
        </span>
        <span class="font-bold text-emerald-800">
          ${activeMeal.name} is currently LIVE in Hostel-6 Dining Hall!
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

// Weekly Menu View
function renderWeeklyMenu() {
  const container = document.getElementById("weeklyMenuCardsContainer");
  if (!container) return;

  const dayMenu = window.messStore.getDayMenu(state.selectedDay);
  if (!dayMenu) return;

  const mealSlots = [
    { key: "breakfast", title: "Breakfast", icon: "🍳", time: "07:30 - 09:30 AM", data: dayMenu.breakfast },
    { key: "lunch", title: "Lunch", icon: "🍲", time: "12:30 - 02:30 PM", data: dayMenu.lunch },
    { key: "snacks", title: "Snacks", icon: "☕", time: "05:00 - 06:15 PM", data: dayMenu.snacks },
    { key: "dinner", title: "Dinner", icon: "🍛", time: "07:45 - 09:45 PM", data: dayMenu.dinner }
  ];

  container.innerHTML = mealSlots.map(slot => `
    <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between">
      <div>
        <div class="flex items-center justify-between mb-3">
          <div class="flex items-center gap-2">
            <span class="text-2xl">${slot.icon}</span>
            <div>
              <h4 class="font-bold text-slate-800">${slot.title}</h4>
              <span class="text-xs text-slate-500">${slot.time}</span>
            </div>
          </div>
          <span class="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
            ${slot.data.specialTag || 'Regular'}
          </span>
        </div>

        <ul class="space-y-1.5 my-3 text-sm text-slate-700">
          ${slot.data.items.map(it => `
            <li class="flex items-start gap-2">
              <span class="text-emerald-500 text-xs mt-1">✔</span>
              <span>${it}</span>
            </li>
          `).join("")}
        </ul>
      </div>
    </div>
  `).join("");
}

// Meal Rating Section
function renderRateMealSection() {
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

    mealSelect.innerHTML = mealOptions.map(meal => {
      const items = todayMenu?.[meal.value]?.items || [];
      const dishes = items.length
        ? ` (${items.slice(0, 3).join(", ")})`
        : "";

      return `<option value="${meal.value}">${meal.label}${dishes}</option>`;
    }).join("");

    mealSelect.value = previousValue;
  }
  const historyContainer = document.getElementById("ratingHistoryList");
  if (!historyContainer) return;

  const ratings = window.messStore.getRatings();

  historyContainer.innerHTML = ratings.map(r => `
    <div class="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
      <div class="flex items-center justify-between mb-2">
        <div>
          <span class="text-xs font-semibold uppercase tracking-wider text-emerald-600">${r.mealType}</span>
          <h4 class="font-bold text-sm text-slate-800">${r.dishSummary}</h4>
          <span class="text-xs text-slate-400">${r.date} • by ${r.studentName}</span>
        </div>
        <div class="flex items-center gap-1 bg-amber-50 text-amber-600 font-bold px-2.5 py-1 rounded-lg border border-amber-200">
          <span>★</span>
          <span>${r.average}</span>
        </div>
      </div>
      <div class="grid grid-cols-4 gap-2 text-center text-xs py-2 bg-slate-50 rounded-lg my-2">
        <div>Taste: <strong>${r.scores.taste}</strong></div>
        <div>Hygiene: <strong>${r.scores.hygiene}</strong></div>
        <div>Quantity: <strong>${r.scores.quantity}</strong></div>
        <div>Service: <strong>${r.scores.service}</strong></div>
      </div>
      ${r.comment ? `<p class="text-xs text-slate-600 italic mt-2">"${r.comment}"</p>` : ''}
    </div>
  `).join("");
}

window.submitMealRatingForm = function(event) {
  event.preventDefault();
  const mealType = document.getElementById("ratingMealType").value;
  const taste = parseFloat(document.getElementById("scoreTaste").value);
  const hygiene = parseFloat(document.getElementById("scoreHygiene").value);
  const quantity = parseFloat(document.getElementById("scoreQuantity").value);
  const service = parseFloat(document.getElementById("scoreService").value);
  const comment = document.getElementById("ratingComment").value.trim();

  const todayDay = getCurrentDayName();
  const todayMenu = window.messStore.getDayMenu(todayDay);
  const dishSummary = todayMenu && todayMenu[mealType] ? todayMenu[mealType].items.slice(0, 3).join(", ") : "Hostel Meal";

  window.messStore.addRating({
    mealType,
    dishSummary,
    scores: { taste, hygiene, quantity, service },
    comment
  });

  showToast("Meal rating submitted! Thank you.", "success");
  document.getElementById("mealRatingForm").reset();
  renderRateMealSection();
};

// Polls Section
function renderStudentPolls() {
  const container = document.getElementById("studentPollsContainer");
  if (!container) return;

  const polls = window.messStore.getPolls() || [];
  const user = window.messStore.getSessionUser();
  const studentId = getUserId(user);

  container.innerHTML = polls.map(poll => {
    const isClosed = poll.status === "closed";

    const studentVote = studentId
      ? window.messStore.getStudentVote(poll.id, studentId)
      : null;

    const hasVoted = Boolean(studentVote);

    return `
      <div class="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex flex-col justify-between">
        <div>
          <div class="flex items-center justify-between gap-2 mb-2">
            <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold ${
              isClosed
                ? 'bg-slate-100 text-slate-600'
                : 'bg-emerald-100 text-emerald-800'
            }">
              ${isClosed ? 'Closed' : 'Active Poll'}
            </span>

            <span class="text-xs text-slate-400">
              Total votes: <strong>${poll.totalVotes}</strong>
            </span>
          </div>

          <h3 class="font-bold text-base text-slate-800">
            ${poll.title}
          </h3>

          <p class="text-xs text-slate-500 mt-1 mb-4">
            ${poll.description}
          </p>

          <div class="space-y-3">
            ${poll.options.map(opt => {
              const pct = poll.totalVotes > 0
                ? Math.round((opt.votes / poll.totalVotes) * 100)
                : 0;

              const isSelected = studentVote === opt.id;
              const canVote = !isClosed && !hasVoted;

              return `
                <div
                  class="relative overflow-hidden rounded-xl border ${ isSelected ? 'border-emerald-500 bg-emerald-50/30' : 'border-slate-200' } p-3 ${
                    canVote ? 'cursor-pointer' : 'cursor-not-allowed'
                  } transition"
                  ${canVote
                    ? `onclick="handleVote('${poll.id}', '${opt.id}')"`
                    : ''}
                >
                  <div
                    class="absolute inset-y-0 left-0 ${
                      isSelected ? 'bg-emerald-100' : 'bg-slate-100'
                    } transition-all duration-500"
                    style="width: ${pct}%"
                  ></div>

                  <div class="relative flex items-center justify-between z-10 text-xs">
                    <div class="flex items-center gap-2">
                      <span class="w-4 h-4 rounded-full border flex items-center justify-center ${
                        isSelected
                          ? 'border-emerald-600 bg-emerald-600 text-white font-bold text-[9px]'
                          : 'border-slate-400'
                      }">
                        ${isSelected ? '✓' : ''}
                      </span>

                      <span class="font-medium text-slate-800">
                        ${opt.text}
                      </span>
                    </div>

                    <span class="font-bold text-slate-700 ml-2">
                      ${pct}\% (${opt.votes})
                    </span>
                  </div>
                </div>
              `;
            }).join("")}
          </div>

          <p class="text-xs mt-4 font-medium ${
            hasVoted
              ? 'text-emerald-700'
              : isClosed
                ? 'text-slate-500'
                : 'text-blue-600'
          }">
            ${
              hasVoted
                ? '✓ You have already voted in this poll.'
                : isClosed
                  ? 'This poll is closed.'
                  : 'Select an option to cast your vote.'
            }
          </p>
        </div>

        <div class="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
          <span>By ${poll.createdBy}</span>
          <span>Expires: ${new Date(poll.expiresAt).toLocaleDateString()}</span>
        </div>
      </div>
    `;
  }).join("");
}

window.handleVote = function(pollId, optionId) {
  const user = window.messStore.getSessionUser();
  const voterId = getUserId(user);

  if (!user || !voterId) {
    showToast("Please log in with a valid student account.", "warning");
    return;
  }

  const existingVote = window.messStore.getStudentVote(pollId, voterId);

  if (existingVote) {
    showToast("You have already voted in this poll!", "warning");
    return;
  }

  const success = window.messStore.voteInPoll(pollId, optionId);

  if (success) {
    showToast("Vote recorded successfully!", "success");
    renderStudentPolls();
  } else {
    showToast("This poll is closed or your vote could not be recorded.", "warning");
  }
};

window.submitStudentFeedbackForm = function(event) {
  event.preventDefault();
  const category = document.getElementById("feedbackCategory").value;
  const priority = document.getElementById("feedbackPriority").value;
  const subject = document.getElementById("feedbackSubject").value.trim();
  const message = document.getElementById("feedbackMessage").value.trim();

  if (!subject || !message) {
    showToast("Please provide subject and description.", "warning");
    return;
  }

  window.messStore.addFeedback({ category, priority, subject, message });
  showToast("Grievance ticket created for Warden.", "success");
  document.getElementById("studentFeedbackForm").reset();
  renderStudentFeedback();
};

function renderStudentFeedback() {
  const container =
    document.getElementById("studentFeedbackList") ||
    document.getElementById("feedbackHistoryList") ||
    document.getElementById("studentFeedbackItems");

  if (!container) return;

  const feedbacks = window.messStore.getFeedback() || [];

  if (feedbacks.length === 0) {
    container.innerHTML = `
      <div class="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500">
        No grievances or feedback submitted yet.
      </div>
    `;
    return;
  }

  container.innerHTML = feedbacks.map(item => `
    <div class="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
      <div class="flex items-center justify-between gap-2 mb-1">
        <span class="text-xs font-mono font-bold text-slate-500">${item.id} • ${item.category || "General"}</span>
        <span class="text-[11px] px-2 py-0.5 rounded-full font-semibold ${
          item.status === "Resolved"
            ? "bg-emerald-100 text-emerald-800"
            : item.status === "In Progress"
              ? "bg-amber-100 text-amber-800"
              : "bg-blue-100 text-blue-800"
        }">${item.status}</span>
      </div>
      <h4 class="font-bold text-sm text-slate-800">${item.subject}</h4>
      <p class="text-xs text-slate-600 mt-1">${item.message}</p>
      <div class="text-[11px] text-slate-400 mt-2">
        By ${item.studentName} (Room ${item.room}) • Priority: ${item.priority || "Medium"}
      </div>
      ${item.adminResponse ? `
        <div class="mt-2.5 p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
          <strong>Warden Response:</strong> ${item.adminResponse}
        </div>
      ` : ""}
    </div>
  `).join("");
}

// -------------------------------------------------------------
// 4. ADMIN & MESS WARDEN VIEW RENDERING
// -------------------------------------------------------------

function renderAdminSections() {
  renderAdminKPIs();
  renderAdminMenuEditor();
  renderAdminPollsDesk();
  renderAdminFeedbackDesk();
}

function renderAdminKPIs() {
  const analytics = window.messStore.getAnalytics();
  const feedback = window.messStore.getFeedback();
  const polls = window.messStore.getPolls();

  const satEl = document.getElementById("adminKpiSatisfaction");
  const pendingGrievancesEl = document.getElementById("adminKpiPendingFeedback");
  const activePollsEl = document.getElementById("adminKpiActivePolls");

  if (satEl) satEl.innerText = `${analytics.weeklySatisfactionRate} ★`;

  const openTickets = feedback.filter(f => f.status === 'Open' || f.status === 'In Progress').length;
  if (pendingGrievancesEl) pendingGrievancesEl.innerText = openTickets;

  const activePollsCount = polls.filter(p => p.status === 'active').length;
  if (activePollsEl) activePollsEl.innerText = activePollsCount;
  const totalVotesEl = document.getElementById("adminKpiTotalPollVotes");

const totalVotes = polls.reduce((sum, poll) => {
  return sum + (Number(poll.totalVotes) || 0);
}, 0);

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
  document.getElementById("adminEditItemsList").value = currentMealData.items.join("\n");
}

window.handleAdminMenuChange = function() {
  renderAdminMenuEditor();
};

window.saveAdminMenuEdits = function(event) {
  event.preventDefault();
  const day = document.getElementById("adminMenuDaySelect").value;
  const meal = document.getElementById("adminMenuMealSelect").value;
  const specialTag = document.getElementById("adminEditSpecialTag").value.trim();
  const itemsText = document.getElementById("adminEditItemsList").value.trim();

  const items = itemsText.split("\n").map(s => s.trim()).filter(Boolean);

  window.messStore.updateMealMenu(day, meal, {
    items,
    specialTag
  });

  showToast(`Updated ${day} ${meal.toUpperCase()} menu successfully!`, "success");
  renderWeeklyMenu();
  renderTodayLiveHero();
};

function renderAdminPollsDesk() {
  const container = document.getElementById("adminPollsList");
  if (!container) return;

  const polls = window.messStore.getPolls();

  container.innerHTML = polls.map(p => `
    <div class="p-4 rounded-xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between">
      <div>
        <div class="flex items-center justify-between mb-2">
          <span class="text-xs font-semibold px-2 py-0.5 rounded-full ${
            p.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
          }">
            ${p.status.toUpperCase()}
          </span>
          <span class="text-xs text-slate-400">Votes: <strong>${p.totalVotes}</strong></span>
        </div>
        <h4 class="font-bold text-sm text-slate-800">${p.title}</h4>
        <p class="text-xs text-slate-500 mt-1 mb-3">${p.description}</p>
        <div class="space-y-1.5 text-xs text-slate-700">
          ${p.options.map(opt => `
            <div class="flex justify-between py-1 border-b border-slate-100">
              <span>${opt.text}</span>
              <span class="font-bold">${opt.votes} (${p.totalVotes > 0 ? Math.round((opt.votes / p.totalVotes) * 100) : 0}%)</span>
            </div>
          `).join("")}
        </div>
      </div>

      <div class="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
        <button onclick="togglePoll('${p.id}')" class="text-xs px-3 py-1.5 rounded-lg font-medium border ${
          p.status === 'active' ? 'border-amber-300 text-amber-700 hover:bg-amber-50' : 'border-emerald-300 text-emerald-700 hover:bg-emerald-50'
        }">
          ${p.status === 'active' ? 'Close Poll' : 'Reactivate'}
        </button>
        <button onclick="deletePoll('${p.id}')" class="text-xs px-3 py-1.5 rounded-lg font-medium text-rose-600 hover:bg-rose-50 border border-rose-200">
          Delete
        </button>
      </div>
    </div>
  `).join("");
}

window.togglePoll = function(id) {
  window.messStore.togglePollStatus(id);
  showToast("Poll status updated", "info");
  renderAdminPollsDesk();
  renderStudentPolls();
};

window.deletePoll = function(id) {
  if (confirm("Delete this poll?")) {
    window.messStore.deletePoll(id);
    showToast("Poll deleted", "warning");
    renderAdminPollsDesk();
    renderStudentPolls();
  }
};

window.createNewPollForm = function(event) {
  event.preventDefault();
  const title = document.getElementById("newPollTitle").value.trim();
  const description = document.getElementById("newPollDesc").value.trim();
  const category = document.getElementById("newPollCategory").value;
  const optionsText = document.getElementById("newPollOptions").value.trim();

  const options = optionsText.split("\n").map(s => s.trim()).filter(Boolean);
  if (options.length < 2) {
    showToast("Provide at least 2 options.", "warning");
    return;
  }

  window.messStore.createPoll({ title, description, category, options });
  showToast("New poll published!", "success");
  document.getElementById("createPollModalForm").reset();
  renderAdminPollsDesk();
  renderStudentPolls();
};

function renderAdminFeedbackDesk() {
  const container = document.getElementById("adminFeedbackTableBody");
  if (!container) return;

  const feedbacks = window.messStore.getFeedback();

  container.innerHTML = feedbacks.map(item => `
    <tr class="border-b border-slate-100 hover:bg-slate-50 transition">
      <td class="p-3 text-xs font-mono font-bold text-slate-500">${item.id}</td>
      <td class="p-3">
        <p class="text-xs font-bold text-slate-800">${item.studentName}</p>
        <span class="text-[11px] text-slate-400">Room: ${item.room}</span>
      </td>
      <td class="p-3">
        <span class="text-xs font-semibold text-slate-700">${item.subject}</span>
        <p class="text-[11px] text-slate-500 line-clamp-1">${item.message}</p>
      </td>
      <td class="p-3">
        <span class="text-[11px] px-2 py-0.5 rounded-full font-semibold ${
          item.priority === 'High' ? 'bg-rose-100 text-rose-800' :
          item.priority === 'Medium' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'
        }">${item.priority}</span>
      </td>
      <td class="p-3">
        <select onchange="updateTicketStatus('${item.id}', this.value)" class="text-xs p-1 rounded-lg border border-slate-300 bg-white font-medium">
          <option value="Open" ${item.status === 'Open' ? 'selected' : ''}>Open</option>
          <option value="In Progress" ${item.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
          <option value="Resolved" ${item.status === 'Resolved' ? 'selected' : ''}>Resolved</option>
        </select>
      </td>
      <td class="p-3">
        <button onclick="openResponseModal('${item.id}')" class="text-xs px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 font-medium">
          ${item.adminResponse ? 'Edit Reply' : 'Reply'}
        </button>
      </td>
    </tr>
  `).join("");
}

window.updateTicketStatus = function(id, newStatus) {
  window.messStore.updateFeedbackStatus(id, newStatus);
  showToast(`Ticket status changed to ${newStatus}`, "info");
  renderStudentFeedback();
  renderAdminKPIs();
};

window.openResponseModal = function(id) {
  const item = window.messStore.getFeedback().find(f => f.id === id);
  if (!item) return;

  const reply = prompt(`Reply to ${item.studentName} regarding: "${item.subject}"`, item.adminResponse || "");
  if (reply !== null) {
    window.messStore.updateFeedbackStatus(id, item.status === 'Open' ? 'In Progress' : item.status, reply.trim());
    showToast("Response sent to student portal.", "success");
    renderAdminFeedbackDesk();
    renderStudentFeedback();
  }
};

function exportGrievancesCSV() {
  const grievances = window.messStore.getFeedback();

  if (!grievances || grievances.length === 0) {
    alert("No grievance records available to export.");
    return;
  }

  const columns = [
    "id",
    "studentId",
    "studentName",
    "room",
    "category",
    "subject",
    "message",
    "status",
    "priority",
    "createdAt",
    "adminResponse",
    "resolvedAt"
  ];

  // Escape commas, quotation marks and line breaks
  const escapeCSV = (value) => {
    const text = value == null ? "" : String(value);
    return `"${text.replace(/"/g, '""')}"`;
  };

  // Create the CSV header and data rows
  const csvRows = [
    columns.map(escapeCSV).join(","),
    ...grievances.map(record =>
      columns.map(column => escapeCSV(record[column])).join(",")
    )
  ];

  // Add a BOM so Excel recognises UTF-8 correctly
  const csvContent = "\uFEFF" + csvRows.join("\r\n");

  // Create a downloadable CSV file
  const blob = new Blob([csvContent], {
    type: "text/csv;charset=utf-8;"
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "MessMate_Grievances.csv";

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}

window.resetHostelData = function() {
  const confirmed = confirm(
    "Are you sure? This will reset all MessMate data to the original demo data."
  );

  if (!confirmed) return;

  window.messStore.resetDefaults();

  alert("MessMate demo data has been reset successfully.");
};
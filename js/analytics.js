/**
 * Smart Hostel Mess Management System
 * Analytics & Data Visualizations Module (Database-Driven)
 */

class MessAnalytics {
  constructor() {
    this.charts = {};
  }

  initCharts() {
    if (typeof Chart === "undefined") {
      console.warn("Chart.js not yet loaded");
      return;
    }
    const analytics = window.messStore.getAnalytics();
    if (!analytics) return;

    this.renderAttendanceChart(analytics);
    this.renderSatisfactionChart(analytics);
    this.renderLeaderboards(analytics);
  }

  destroyChart(key) {
    if (this.charts[key]) {
      this.charts[key].destroy();
      delete this.charts[key];
    }
  }

  // 1. Meal Attendance Chart (Attending vs Opted-out from PostgreSQL)
  renderAttendanceChart(analytics) {
    const canvas = document.getElementById("attendanceChart");
    if (!canvas) return;
    this.destroyChart("attendance");

    const stats = analytics.todayAttendance || {};
    const meals = ["Breakfast", "Lunch", "Snacks", "Dinner"];
    const keys = ["breakfast", "lunch", "snacks", "dinner"];

    const attendedData = keys.map((k) => stats[k]?.attended ?? 0);
    const optedOutData = keys.map((k) => stats[k]?.optedOut ?? 0);
    const maxStudents = Math.max(10, Number(analytics.totalStudents) || 10);

    const ctx = canvas.getContext("2d");
    this.charts["attendance"] = new Chart(ctx, {
      type: "bar",
      data: {
        labels: meals,
        datasets: [
          {
            label: "Attending Students",
            data: attendedData,
            backgroundColor: "rgba(16, 185, 129, 0.85)",
            borderColor: "rgb(16, 185, 129)",
            borderWidth: 1,
            borderRadius: 6,
            stack: "headcount"
          },
          {
            label: "Opted-Out (Skipping)",
            data: optedOutData,
            backgroundColor: "rgba(239, 68, 68, 0.7)",
            borderColor: "rgb(239, 68, 68)",
            borderWidth: 1,
            borderRadius: 6,
            stack: "headcount"
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: "index",
          intersect: false
        },
        plugins: {
          legend: {
            position: "top",
            labels: {
              boxWidth: 14,
              font: { family: "Plus Jakarta Sans, system-ui", size: 12 }
            }
          },
          tooltip: {
            backgroundColor: "rgba(15, 23, 42, 0.95)",
            padding: 12,
            cornerRadius: 8,
            titleFont: { weight: "bold" }
          }
        },
        scales: {
          x: {
            grid: { display: false }
          },
          y: {
            display: true,
            beginAtZero: true,
            suggestedMax: Math.ceil(maxStudents * 1.15),
            ticks: { precision: 0 },
            title: { display: true, text: "Number of Students" },
            grid: { color: "rgba(226, 232, 240, 0.6)" }
          }
        }
      }
    });
  }

  // 2. Meal Satisfaction Rating Trends (Last 7 Days from PostgreSQL)
  renderSatisfactionChart(analytics) {
    const canvas = document.getElementById("satisfactionTrendChart");
    if (!canvas) return;
    this.destroyChart("satisfaction");

    const trends = analytics.dailyRatingTrends || [];
    const labels = trends.map((t) => t.day);
    const data = trends.map((t) => t.rating);

    const ctx = canvas.getContext("2d");
    const gradient = ctx.createLinearGradient(0, 0, 0, 250);
    gradient.addColorStop(0, "rgba(59, 130, 246, 0.35)");
    gradient.addColorStop(1, "rgba(59, 130, 246, 0.0)");

    this.charts["satisfaction"] = new Chart(ctx, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "Average Meal Satisfaction (out of 5.0)",
            data,
            spanGaps: true,
            borderColor: "rgb(59, 130, 246)",
            backgroundColor: gradient,
            borderWidth: 3,
            fill: true,
            tension: 0.4,
            pointBackgroundColor: "#fff",
            pointBorderColor: "rgb(59, 130, 246)",
            pointBorderWidth: 3,
            pointRadius: 5,
            pointHoverRadius: 8
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: "rgba(15, 23, 42, 0.95)",
            padding: 10,
            callbacks: {
              label: (context) =>
                context.parsed.y !== null ? `Rating: ${context.parsed.y} ★ / 5.0` : "No ratings recorded"
            }
          }
        },
        scales: {
          y: {
            min: 1.0,
            max: 5.0,
            ticks: { stepSize: 1.0 },
            grid: { color: "rgba(226, 232, 240, 0.6)" }
          },
          x: {
            grid: { display: false }
          }
        }
      }
    });
  }

  // 3. Dish Leaderboards in DOM (Escaped & Database-Driven)
  renderLeaderboards(analytics) {
    const esc = window.MessHelpers.escapeHtml;
    const topContainer = document.getElementById("topDishesList");
    const bottomContainer = document.getElementById("needsImprovementList");
    const perf = analytics.dishPerformance || {};

    if (topContainer) {
      const topList = perf.topLoved || [];
      if (topList.length === 0) {
        topContainer.innerHTML = `<p class="text-xs text-slate-400 p-3 bg-slate-50 rounded-xl border border-slate-100">No meal ratings submitted yet.</p>`;
      } else {
        topContainer.innerHTML = topList
          .map(
            (dish, i) => `
          <div class="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 hover:shadow-sm transition">
            <div class="flex items-center gap-3">
              <span class="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                i === 0
                  ? "bg-amber-400 text-amber-950 ring-2 ring-amber-300"
                  : i === 1
                  ? "bg-slate-300 text-slate-800"
                  : i === 2
                  ? "bg-amber-600/30 text-amber-900"
                  : "bg-slate-200 text-slate-700"
              }">#${i + 1}</span>
              <div>
                <p class="font-semibold text-sm text-slate-800">${esc(dish.name)}</p>
                <span class="text-xs text-slate-500">${esc(dish.category)} • ${Number(dish.votes)} rating${Number(dish.votes) === 1 ? "" : "s"}</span>
              </div>
            </div>
            <div class="flex items-center gap-1.5 bg-emerald-50 text-emerald-700 font-bold px-2.5 py-1 rounded-lg text-sm border border-emerald-200">
              <span>★</span>
              <span>${Number(dish.rating).toFixed(2)}</span>
            </div>
          </div>
        `
          )
          .join("");
      }
    }

    if (bottomContainer) {
      const lowList = perf.needsImprovement || [];
      if (lowList.length === 0) {
        bottomContainer.innerHTML = `<p class="text-xs text-slate-400 p-3 bg-slate-50 rounded-xl border border-slate-100">All rated dishes are currently scoring above 4.2 ★.</p>`;
      } else {
        bottomContainer.innerHTML = lowList
          .map(
            (dish) => `
          <div class="p-3 rounded-xl bg-rose-50/50 border border-rose-200/60">
            <div class="flex items-center justify-between">
              <h4 class="font-semibold text-sm text-rose-900">${esc(dish.name)}</h4>
              <div class="flex items-center gap-1 text-rose-600 font-bold text-xs bg-white px-2 py-0.5 rounded-md border border-rose-200">
                <span>★</span>
                <span>${Number(dish.rating).toFixed(2)}</span>
              </div>
            </div>
            <p class="text-xs text-rose-700/80 mt-1 italic">"${esc(dish.reason)}"</p>
          </div>
        `
          )
          .join("");
      }
    }
  }
}

window.messAnalytics = new MessAnalytics();

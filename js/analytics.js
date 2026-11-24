/**
 * Smart Hostel Mess Management System
 * Analytics & Data Visualizations Module (Streamlined)
 */

class MessAnalytics {
  constructor() {
    this.charts = {};
  }

  initCharts() {
    if (typeof Chart === 'undefined') {
      console.warn("Chart.js not yet loaded");
      return;
    }
    this.renderAttendanceChart();
    this.renderSatisfactionChart();
    this.renderLeaderboards();
  }

  destroyChart(key) {
    if (this.charts[key]) {
      this.charts[key].destroy();
      delete this.charts[key];
    }
  }

  // 1. Clean Meal Attendance Chart (Expected vs Attending vs Opted-out)
  renderAttendanceChart() {
    const canvas = document.getElementById("attendanceChart");
    if (!canvas) return;
    this.destroyChart("attendance");

    const stats = window.messStore.getAnalytics().todayAttendance;
    const meals = ["Breakfast", "Lunch", "Snacks", "Dinner"];
    const keys = ["breakfast", "lunch", "snacks", "dinner"];

    const attendedData = keys.map(k => stats[k].attended);
    const optedOutData = keys.map(k => stats[k].optedOut);

    const ctx = canvas.getContext("2d");
    this.charts["attendance"] = new Chart(ctx, {
      type: "bar",
      data: {
        labels: meals,
        datasets: [
          {
            label: "Attending Students",
            data: attendedData,
            backgroundColor: "rgba(16, 185, 129, 0.85)", // Emerald
            borderColor: "rgb(16, 185, 129)",
            borderWidth: 1,
            borderRadius: 6,
            stack: "headcount"
          },
          {
            label: "Opted-Out (Skipping)",
            data: optedOutData,
            backgroundColor: "rgba(239, 68, 68, 0.7)", // Rose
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
              font: { family: "Inter, system-ui", size: 12 }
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
            title: { display: true, text: "Number of Students" },
            max: 220,
            grid: { color: "rgba(226, 232, 240, 0.6)" }
          }
        }
      }
    });
  }

  // 2. Meal Satisfaction Rating Trends
  renderSatisfactionChart() {
    const canvas = document.getElementById("satisfactionTrendChart");
    if (!canvas) return;
    this.destroyChart("satisfaction");

    const trends = window.messStore.getAnalytics().dailyRatingTrends;
    const labels = trends.map(t => t.day);
    const data = trends.map(t => t.rating);

    const ctx = canvas.getContext("2d");
    const gradient = ctx.createLinearGradient(0, 0, 0, 250);
    gradient.addColorStop(0, "rgba(59, 130, 246, 0.35)");
    gradient.addColorStop(1, "rgba(59, 130, 246, 0.0)");

    this.charts["satisfaction"] = new Chart(ctx, {
      type: "line",
      data: {
        labels: labels,
        datasets: [
          {
            label: "Average Meal Satisfaction (out of 5.0)",
            data: data,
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
              label: (context) => `Rating: ${context.parsed.y} ★ / 5.0`
            }
          }
        },
        scales: {
          y: {
            min: 3.0,
            max: 5.0,
            ticks: { stepSize: 0.5 },
            grid: { color: "rgba(226, 232, 240, 0.6)" }
          },
          x: {
            grid: { display: false }
          }
        }
      }
    });
  }

  // 3. Dish Leaderboards in DOM
  renderLeaderboards() {
    const analytics = window.messStore.getAnalytics();
    const topContainer = document.getElementById("topDishesList");
    const bottomContainer = document.getElementById("needsImprovementList");

    if (topContainer && analytics.dishPerformance.topLoved) {
      topContainer.innerHTML = analytics.dishPerformance.topLoved.map((dish, i) => `
        <div class="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 hover:shadow-sm transition">
          <div class="flex items-center gap-3">
            <span class="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
              i === 0 ? 'bg-amber-400 text-amber-950 ring-2 ring-amber-300' :
              i === 1 ? 'bg-slate-300 text-slate-800' :
              i === 2 ? 'bg-amber-600/30 text-amber-900' : 'bg-slate-200 text-slate-700'
            }">#${i + 1}</span>
            <div>
              <p class="font-semibold text-sm text-slate-800 dark:text-slate-100">${dish.name}</p>
              <span class="text-xs text-slate-500">${dish.category} • ${dish.votes} votes</span>
            </div>
          </div>
          <div class="flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-bold px-2.5 py-1 rounded-lg text-sm border border-emerald-200 dark:border-emerald-800/50">
            <span>★</span>
            <span>${dish.rating}</span>
          </div>
        </div>
      `).join("");
    }

    if (bottomContainer && analytics.dishPerformance.needsImprovement) {
      bottomContainer.innerHTML = analytics.dishPerformance.needsImprovement.map(dish => `
        <div class="p-3 rounded-xl bg-rose-50/50 dark:bg-rose-950/20 border border-rose-200/60 dark:border-rose-900/40">
          <div class="flex items-center justify-between">
            <h4 class="font-semibold text-sm text-rose-900 dark:text-rose-200">${dish.name}</h4>
            <div class="flex items-center gap-1 text-rose-600 dark:text-rose-400 font-bold text-xs bg-white dark:bg-slate-900 px-2 py-0.5 rounded-md border border-rose-200">
              <span>★</span>
              <span>${dish.rating}</span>
            </div>
          </div>
          <p class="text-xs text-rose-700/80 dark:text-rose-300/80 mt-1 italic">"${dish.reason}"</p>
        </div>
      `).join("");
    }
  }
}

window.messAnalytics = new MessAnalytics();

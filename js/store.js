/**
 * MessMate Frontend State Store
 * Fetches and mutates shared application state via the backend REST API.
 */
class MessStore {
  constructor() {
    this.data = {
      hostelInfo: {
        name: "Hostel-6",
        totalStudents: 0,
        timings: { ...window.MessHelpers.DEFAULT_MEAL_TIMINGS }
      },
      sessionUser: null,
      weeklyMenu: {},
      myAttendance: {
        date: getLocalDateString(),
        statuses: { breakfast: "attending", lunch: "attending", snacks: "attending", dinner: "attending" }
      },
      polls: [],
      ratings: [],
      feedback: [],
      students: [],
      analytics: null
    };
  }

  getSessionUser() {
    return this.data.sessionUser;
  }

  getHostelInfo() {
    return this.data.hostelInfo;
  }

  getTimings() {
    return this.data.hostelInfo.timings || window.MessHelpers.DEFAULT_MEAL_TIMINGS;
  }

  getWeeklyMenu() {
    return this.data.weeklyMenu;
  }

  getDayMenu(day) {
    return this.data.weeklyMenu[day] || null;
  }

  getPolls() {
    return this.data.polls;
  }

  getRatings() {
    return this.data.ratings;
  }

  getFeedback() {
    return this.data.feedback;
  }

  getStudents() {
    return this.data.students;
  }

  getAnalytics() {
    return this.data.analytics;
  }

  getAttendanceDate() {
    return this.data.myAttendance.date;
  }

  isMealOptedOut(mealType) {
    return this.data.myAttendance.statuses[mealType] === "opted_out";
  }

  async loadMeta() {
    try {
      const meta = await window.messApi.getMeta();
      this.data.hostelInfo = {
        name: meta.hostelName || "Hostel-6",
        totalStudents: Number(meta.totalStudents) || 0,
        timings: meta.timings || window.MessHelpers.DEFAULT_MEAL_TIMINGS
      };
    } catch (err) {
      console.warn("Could not load hostel metadata:", err.message);
    }
  }

  async restoreSession() {
    const token = window.messApi.getToken();
    if (!token) {
      this.data.sessionUser = null;
      return null;
    }

    try {
      const res = await window.messApi.getMe();
      this.data.sessionUser = res.user;
      return res.user;
    } catch (_err) {
      window.messApi.setToken(null);
      this.data.sessionUser = null;
      return null;
    }
  }

  async login(username, password, role) {
    const res = await window.messApi.login(username, password, role);
    window.messApi.setToken(res.token);
    this.data.sessionUser = res.user;
    return res.user;
  }

  async logout() {
    try {
      if (window.messApi.getToken()) {
        await window.messApi.logout();
      }
    } catch (_err) {
      // Proceed to clear local session token even if server already expired it
    } finally {
      window.messApi.setToken(null);
      this.data.sessionUser = null;
      this.data.polls = [];
      this.data.ratings = [];
      this.data.feedback = [];
      this.data.students = [];
      this.data.analytics = null;
    }
  }

  async loadDashboardData(attendanceDate = null) {
    const user = this.data.sessionUser;
    if (!user) return;

    await this.loadMeta();

    if (user.role === "student") {
      const targetDate = attendanceDate || this.data.myAttendance.date || getLocalDateString();
      const [menuRes, attRes, ratingsRes, pollsRes, feedbackRes] = await Promise.all([
        window.messApi.getWeeklyMenu(),
        window.messApi.getMyAttendance(targetDate),
        window.messApi.getRecentRatings(),
        window.messApi.getPolls(),
        window.messApi.getFeedback()
      ]);

      this.data.weeklyMenu = menuRes.weeklyMenu || {};
      if (menuRes.timings) {
        this.data.hostelInfo.timings = menuRes.timings;
      }
      this.data.myAttendance = {
        date: attRes.date || targetDate,
        statuses: attRes.attendance || {}
      };
      this.data.ratings = ratingsRes.ratings || [];
      this.data.polls = pollsRes.polls || [];
      this.data.feedback = feedbackRes.grievances || [];
    } else if (user.role === "admin") {
      const [menuRes, pollsRes, feedbackRes, analyticsRes, studentsRes] = await Promise.all([
        window.messApi.getWeeklyMenu(),
        window.messApi.getPolls(),
        window.messApi.getFeedback(),
        window.messApi.getAnalytics(getLocalDateString()),
        window.messApi.getStudents()
      ]);

      this.data.weeklyMenu = menuRes.weeklyMenu || {};
      if (menuRes.timings) {
        this.data.hostelInfo.timings = menuRes.timings;
      }
      this.data.polls = pollsRes.polls || [];
      this.data.feedback = feedbackRes.grievances || [];
      this.data.analytics = analyticsRes;
      this.data.students = studentsRes.students || [];
      if (typeof analyticsRes.totalStudents === "number") {
        this.data.hostelInfo.totalStudents = analyticsRes.totalStudents;
      }
    }
  }

  async loadAttendanceForDate(dateStr) {
    const res = await window.messApi.getMyAttendance(dateStr);
    this.data.myAttendance = {
      date: res.date,
      statuses: res.attendance
    };
    return this.data.myAttendance;
  }

  async toggleMealAttendance(dateStr, mealType, shouldOptOut) {
    const status = shouldOptOut ? "opted_out" : "attending";
    const res = await window.messApi.toggleAttendance(dateStr, mealType, status);
    this.data.myAttendance.date = res.date;
    this.data.myAttendance.statuses[res.mealType] = res.status;
    return res;
  }

  async addRating(payload) {
    const res = await window.messApi.submitRating(payload);
    this.data.ratings.unshift(res.rating);
    return res.rating;
  }

  async voteInPoll(pollId, optionId) {
    const res = await window.messApi.voteInPoll(pollId, optionId);
    const idx = this.data.polls.findIndex((p) => p.id === pollId);
    if (idx !== -1) {
      this.data.polls[idx] = res.poll;
    }
    return res.poll;
  }

  async createPoll(payload) {
    const res = await window.messApi.createPoll(payload);
    this.data.polls.unshift(res.poll);
    await this.refreshAdminAnalytics();
    return res.poll;
  }

  async togglePollStatus(pollId) {
    const res = await window.messApi.togglePollStatus(pollId);
    const idx = this.data.polls.findIndex((p) => p.id === pollId);
    if (idx !== -1) {
      this.data.polls[idx] = res.poll;
    }
    await this.refreshAdminAnalytics();
    return res.poll;
  }

  async deletePoll(pollId) {
    await window.messApi.deletePoll(pollId);
    this.data.polls = this.data.polls.filter((p) => p.id !== pollId);
    await this.refreshAdminAnalytics();
  }

  async addFeedback(payload) {
    const res = await window.messApi.submitFeedback(payload);
    this.data.feedback.unshift(res.grievance);
    return res.grievance;
  }

  async updateFeedbackStatus(id, payload) {
    const res = await window.messApi.updateFeedbackStatus(id, payload);
    const idx = this.data.feedback.findIndex((f) => f.id === id);
    if (idx !== -1) {
      this.data.feedback[idx] = res.grievance;
    }
    await this.refreshAdminAnalytics();
    return res.grievance;
  }

  async updateMealMenu(day, mealType, updatedDetails) {
    const res = await window.messApi.updateMenuSlot(day, mealType, updatedDetails);
    if (!this.data.weeklyMenu[day]) {
      this.data.weeklyMenu[day] = {};
    }
    this.data.weeklyMenu[day][mealType] = {
      items: res.items,
      specialTag: res.specialTag,
      updatedAt: res.updatedAt
    };
    return res;
  }

  async createStudentAccount(payload) {
    const res = await window.messApi.createStudent(payload);
    this.data.students.unshift(res.student);
    await this.refreshAdminAnalytics();
    return res.student;
  }

  async refreshAdminAnalytics() {
    if (this.data.sessionUser?.role !== "admin") return;
    const analytics = await window.messApi.getAnalytics(getLocalDateString());
    this.data.analytics = analytics;
    if (typeof analytics.totalStudents === "number") {
      this.data.hostelInfo.totalStudents = analytics.totalStudents;
    }
  }
}

window.messStore = new MessStore();

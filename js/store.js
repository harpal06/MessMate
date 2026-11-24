/**
- Smart Hostel Mess Management System
- Store & State Management Module (With Authentication & Simplified Models)
 */

const STORAGE_KEY = "MESSMATE_HOSTEL6_DATA_V4";

class MessStore {
  constructor() {
    this.subscribers = [];
    this.data = this.loadData();
  }
   
loadData() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);

    let data;

    if (stored) {
      data = JSON.parse(stored);
    } else {
      data = JSON.parse(JSON.stringify(INITIAL_MESS_DATA));
    }

    // Find the demo student's ID
    const demoStudentId =
      data.accounts?.find(account => account.username === "student")?.id
      || "STU202488";

    // Migrate old poll vote records
    if (Array.isArray(data.polls)) {
      data.polls.forEach(poll => {
        // Preserve existing votes
        if (!poll.votesByStudent) {
          poll.votesByStudent = {};
        }

        // Transfer the old demo student's vote
        if (
          poll.userVoted &&
          !poll.votesByStudent[demoStudentId]
        ) {
          poll.votesByStudent[demoStudentId] = poll.userVoted;
        }

        // Remove the old field only after transferring its value
        if (poll.userVoted) {
          delete poll.userVoted;
        }
      });
    }

    // Save migrated data
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));

    return data;

  } catch (e) {
    console.warn("Could not read from LocalStorage, loading seed data", e);

    const seed = JSON.parse(JSON.stringify(INITIAL_MESS_DATA));
    this.saveData(seed);
    return seed;
  }
}


  saveData(dataToSave = null) {
    if (dataToSave) {
      this.data = dataToSave;
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch (e) {
      console.error("Failed to save to LocalStorage", e);
    }
    this.notify();
  }

  subscribe(callback) {
    this.subscribers.push(callback);
    return () => {
      this.subscribers = this.subscribers.filter(cb => cb !== callback);
    };
  }

  notify() {
    this.subscribers.forEach(cb => {
      try {
        cb(this.data);
      } catch (err) {
        console.error("Subscriber notification error", err);
      }
    });
  }

  resetDefaults() {
    const seed = JSON.parse(JSON.stringify(INITIAL_MESS_DATA));
    this.saveData(seed);
    return this.data;
  }

  // --- Authentication Methods ---
  login(username, password, role) {
    const account = this.data.accounts.find(
      acc => acc.username.toLowerCase() === username.trim().toLowerCase() &&
             acc.password === password.trim() &&
             acc.role === role
    );

    if (account) {
      this.data.sessionUser = { ...account };
      this.saveData();
      return this.data.sessionUser;
    }
    return null;
  }

  logout() {
    this.data.sessionUser = null;
    this.saveData();
  }

  getSessionUser() {
    return this.data.sessionUser;
  }

  // --- Meal Schedule Methods ---
  getWeeklyMenu() {
    return this.data.weeklyMenu;
  }

  getDayMenu(day) {
    return this.data.weeklyMenu[day] || null;
  }

  updateMealMenu(day, mealType, updatedDetails) {
    if (this.data.weeklyMenu[day] && this.data.weeklyMenu[day][mealType]) {
      this.data.weeklyMenu[day][mealType] = {
        ...this.data.weeklyMenu[day][mealType],
        ...updatedDetails
      };
      this.saveData();
      return true;
    }
    return false;
  }

  // --- Attendance Opt-In / Opt-Out ---
  toggleMealAttendance(dateStr, mealType, isOptedOut, studentId = null) {
    const user = this.getSessionUser();
    const id = studentId || (user ? user.id : "STU202488");

    if (!this.data.dailyOptOuts) {
      this.data.dailyOptOuts = {};
    }
    if (!this.data.dailyOptOuts[id]) {
      this.data.dailyOptOuts[id] = {};
    }
    if (!this.data.dailyOptOuts[id][dateStr]) {
      this.data.dailyOptOuts[id][dateStr] = {};
    }

    this.data.dailyOptOuts[id][dateStr][mealType] = isOptedOut;

    this.recalculateAttendanceStats();
    this.saveData();
    return this.data.dailyOptOuts[id][dateStr][mealType];
  }

  getAttendanceStatus(dateStr, mealType, studentId = null) {
    const user = this.getSessionUser();
    const id = studentId || (user ? user.id : "STU202488");

    if (this.data.dailyOptOuts && this.data.dailyOptOuts[id] && this.data.dailyOptOuts[id][dateStr]) {
      return !!this.data.dailyOptOuts[id][dateStr][mealType];
    }
    return false;
  }

  recalculateAttendanceStats() {
    let totalOptedOutBreakfast = 28;
    let totalOptedOutLunch = 22;
    let totalOptedOutSnacks = 52;
    let totalOptedOutDinner = 24;

    const today = getLocalDateString();
    const user = this.getSessionUser();
    if (user && this.data.dailyOptOuts && this.data.dailyOptOuts[user.id] && this.data.dailyOptOuts[user.id][today]) {
      const todayOpts = this.data.dailyOptOuts[user.id][today];
      if (todayOpts.breakfast) totalOptedOutBreakfast++;
      if (todayOpts.lunch) totalOptedOutLunch++;
      if (todayOpts.snacks) totalOptedOutSnacks++;
      if (todayOpts.dinner) totalOptedOutDinner++;
    }

    const totalStudents = this.data.hostelInfo.totalStudents || 200;
    this.data.analytics.todayAttendance = {
      breakfast: {
        expected: totalStudents,
        optedOut: totalOptedOutBreakfast,
        attended: totalStudents - totalOptedOutBreakfast
      },
      lunch: {
        expected: totalStudents,
        optedOut: totalOptedOutLunch,
        attended: totalStudents - totalOptedOutLunch
      },
      snacks: {
        expected: totalStudents,
        optedOut: totalOptedOutSnacks,
        attended: totalStudents - totalOptedOutSnacks
      },
      dinner: {
        expected: totalStudents,
        optedOut: totalOptedOutDinner,
        attended: totalStudents - totalOptedOutDinner
      }
    };
  }

  // --- Polls Management ---
  getPolls() {
    return this.data.polls;
  }

  getStudentVote(pollId, studentId) {
    const poll = this.data.polls.find(p => p.id === pollId);
    if (!poll || !studentId) return null;
    return poll.votesByStudent?.[studentId] || null;
  }

  voteInPoll(pollId, optionId) {
    const poll = this.data.polls.find(p => p.id === pollId);
    const user = this.getSessionUser();
    const voterId = user && (user.id || user.username);

    if (!poll || poll.status !== "active" || !voterId) {
      return false;
    }

    if (!poll.votesByStudent) {
      poll.votesByStudent = {};
    }

    if (poll.votesByStudent[voterId]) {
      return false;
    }

    const selectedOpt = poll.options.find(o => o.id === optionId);
    if (!selectedOpt) return false;

    poll.votesByStudent[voterId] = optionId;
    selectedOpt.votes++;
    poll.totalVotes++;

    this.saveData();
    return true;
  }

  createPoll(pollData) {
    const user = this.getSessionUser();
    const newId = `POLL-${Math.floor(100 + Math.random() * 900)}`;
    const newPoll = {
      id: newId,
      title: pollData.title,
      description: pollData.description,
      category: pollData.category || "General",
      createdBy: (user ? user.name : "Hostel Admin") + " (" + (user && user.role === 'admin' ? 'Admin' : 'Student') + ")",
      createdAt: getLocalDateString(),
      expiresAt: pollData.expiresAt || new Date(Date.now() + 7 * 86400000).toISOString(),
      status: "active",
      totalVotes: 0,
      votesByStudent: {},
      options: (pollData.options || []).map((optText, idx) => ({
        id: `OPT-${idx + 1}`,
        text: optText,
        votes: 0
      }))
    };
    this.data.polls.unshift(newPoll);
    this.saveData();
    return newPoll;
  }

  togglePollStatus(pollId) {
    const poll = this.data.polls.find(p => p.id === pollId);
    if (poll) {
      poll.status = poll.status === 'active' ? 'closed' : 'active';
      this.saveData();
      return poll.status;
    }
    return null;
  }

  deletePoll(pollId) {
    this.data.polls = this.data.polls.filter(p => p.id !== pollId);
    this.saveData();
  }

  // --- Ratings Management ---
  getRatings() {
    return this.data.ratings;
  }

  addRating(ratingData) {
    const user = this.getSessionUser() || { id: "STU202488", name: "Disha Patel" };
    const scores = ratingData.scores;
    const avg = +(
      (scores.taste + scores.hygiene + scores.quantity + scores.service) / 4
    ).toFixed(2);

    const newRating = {
      id: `RAT-${Math.floor(500 + Math.random() * 500)}`,
      date: ratingData.date || getLocalDateString(),
      mealType: ratingData.mealType,
      dishSummary: ratingData.dishSummary || "Mess Meal",
      studentId: user.id,
      studentName: user.name,
      scores: scores,
      average: avg,
      comment: ratingData.comment || "",
      timestamp: new Date().toISOString()
    };

    this.data.ratings.unshift(newRating);

    const allAverages = this.data.ratings.map(r => r.average);
    const overall = allAverages.reduce((a, b) => a + b, 0) / allAverages.length;
    this.data.analytics.weeklySatisfactionRate = +overall.toFixed(2);

    this.saveData();
    return newRating;
  }

  // --- Feedback Management ---
  getFeedback() {
    return this.data.feedback;
  }

  addFeedback(feedbackData) {
    const user = this.getSessionUser() || { id: "STU202488", name: "Disha Patel", room: "6304" };
    const newFeedback = {
      id: `FB-${Math.floor(900 + Math.random() * 900)}`,
      studentId: user.id,
      studentName: user.name,
      room: user.room || "Room N/A",
      category: feedbackData.category,
      subject: feedbackData.subject,
      message: feedbackData.message,
      status: "Open",
      priority: feedbackData.priority || "Medium",
      createdAt: new Date().toISOString(),
      adminResponse: null,
      resolvedAt: null
    };

    this.data.feedback.unshift(newFeedback);
    this.saveData();
    return newFeedback;
  }

  updateFeedbackStatus(id, newStatus, adminResponse = null) {
    const item = this.data.feedback.find(f => f.id === id);
    if (item) {
      item.status = newStatus;
      if (adminResponse !== null) {
        item.adminResponse = adminResponse;
      }
      if (newStatus === 'Resolved') {
        item.resolvedAt = new Date().toISOString();
      }
      this.saveData();
      return true;
    }
    return false;
  }

  getAnalytics() {
    return this.data.analytics;
  }
}

window.messStore = new MessStore();
/**
 * MessMate REST API Client
 * Handles authenticated HTTP requests to the Express backend.
 */
class MessApiClient {
  constructor() {
    this.tokenKey = "MESSMATE_AUTH_TOKEN";
  }

  getBaseUrl() {
    return (window.MESSMATE_CONFIG && window.MESSMATE_CONFIG.API_BASE_URL) || "http://localhost:5000/api";
  }

  getToken() {
    try {
      return sessionStorage.getItem(this.tokenKey);
    } catch (_e) {
      return null;
    }
  }

  setToken(token) {
    try {
      if (token) {
        sessionStorage.setItem(this.tokenKey, token);
      } else {
        sessionStorage.removeItem(this.tokenKey);
      }
    } catch (_e) {
      // Ignore storage errors in restricted contexts
    }
  }

  async request(path, options = {}) {
    const url = `${this.getBaseUrl()}${path}`;
    const token = this.getToken();

    const headers = {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    };

    let response;
    try {
      response = await fetch(url, {
        method: options.method || "GET",
        headers,
        body: options.body ? JSON.stringify(options.body) : undefined
      });
    } catch (_networkErr) {
      const err = new Error("Unable to reach MessMate server. Please ensure the backend is running.");
      err.status = 0;
      throw err;
    }

    if (options.rawResponse) {
      if (!response.ok) {
        let message = `Request failed (${response.status})`;
        try {
          const errJson = await response.json();
          if (errJson && errJson.error) message = errJson.error;
        } catch (_ignore) {
          // Non-JSON error body
        }
        const err = new Error(message);
        err.status = response.status;
        throw err;
      }
      return response;
    }

    let data = null;
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      data = await response.json();
    } else {
      const text = await response.text();
      data = text ? { message: text } : {};
    }

    if (!response.ok) {
      const err = new Error((data && data.error) || `Request failed with status ${response.status}`);
      err.status = response.status;
      err.data = data;
      throw err;
    }

    return data;
  }

  // Meta & Auth
  getMeta() {
    return this.request("/meta");
  }

  login(username, password, role) {
    return this.request("/auth/login", {
      method: "POST",
      body: { username, password, role }
    });
  }

  logout() {
    return this.request("/auth/logout", { method: "POST" });
  }

  getMe() {
    return this.request("/auth/me");
  }

  // Admin Student Account Management
  getStudents() {
    return this.request("/users/students");
  }

  createStudent(studentPayload) {
    return this.request("/users/students", {
      method: "POST",
      body: studentPayload
    });
  }

  // Menu
  getWeeklyMenu() {
    return this.request("/menu/weekly");
  }

  updateMenuSlot(day, mealType, payload) {
    return this.request(`/menu/${encodeURIComponent(day)}/${encodeURIComponent(mealType)}`, {
      method: "PUT",
      body: payload
    });
  }

  // Attendance
  getMyAttendance(dateStr) {
    const query = dateStr ? `?date=${encodeURIComponent(dateStr)}` : "";
    return this.request(`/attendance/my${query}`);
  }

  toggleAttendance(date, mealType, status) {
    return this.request("/attendance/toggle", {
      method: "POST",
      body: { date, mealType, status }
    });
  }

  // Ratings
  getRecentRatings() {
    return this.request("/ratings/recent");
  }

  submitRating(payload) {
    return this.request("/ratings", {
      method: "POST",
      body: payload
    });
  }

  // Polls
  getPolls() {
    return this.request("/polls");
  }

  voteInPoll(pollId, optionId) {
    return this.request(`/polls/${encodeURIComponent(pollId)}/vote`, {
      method: "POST",
      body: { optionId }
    });
  }

  createPoll(payload) {
    return this.request("/polls", {
      method: "POST",
      body: payload
    });
  }

  togglePollStatus(pollId) {
    return this.request(`/polls/${encodeURIComponent(pollId)}/status`, {
      method: "PATCH"
    });
  }

  deletePoll(pollId) {
    return this.request(`/polls/${encodeURIComponent(pollId)}`, {
      method: "DELETE"
    });
  }

  // Grievances
  getFeedback() {
    return this.request("/feedback");
  }

  submitFeedback(payload) {
    return this.request("/feedback", {
      method: "POST",
      body: payload
    });
  }

  updateFeedbackStatus(id, payload) {
    return this.request(`/feedback/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      body: payload
    });
  }

  downloadFeedbackCsv() {
    return this.request("/feedback/export", { rawResponse: true });
  }

  // Admin Analytics
  getAnalytics(dateStr) {
    const query = dateStr ? `?date=${encodeURIComponent(dateStr)}` : "";
    return this.request(`/analytics${query}`);
  }
}

window.messApi = new MessApiClient();

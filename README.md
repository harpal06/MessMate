# 🍽️ MessMate - Smart Hostel Mess Management System

> MessMate is a frontend-based hostel mess management prototype designed to connect students with mess administration. It provides meal information, attendance declarations, meal ratings, student polls, and grievance management through separate student and admin dashboards.

This project is developed as an academic prototype. It uses HTML, CSS, and JavaScript, with browser LocalStorage for data persistence.

---

## 🌟 Key Features

### 🎓 1. Student Portal
* **Demo Login**: Separate student and admin login using predefined demo credentials.
* **Meal Status & Timings**: Displays the current meal status and scheduled timings for Breakfast, Lunch, Snacks, and Dinner.
* **Attendance Declaration (Opt-In / Opt-Out)**: Students can declare meal attendance ahead of time (Attending vs Skipping).
* **7-Day Rotating Menu**: Comprehensive weekly view detailing breakfast, lunch, snacks, and dinner with chef special badges.
* **Multi-Factor Meal Rating**: Students rate meals on four dimensions: **Taste**, **Hygiene**, **Quantity**, and **Service**, accompanied by comments.
* **Democratic Food Polls**: Poll voting on weekend specials and timing adjustments.
* **Grievance & Suggestion Desk**: Direct ticketing system categorized by Food Quality, Hygiene, Timings, and Facilities with status tracking (`Open`, `In Progress`, `Resolved`) and official Warden replies.

---

### 🏢 2. Mess Administration & Warden Dashboard
* **Demo Admin Login**: Access the administration dashboard using predefined demo credentials.
* **Executive KPI Cards**: Live tracking of weekly satisfaction scores (out of 5.0 ★), total residents (200 Boarders), open grievances, and active polls.
* **Attendance Headcount Chart (Chart.js)**: Visual comparison of attending students vs. registered opt-outs across all 4 meal slots.
* **Satisfaction Trajectory**: Longitudinal tracking of daily meal feedback to isolate drop-offs in food quality.
* **Dish Sentiment Leaderboard**:
  * 🏆 **Top 5 Most Loved Dishes** (e.g. Hyderabadi Biryani, Paneer Butter Masala)
  * ⚠️ **Bottom Dishes Requiring Recipe Revision** (e.g. Tori/Gourd curry, dry Upma)
* **Weekly Menu Editor**: Update meal items and special tags for any day and meal slot.
* **Polls Studio**: Author, launch, and archive student polls with custom options.
* **Grievance Resolution Desk**: Review student complaints, prioritize tickets, update statuses, and publish official responses.

---

## 🛠️ Technology & Project Scope

* **Frontend:** HTML, CSS, JavaScript
* **Data Storage:** Browser LocalStorage
* **Charts:** Chart.js (where used in the dashboard)
* **Authentication:** Demonstration login only; not production-secure authentication.
* **Backend:** No server-side backend or live database is currently implemented.

The application is intended for academic demonstration. Sample records are demonstration data and do not represent actual hostel records. Data is stored in the browser where the application is opened.

## 🚀 Quick Start Guide

### Direct Launch
1. Extract the project folder.
2. Open the project folder in File Explorer.
3. Double-click `launch.bat` or open `index.html` in a browser.
4. Log in using the demo buttons or credentials below:
   * **Student**: Username `student`, Password `123`
   * **Warden / Admin**: Username `admin`, Password `123`

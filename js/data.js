/**
 * Smart Hostel Mess Management System
 * Seed Data & Configuration (Streamlined)
 */

function getLocalDateString() {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

const INITIAL_MESS_DATA = {
  hostelInfo: {
    name: "Hostel-6",
    totalStudents: 200,
    messWarden: "Dr. Archana",
    cateringManager: "Sunita Patil",
    contactEmail: "mess.hostel6@campus.edu",
    contactPhone: "+91 98765 43210",
    timings: {
      breakfast: "08:30 AM - 10:00 AM",
      lunch: "12:30 PM - 02:00 PM",
      snacks: "05:30 PM - 06:30 PM",
      dinner: "07:45 PM - 09:30 PM"
    }
  },

  // Registered Accounts for Login
  accounts: [
    {
      username: "student",
      password: "123",
      id: "STU202488",
      name: "Disha Patel",
      room: "6304",
      rollNo: "CS21B042",
      role: "student",
      email: "disha.p@campus.edu"
    },
    {
      username: "admin",
      password: "123",
      id: "ADM001",
      name: "Dr. Archana",
      room: "Warden Quarters",
      rollNo: "FAC-01",
      role: "admin",
      email: "warden.hostel6@campus.edu"
    }
  ],

  // Currently Authenticated Session (null when logged out)
  sessionUser: null,

  // Weekly Menu Schedule (Without allergen warnings)
  weeklyMenu: {
    Monday: {
      breakfast: {
        items: [ "Poha with Sev", "Tea / Coffee / Milk" ],
      },
      lunch: {
        items: ["Steamed Basmati Rice", "Dal", "Rajma", "Raita", "Roti", "Salad"],
      },
      snacks: {
        items: ["Aaloo Vada/Kachori ", "Chutney", "Tea"],
      },
      dinner: {
        items: ["Steamed Basmati Rice", "Dal", "Roti", "Salad", "Mix Aaloo veg"],
      }
    },
    Tuesday: {
      breakfast: {
        items: ["Idli", "Coconut Chutney", "Sambar", "Tea"],
      },
      lunch: {
        items: ["Steamed Basmati Rice", "Curry", "Roti", "Salad", "Aaloo ki Sabzi/Bhindi", "Fryums"],
      },
      snacks: {
        items: ["Pasta", "aaloo Tikki", "Tea"],
      },
      dinner: {
        items: ["Steamed Basmati Rice", "Dal", "Roti", "Salad", "Sev Tamatar ki Sabzi"],
      }
    },
    Wednesday: {
      breakfast: {
        items: ["Upma", "Chole Kulche", "Coffee & Tea"],
      },
      lunch: {
        items: ["Steamed Basmati Rice", "Dal", "Roti", "Salad", "Aaloo Matar/Paneer"],
      },
      snacks: {
        items: ["Sandwich", "Pakodi", "Tea"],
      },
      dinner: {
        items: ["Steamed Basmati Rice", "Dal", "Roti", "Salad", "Kofte", "Sweet"],
      }
    },
    Thursday: {
      breakfast: {
        items: ["Aaloo Paratha", "Curd", "Tea & Coffee"],
      },
      lunch: {
        items: ["Steamed Basmati Rice", "Dal", "Roti", "Salad", "Burbati Aaloo", "Kaddu"],
      },
      snacks: {
        items: ["Fried Rice", "Chowmine/Cutlet", "Tea"],
      },
      dinner: {
        items: ["Chole Bhature", "Salad"],
      }
    },
    Friday: {
      breakfast: {
        items: ["Aaloo ki sabzi", "Puri", "Tea, Milk, Coffee"],
      },
      lunch: {
        items: ["Steamed Basmati Rice", "Dal", "Roti", "Salad", "Raita", "Loki/Soya Badi"],    
      },
      snacks: {
        items: ["Dhokla with Green Chilli", "Tea"],
      },
      dinner: {
        items: ["Steamed Basmati Rice", "Dal", "Roti/Puri", "Salad", "Aaloo Matar"],
      }
    },
    Saturday: {
      breakfast: {
        items: ["Uttapam (Onion/Tomato)", "Coconut Chutney & Tomato Chutney", "Tea & Coffee"],
      },
      lunch: {
        items: ["Steamed Basmati Rice", "Dal", "Roti", "Salad", "aaloo Gobhi", "Mix Veg"],
      },
      snacks: {
        items: ["Pav Bhaji with Butter Pav", "Chopped Onions & Lemon", "Ginger Tea", "Paani Puri"],
      },
      dinner: {
        items: ["Steamed Basmati Rice", "Dal", "Roti", "Salad", "Seasonal Sabzi"],
      }
    },
    Sunday: {
      breakfast: {
        items: ["Sewai", "Tea & Coffee", "Fruit"],
      },
      lunch: {
        items: ["Steamed Basmati Rice", "Dal Bati", "Salad"],
      },
      snacks: {
        items: ["Bhel Puri", "Tea"],
      },
      dinner: {
        items: ["Steamed Basmati Rice", "Dal", "Roti", "Salad", "Chole", "Sweet"],
      }
    }
  },

  // Attendance Opt-Outs for Students
  dailyOptOuts: {
    // "STU202488": { "YYYY-MM-DD": { breakfast: false, lunch: true, ... } }
  },

  // Live and Past Polls (Scaled for 200 residents)
  polls: [
    {
      id: "POLL-101",
      title: "Sunday Grand Dinner Special Menu",
      description: "Vote for the marquee main course and dessert combination for this coming Sunday feast!",
      category: "Special Menu",
      createdBy: "Mess Committee",
      createdAt: "2026-11-08",
      expiresAt: "2026-11-28T20:00:00",
      status: "active",
      totalVotes: 168,
      votesByStudent: {
     "STU202488": "OPT-2"
     },
      options: [
        { id: "OPT-1", text: "Hyderabadi Dum Biryani with Gulab Jamun", votes: 72 },
        { id: "OPT-2", text: "Paneer Lababdar with Rasmalai", votes: 76 },
        { id: "OPT-3", text: "Mexican Taco & Quesadilla Fiesta with Churros", votes: 20 }
      ]
    },
    {
      id: "POLL-102",
      title: "Breakfast Timing Shift during Exam Season",
      description: "Should Sunday breakfast timings be extended by 45 minutes (till 10:15 AM) during midterm examinations?",
      category: "Timings",
      createdBy: "Hostel Warden",
      createdAt: "2026-11-06",
      expiresAt: "2026-11-30T18:00:00",
      status: "active",
      totalVotes: 154,
      votesByStudent: {
      "STU202488": "OPT-YES"
      },
      options: [
        { id: "OPT-YES", text: "Yes, extend till 10:15 AM", votes: 132 },
        { id: "OPT-NO", text: "No, keep current schedule (till 9:30 AM)", votes: 22 }
      ]
    },
    {
      id: "POLL-103",
      title: "Healthy Snack Replacement Trial",
      description: "Would you prefer replacing deep-fried snacks twice a week with fruit bowls, sprouts chaat, or roasted makhanas?",
      category: "Nutrition",
      createdBy: "Sports & Health Secretary",
      createdAt: "2026-11-01",
      expiresAt: "2026-11-07T22:00:00",
      status: "closed",
      totalVotes: 178,
      votesByStudent: {
      "STU202488": "OPT-ALT"
      },
      options: [
        { id: "OPT-ALT", text: "Yes, 2 days healthy alternating snacks", votes: 128 },
        { id: "OPT-TRAD", text: "Keep classic snacks (Samosa, Cutlet, Pakora)", votes: 50 }
      ]
    }
  ],

  // Recent Meal Ratings
  ratings: [
    {
      id: "RAT-501",
      date: "2026-11-21",
      mealType: "lunch",
      dishSummary: "Dal Tadka, Paneer Butter Masala, Phulka",
      studentId: "STU202488",
      studentName: "Disha Patel",
      scores: { taste: 4.5, hygiene: 5.0, quantity: 4.0, service: 4.5 },
      average: 4.5,
      comment: "Paneer was fresh and gravy was well seasoned. Great improvement!",
      timestamp: "2026-11-21T14:15:00"
    },
    {
      id: "RAT-502",
      date: "2026-11-21",
      mealType: "lunch",
      dishSummary: "Dal Tadka, Paneer Butter Masala, Phulka",
      studentId: "STU202412",
      studentName: "Meera Nair",
      scores: { taste: 4.0, hygiene: 4.5, quantity: 4.0, service: 4.0 },
      average: 4.1,
      comment: "Good lunch, rotis were soft and served warm.",
      timestamp: "2026-11-21T13:50:00"
    },
    {
      id: "RAT-503",
      date: "2026-11-21",
      mealType: "breakfast",
      dishSummary: "Aloo Paratha, Curd & Poha",
      studentId: "STU202399",
      studentName: "Rhea Varma",
      scores: { taste: 3.5, hygiene: 4.0, quantity: 4.0, service: 3.0 },
      average: 3.6,
      comment: "Paratha stuffing was tasty, curd was thick and chilled.",
      timestamp: "2026-11-21T09:10:00"
    },
    {
      id: "RAT-504",
      date: "2026-11-20",
      mealType: "dinner",
      dishSummary: "Paneer Tikka Masala & Roomali Roti",
      studentId: "STU202488",
      studentName: "Disha Patel",
      scores: { taste: 4.8, hygiene: 4.8, quantity: 4.5, service: 4.7 },
      average: 4.7,
      comment: "Dinner was fantastic! Paan kulfi was an awesome touch.",
      timestamp: "2026-11-20T21:30:00"
    }
  ],

  // Student Feedback & Grievances
  feedback: [
    {
      id: "FB-901",
      studentId: "STU202488",
      studentName: "Disha Patel",
      room: "6304",
      category: "Food Quality",
      subject: "Water dispenser near Counter 2 needs filter replacement",
      message: "The cold water dispenser near counter 2 has slight mineral taste. Kindly inspect the filter candle.",
      status: "Resolved",
      priority: "High",
      createdAt: "2026-11-19T11:20:00",
      adminResponse: "Maintenance team inspected the RO unit and replaced the filter cartridge. Water TDS verified at 110 ppm.",
      resolvedAt: "2026-11-20T15:00:00"
    },
    {
      id: "FB-902",
      studentId: "STU202490",
      studentName: "Nikita Joshi",
      room: "6208",
      category: "Timings & Queue",
      subject: "Rush hour queue management during 1:15 PM lunch peak",
      message: "Both chapati counters get bottlenecked between 1:10 PM and 1:40 PM. Adding a third self-service hot case for rotis will cut wait times.",
      status: "Open",
      priority: "Medium",
      createdAt: "2026-11-21T13:40:00",
      adminResponse: null,
      resolvedAt: null
    },
    {
      id: "FB-903",
      studentId: "STU202405",
      studentName: "Divya Krishnan",
      room: "B-105",
      category: "Menu Variety",
      subject: "Increase fresh fruit options during breakfast",
      message: "Could we have apples, oranges, or seasonal fruits in weekly breakfast rotation?",
      status: "In Progress",
      priority: "Low",
      createdAt: "2026-11-21T08:30:00",
      adminResponse: "Procurement manager has arranged seasonal fruits to be served thrice a week.",
      resolvedAt: null
    }
  ],

  // Basic Operational Analytics
  analytics: {
    weeklySatisfactionRate: 4.38,
    todayAttendance: {
      breakfast: { expected: 200, optedOut: 28, attended: 172 },
      lunch: { expected: 200, optedOut: 22, attended: 178 },
      snacks: { expected: 200, optedOut: 52, attended: 148 },
      dinner: { expected: 200, optedOut: 24, attended: 176 }
    },
    dishPerformance: {
      topLoved: [
        { name: "Hyderabadi Dum Biryani", rating: 4.85, votes: 380, category: "Lunch" },
        { name: "Paneer Butter Masala", rating: 4.72, votes: 410, category: "Lunch/Dinner" },
        { name: "Masala Dosa & Sambar", rating: 4.68, votes: 395, category: "Breakfast" },
        { name: "Paan Kulfi & Gulab Jamun", rating: 4.65, votes: 360, category: "Dessert" },
        { name: "Chole Bhature", rating: 4.58, votes: 370, category: "Lunch" }
      ],
      needsImprovement: [
        { name: "Upma with Groundnuts", rating: 3.10, votes: 290, reason: "Too dry, requests for more veggies" },
        { name: "Tinda / Tori Curry (Gourd)", rating: 2.85, votes: 340, reason: "Unpopular vegetable, high left-overs" },
        { name: "Boiled Egg Curry Gravy", rating: 3.25, votes: 210, reason: "Gravy watery, inconsistent spice" },
        { name: "Moong Dal Khichdi", rating: 3.35, votes: 270, reason: "Overcooked, requests for tadka" }
      ]
    },
    dailyRatingTrends: [
      { day: "Mon", rating: 4.2 },
      { day: "Tue", rating: 4.1 },
      { day: "Wed", rating: 4.3 },
      { day: "Thu", rating: 4.2 },
      { day: "Fri", rating: 4.5 },
      { day: "Sat", rating: 4.0 },
      { day: "Sun", rating: 4.8 }
    ]
  }
};

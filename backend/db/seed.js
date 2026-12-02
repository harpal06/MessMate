const bcrypt = require("bcrypt");
const { pool, getClient } = require("../config/db");

const BCRYPT_ROUNDS = 10;

const WEEKLY_MENU_SEED = {
  Monday: {
    breakfast: { items: ["Poha with Sev", "Tea / Coffee / Milk"], specialTag: null },
    lunch: { items: ["Steamed Basmati Rice", "Dal", "Rajma", "Raita", "Roti", "Salad"], specialTag: null },
    snacks: { items: ["Aaloo Vada/Kachori", "Chutney", "Tea"], specialTag: null },
    dinner: { items: ["Steamed Basmati Rice", "Dal", "Roti", "Salad", "Mix Aaloo Veg"], specialTag: null }
  },
  Tuesday: {
    breakfast: { items: ["Idli", "Coconut Chutney", "Sambar", "Tea"], specialTag: "South Indian" },
    lunch: { items: ["Steamed Basmati Rice", "Curry", "Roti", "Salad", "Aaloo ki Sabzi/Bhindi", "Fryums"], specialTag: null },
    snacks: { items: ["Pasta", "Aaloo Tikki", "Tea"], specialTag: null },
    dinner: { items: ["Steamed Basmati Rice", "Dal", "Roti", "Salad", "Sev Tamatar ki Sabzi"], specialTag: null }
  },
  Wednesday: {
    breakfast: { items: ["Upma", "Chole Kulche", "Coffee & Tea"], specialTag: null },
    lunch: { items: ["Steamed Basmati Rice", "Dal", "Roti", "Salad", "Aaloo Matar/Paneer"], specialTag: "Chef's Special" },
    snacks: { items: ["Sandwich", "Pakodi", "Tea"], specialTag: null },
    dinner: { items: ["Steamed Basmati Rice", "Dal", "Roti", "Salad", "Kofte", "Sweet"], specialTag: null }
  },
  Thursday: {
    breakfast: { items: ["Aaloo Paratha", "Curd", "Tea & Coffee"], specialTag: null },
    lunch: { items: ["Steamed Basmati Rice", "Dal", "Roti", "Salad", "Burbati Aaloo", "Kaddu"], specialTag: null },
    snacks: { items: ["Fried Rice", "Chowmein/Cutlet", "Tea"], specialTag: null },
    dinner: { items: ["Chole Bhature", "Salad"], specialTag: "Punjabi Night" }
  },
  Friday: {
    breakfast: { items: ["Aaloo ki Sabzi", "Puri", "Tea, Milk, Coffee"], specialTag: null },
    lunch: { items: ["Steamed Basmati Rice", "Dal", "Roti", "Salad", "Raita", "Loki/Soya Badi"], specialTag: null },
    snacks: { items: ["Dhokla with Green Chilli", "Tea"], specialTag: null },
    dinner: { items: ["Steamed Basmati Rice", "Dal", "Roti/Puri", "Salad", "Aaloo Matar"], specialTag: null }
  },
  Saturday: {
    breakfast: { items: ["Uttapam (Onion/Tomato)", "Coconut Chutney & Tomato Chutney", "Tea & Coffee"], specialTag: null },
    lunch: { items: ["Steamed Basmati Rice", "Dal", "Roti", "Salad", "Aaloo Gobhi", "Mix Veg"], specialTag: null },
    snacks: { items: ["Pav Bhaji with Butter Pav", "Chopped Onions & Lemon", "Ginger Tea", "Paani Puri"], specialTag: "Street Special" },
    dinner: { items: ["Steamed Basmati Rice", "Dal", "Roti", "Salad", "Seasonal Sabzi"], specialTag: null }
  },
  Sunday: {
    breakfast: { items: ["Sewai", "Tea & Coffee", "Fruit"], specialTag: null },
    lunch: { items: ["Steamed Basmati Rice", "Dal Bati", "Salad"], specialTag: "Sunday Special" },
    snacks: { items: ["Bhel Puri", "Tea"], specialTag: null },
    dinner: { items: ["Steamed Basmati Rice", "Dal", "Roti", "Salad", "Chole", "Sweet"], specialTag: "Sunday Feast" }
  }
};

function offsetDateStr(daysOffset) {
  const d = new Date(Date.now() + daysOffset * 86400000);
  return d.toISOString().slice(0, 10);
}

function offsetIso(daysOffset) {
  return new Date(Date.now() + daysOffset * 86400000).toISOString();
}

async function seedDatabase() {
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "Admin@Hostel6!2026";
  const studentPassword = process.env.SEED_STUDENT_PASSWORD || "Student@Hostel6!2026";

  const adminHash = await bcrypt.hash(adminPassword, BCRYPT_ROUNDS);
  const studentHash = await bcrypt.hash(studentPassword, BCRYPT_ROUNDS);

  const client = await getClient();
  try {
    await client.query("BEGIN");

    // 1. Seed Users (1 Admin + 4 Sample Students)
    const users = [
      {
        id: "ADM001",
        username: "warden",
        passwordHash: adminHash,
        rollNumber: "FAC-01",
        fullName: "Dr. Archana",
        email: "warden.hostel6@campus.edu",
        roomNumber: "Warden Quarters",
        role: "admin"
      },
      {
        id: "STU202488",
        username: "disha",
        passwordHash: studentHash,
        rollNumber: "CS21B042",
        fullName: "Disha Patel",
        email: "disha.p@campus.edu",
        roomNumber: "6304",
        role: "student"
      },
      {
        id: "STU202412",
        username: "meera",
        passwordHash: studentHash,
        rollNumber: "CS21B018",
        fullName: "Meera Nair",
        email: "meera.n@campus.edu",
        roomNumber: "6112",
        role: "student"
      },
      {
        id: "STU202399",
        username: "rhea",
        passwordHash: studentHash,
        rollNumber: "EC21B031",
        fullName: "Rhea Varma",
        email: "rhea.v@campus.edu",
        roomNumber: "6205",
        role: "student"
      },
      {
        id: "STU202490",
        username: "nikita",
        passwordHash: studentHash,
        rollNumber: "ME21B009",
        fullName: "Nikita Joshi",
        email: "nikita.j@campus.edu",
        roomNumber: "6208",
        role: "student"
      }
    ];

    for (const u of users) {
      await client.query(
        `INSERT INTO users (id, username, password_hash, roll_number, full_name, email, room_number, role)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (id) DO NOTHING`,
        [u.id, u.username, u.passwordHash, u.rollNumber, u.fullName, u.email, u.roomNumber, u.role]
      );
    }

    // 2. Seed Weekly Menu
    for (const [day, meals] of Object.entries(WEEKLY_MENU_SEED)) {
      for (const [mealType, details] of Object.entries(meals)) {
        await client.query(
          `INSERT INTO weekly_menu (day_of_week, meal_type, items, special_tag)
           VALUES ($1, $2, $3::jsonb, $4)
           ON CONFLICT (day_of_week, meal_type) DO NOTHING`,
          [day, mealType, JSON.stringify(details.items), details.specialTag]
        );
      }
    }

    // 3. Seed Today's Sample Attendance
    const today = offsetDateStr(0);
    const attendanceSeeds = [
      ["STU202488", today, "breakfast", "attending"],
      ["STU202488", today, "lunch", "attending"],
      ["STU202488", today, "snacks", "opted_out"],
      ["STU202488", today, "dinner", "attending"],
      ["STU202412", today, "breakfast", "attending"],
      ["STU202412", today, "lunch", "attending"],
      ["STU202399", today, "breakfast", "opted_out"],
      ["STU202490", today, "snacks", "opted_out"]
    ];

    for (const [studentId, mealDate, mealType, status] of attendanceSeeds) {
      await client.query(
        `INSERT INTO meal_attendance (student_id, meal_date, meal_type, status)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (student_id, meal_date, meal_type) DO NOTHING`,
        [studentId, mealDate, mealType, status]
      );
    }

    // 4. Seed Sample Ratings (recent days so 48h & weekly trend analytics work immediately)
    const ratingSeeds = [
      {
        id: "RAT-501",
        studentId: "STU202488",
        ratingDate: offsetDateStr(0),
        mealType: "lunch",
        dishSummary: "Dal, Rajma, Raita",
        taste: 4.5,
        hygiene: 5.0,
        quantity: 4.0,
        service: 4.5,
        comment: "Rajma was well cooked and rotis were served hot."
      },
      {
        id: "RAT-502",
        studentId: "STU202412",
        ratingDate: offsetDateStr(0),
        mealType: "breakfast",
        dishSummary: "Poha with Sev, Tea / Coffee / Milk",
        taste: 4.0,
        hygiene: 4.5,
        quantity: 4.0,
        service: 4.0,
        comment: "Fresh breakfast and quick queue movement."
      },
      {
        id: "RAT-503",
        studentId: "STU202399",
        ratingDate: offsetDateStr(-1),
        mealType: "dinner",
        dishSummary: "Chole, Sweet, Steamed Basmati Rice",
        taste: 4.8,
        hygiene: 4.5,
        quantity: 4.5,
        service: 4.7,
        comment: "Sunday feast chole and dessert were great!"
      },
      {
        id: "RAT-504",
        studentId: "STU202490",
        ratingDate: offsetDateStr(-2),
        mealType: "snacks",
        dishSummary: "Pav Bhaji with Butter Pav, Paani Puri",
        taste: 4.9,
        hygiene: 4.5,
        quantity: 4.5,
        service: 4.6,
        comment: "Pav Bhaji was delicious."
      },
      {
        id: "RAT-505",
        studentId: "STU202412",
        ratingDate: offsetDateStr(-3),
        mealType: "breakfast",
        dishSummary: "Upma, Chole Kulche",
        taste: 2.8,
        hygiene: 3.5,
        quantity: 3.0,
        service: 3.2,
        comment: "Upma was slightly dry; adding vegetables would help."
      }
    ];

    for (const r of ratingSeeds) {
      await client.query(
        `INSERT INTO meal_ratings (
           id, student_id, rating_date, meal_type, dish_summary,
           score_taste, score_hygiene, score_quantity, score_service, comment
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (id) DO NOTHING`,
        [
          r.id,
          r.studentId,
          r.ratingDate,
          r.mealType,
          r.dishSummary,
          r.taste,
          r.hygiene,
          r.quantity,
          r.service,
          r.comment
        ]
      );
    }

    // 5. Seed Polls, Options & Votes
    const polls = [
      {
        id: "POLL-101",
        title: "Sunday Grand Dinner Special Menu",
        description: "Vote for the marquee main course and dessert combination for this coming Sunday feast!",
        category: "Special Menu",
        createdBy: "ADM001",
        expiresAt: offsetIso(7),
        isActive: true,
        options: [
          { id: "POLL-101-OPT-1", text: "Hyderabadi Dum Biryani with Gulab Jamun", order: 1 },
          { id: "POLL-101-OPT-2", text: "Paneer Lababdar with Rasmalai", order: 2 },
          { id: "POLL-101-OPT-3", text: "Chole Bhature with Kesari Kheer", order: 3 }
        ]
      },
      {
        id: "POLL-102",
        title: "Breakfast Timing Shift during Exam Season",
        description: "Should Sunday breakfast timings be extended by 45 minutes (till 10:45 AM) during examinations?",
        category: "Timings",
        createdBy: "ADM001",
        expiresAt: offsetIso(10),
        isActive: true,
        options: [
          { id: "POLL-102-OPT-1", text: "Yes, extend by 45 minutes", order: 1 },
          { id: "POLL-102-OPT-2", text: "No, keep current schedule", order: 2 }
        ]
      },
      {
        id: "POLL-103",
        title: "Healthy Snack Replacement Trial",
        description: "Would you prefer replacing deep-fried snacks twice a week with fruit bowls or sprouts chaat?",
        category: "Nutrition",
        createdBy: "ADM001",
        expiresAt: offsetIso(-2),
        isActive: false,
        options: [
          { id: "POLL-103-OPT-1", text: "Yes, 2 days healthy alternating snacks", order: 1 },
          { id: "POLL-103-OPT-2", text: "Keep classic snacks (Samosa, Cutlet, Pakora)", order: 2 }
        ]
      }
    ];

    for (const p of polls) {
      await client.query(
        `INSERT INTO polls (id, title, description, category, created_by, expires_at, is_active)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (id) DO NOTHING`,
        [p.id, p.title, p.description, p.category, p.createdBy, p.expiresAt, p.isActive]
      );

      for (const opt of p.options) {
        await client.query(
          `INSERT INTO poll_options (id, poll_id, option_text, sort_order)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (id) DO NOTHING`,
          [opt.id, p.id, opt.text, opt.order]
        );
      }
    }

    const voteSeeds = [
      ["POLL-101", "POLL-101-OPT-2", "STU202488"],
      ["POLL-101", "POLL-101-OPT-1", "STU202412"],
      ["POLL-101", "POLL-101-OPT-1", "STU202399"],
      ["POLL-102", "POLL-102-OPT-1", "STU202488"],
      ["POLL-102", "POLL-102-OPT-1", "STU202490"],
      ["POLL-103", "POLL-103-OPT-1", "STU202488"],
      ["POLL-103", "POLL-103-OPT-2", "STU202412"]
    ];

    for (const [pollId, optionId, studentId] of voteSeeds) {
      await client.query(
        `INSERT INTO poll_votes (poll_id, option_id, student_id)
         VALUES ($1, $2, $3)
         ON CONFLICT (poll_id, student_id) DO NOTHING`,
        [pollId, optionId, studentId]
      );
    }

    // 6. Seed Sample Grievances
    const grievanceSeeds = [
      {
        id: "FB-901",
        studentId: "STU202488",
        category: "Water & Facilities",
        priority: "High",
        subject: "Water dispenser near Counter 2 needs filter replacement",
        message: "The cold water dispenser near counter 2 has a slight mineral taste. Kindly inspect the filter candle.",
        status: "Resolved",
        adminResponse: "Maintenance team inspected the RO unit and replaced the filter cartridge. Water TDS verified at 110 ppm.",
        resolvedAt: offsetIso(-1)
      },
      {
        id: "FB-902",
        studentId: "STU202490",
        category: "Timings & Queue",
        priority: "Medium",
        subject: "Rush hour queue management during 1:15 PM lunch peak",
        message: "Both chapati counters get bottlenecked between 1:10 PM and 1:40 PM. Adding a third hot case for rotis will cut wait times.",
        status: "Open",
        adminResponse: null,
        resolvedAt: null
      },
      {
        id: "FB-903",
        studentId: "STU202412",
        category: "Menu Variety",
        priority: "Low",
        subject: "Increase fresh fruit options during breakfast",
        message: "Could we have apples, bananas, or seasonal fruits in weekly breakfast rotation?",
        status: "In Progress",
        adminResponse: "Procurement manager has arranged seasonal fruits to be served thrice a week.",
        resolvedAt: null
      }
    ];

    for (const g of grievanceSeeds) {
      await client.query(
        `INSERT INTO grievances (id, student_id, category, priority, subject, message, status, admin_response, resolved_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT (id) DO NOTHING`,
        [g.id, g.studentId, g.category, g.priority, g.subject, g.message, g.status, g.adminResponse, g.resolvedAt]
      );
    }

    await client.query("COMMIT");
    console.log("Database seed completed successfully.");
    console.log("Seeded Admin username: warden");
    console.log("Seeded Student usernames: disha, meera, rhea, nikita");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  seedDatabase()
    .then(async () => {
      await pool.end();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error("Seed failed:", err);
      await pool.end();
      process.exit(1);
    });
}

module.exports = { seedDatabase };

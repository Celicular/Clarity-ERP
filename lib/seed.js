try {
  const dotenv = require("dotenv");
  dotenv.config({ path: ".env.local" });
  dotenv.config();
} catch {}

const { Pool } = require("pg");
const bcrypt = require("bcryptjs");
const { randomUUID } = require("crypto");

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL is not set in .env.local or .env");
  process.exit(1);
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const SALT_ROUNDS = 10;

const USERS = [
  {
    name: "Super Admin",
    email: "admin@clarity.com",
    password: "Admin@123",
    role: "ADMIN",
    createdBy: "system",
  },
  {
    name: "John Employee",
    email: "employee@clarity.com",
    password: "Employee@123",
    role: "EMPLOYEE",
    createdBy: "admin@clarity.com",
  },
];

const DEFAULT_SUB_ROLES = [
  { id: "sr-dev", department: "Development", name: "Full-Stack Developer" },
  { id: "sr-sales", department: "Sales", name: "Sales Executive" },
  { id: "sr-fin", department: "Finance", name: "Finance Analyst" },
  { id: "sr-hr", department: "HR", name: "HR Coordinator" },
];

async function seed() {
  const client = await pool.connect();
  console.log("Seeding database...\n");

  try {
    for (const sr of DEFAULT_SUB_ROLES) {
      await client.query(
        `INSERT INTO sub_roles (id, department, name)
         VALUES ($1, $2, $3)
         ON CONFLICT (department, name) DO NOTHING`,
        [sr.id, sr.department, sr.name]
      );
    }

    for (const user of USERS) {
      const hashed = await bcrypt.hash(user.password, SALT_ROUNDS);
      const { rows } = await client.query(
        `INSERT INTO users (id, name, email, password, role, created_by)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (email) DO NOTHING
         RETURNING email, role`,
        [randomUUID(), user.name, user.email, hashed, user.role, user.createdBy]
      );

      if (rows.length > 0) {
        console.log(`${rows[0].role.padEnd(8)} | ${rows[0].email}`);
      } else {
        console.log(`Skipped (already exists): ${user.email}`);
      }
    }

    await client.query(`
      INSERT INTO chat_rooms (id, name, agenda, status, is_default)
      VALUES ('general', 'General', 'Company-wide announcements & discussions', 'active', TRUE)
      ON CONFLICT (id) DO NOTHING
    `);

    await client.query(`
      INSERT INTO chat_room_members (room_id, user_id, role)
      SELECT 'general', id, CASE WHEN role = 'ADMIN' THEN 'admin' ELSE 'member' END
      FROM users
      ON CONFLICT DO NOTHING
    `);

    console.log("\nSeeding complete.");
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((e) => {
  console.error("Seed failed:", e.message);
  process.exit(1);
});

const readline = require("readline");
const bcrypt = require("bcryptjs");
const db = require("../config/db.cjs");

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (question) => new Promise((resolve) => rl.question(question, resolve));

async function main() {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS admins (
        id INT NOT NULL AUTO_INCREMENT,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(120) NOT NULL,
        password VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_admin_email (email)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS guards (
        id INT NOT NULL AUTO_INCREMENT,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(120) NOT NULL,
        phone VARCHAR(15) NOT NULL,
        guard_code VARCHAR(30) NOT NULL,
        password VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id),
        UNIQUE KEY uq_guard_email (email),
        UNIQUE KEY uq_guard_code (guard_code)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    const [residents] = await db.query("SELECT residentId, password FROM resident");
    let migrated = 0;
    for (const resident of residents) {
      if (!/^\$2[aby]\$/.test(resident.password)) {
        const hash = await bcrypt.hash(resident.password, 12);
        await db.query("UPDATE resident SET password = ? WHERE residentId = ?", [hash, resident.residentId]);
        migrated += 1;
      }
    }
    console.log(`Resident password migration complete. ${migrated} account(s) converted; existing accounts were preserved.`);

    const [[adminCount]] = await db.query("SELECT COUNT(*) AS total FROM admins");
    if (adminCount.total === 0) {
      console.log("\nCreate the initial EntriQ Admin account. Do not reuse a personal password.");
      const name = (await ask("Admin name: ")).trim();
      const email = (await ask("Admin email: ")).trim().toLowerCase();
      const password = await ask("Admin password (minimum 8 characters): ");
      if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8) {
        throw new Error("Invalid Admin details. Run the setup command again to retry.");
      }
      const hash = await bcrypt.hash(password, 12);
      await db.query("INSERT INTO admins (name, email, password) VALUES (?, ?, ?)", [name, email, hash]);
      console.log("Initial Admin account created successfully.");
    } else {
      console.log("An Admin account already exists; no new Admin was created.");
    }
  } catch (error) {
    console.error("Authentication setup failed:", error.message);
    process.exitCode = 1;
  } finally {
    rl.close();
    await db.end();
  }
}

main();

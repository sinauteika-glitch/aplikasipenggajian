const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");

async function createUsers() {
  try {
    const connection = await mysql.createConnection({
      host: "localhost",
      user: "root",
      password: "ARsully01", // Sesuaikan
      database: "payroll_education",
    });

    // Hash password
    const hashedPassword = await bcrypt.hash("password", 10);
    console.log("Hashed password:", hashedPassword);

    // Hapus users lama
    await connection.execute("DELETE FROM users");

    // Insert users baru
    await connection.execute(
      "INSERT INTO users (username, password, role, email) VALUES (?, ?, ?, ?)",
      ["admin", hashedPassword, "admin", "admin@sekolah.sch.id"]
    );

    await connection.execute(
      "INSERT INTO users (username, password, role, email) VALUES (?, ?, ?, ?)",
      ["hrd", hashedPassword, "hr", "hrd@sekolah.sch.id"]
    );

    console.log("✅ Users created successfully!");
    console.log("Username: admin, Password: password");
    console.log("Username: hrd, Password: password");

    await connection.end();
  } catch (error) {
    console.error("Error:", error);
  }
}

createUsers();

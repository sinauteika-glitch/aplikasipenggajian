const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");

async function resetPassword() {
  try {
    const connection = await mysql.createConnection({
      host: "localhost",
      user: "root",
      password: "ARsully01", // Sesuaikan
      database: "payroll_education",
    });

    // Hash password baru
    const newPassword = "password"; // Password yang diinginkan
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    console.log("New hashed password:", hashedPassword);

    // Update password di database
    await connection.execute(
      "UPDATE users SET password = ? WHERE username IN (?, ?)",
      [hashedPassword, "admin", "hrd"]
    );

    // Verifikasi
    const [users] = await connection.execute(
      "SELECT username, password FROM users"
    );

    console.log("\n✅ Password reset successful!");
    console.log("New login credentials:");
    console.log("admin / password");
    console.log("hrd / password");

    // Test password verification
    for (let user of users) {
      const isValid = await bcrypt.compare("password", user.password);
      console.log(
        `User ${user.username}: password 'password' valid = ${isValid}`
      );
    }

    await connection.end();
  } catch (error) {
    console.error("Error:", error.message);
  }
}

resetPassword();

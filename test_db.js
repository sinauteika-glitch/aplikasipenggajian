const mysql = require("mysql2/promise");

async function testDB() {
  try {
    const connection = await mysql.createConnection({
      host: "localhost",
      user: "root",
      password: "ARsully01", // Sesuaikan dengan password MySQL Anda
      database: "payroll_education",
    });

    // Test query users
    const [users] = await connection.execute("SELECT * FROM users");
    console.log("✅ Users in database:", users);

    // Test password hash
    const bcrypt = require("bcryptjs");
    for (let user of users) {
      const isValid = await bcrypt.compare("password", user.password);
      console.log(
        `User: ${user.username}, Password 'password' valid: ${isValid}`
      );
    }

    await connection.end();
  } catch (error) {
    console.error("❌ Database error:", error.message);
  }
}

testDB();

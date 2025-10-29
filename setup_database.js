const mysql = require("mysql2");
const fs = require("fs");

async function setupDatabase() {
  let connection;

  try {
    // Create connection without promise wrapper
    connection = mysql.createConnection({
      host: "localhost",
      user: "root",
      password: "ARsully01", // sesuaikan dengan password MySQL Anda
      multipleStatements: true, // Enable multiple statements
    });

    console.log("📦 Connecting to MySQL...");

    // Connect to MySQL
    await new Promise((resolve, reject) => {
      connection.connect((err) => {
        if (err) reject(err);
        else resolve();
      });
    });

    console.log("✅ Connected to MySQL");

    // Read SQL file
    const sql = fs.readFileSync("database_complete.sql", "utf8");

    console.log("📦 Executing database setup...");

    // Execute SQL commands
    await new Promise((resolve, reject) => {
      connection.query(sql, (err, results) => {
        if (err) reject(err);
        else resolve(results);
      });
    });

    console.log("✅ Database setup completed successfully!");
    console.log("📊 Database created: payroll_education");
    console.log("👤 Default users created:");
    console.log("   - Username: admin, Password: password (Role: Admin)");
    console.log("   - Username: hrd, Password: password (Role: HR)");
    console.log("👥 Sample employees data inserted");
  } catch (error) {
    console.error("❌ Database setup failed:", error.message);
  } finally {
    if (connection) {
      connection.end();
    }
  }
}

setupDatabase();

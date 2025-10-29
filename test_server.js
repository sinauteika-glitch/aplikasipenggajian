const express = require("express");
const mysql = require("mysql2/promise");
const cors = require("cors"); // TAMBAHKAN INI

const app = express();
const PORT = 3000;

app.use(cors()); // TAMBAHKAN INI
app.use(express.json());

// Database config - SESUAIKAN
const dbConfig = {
  host: "localhost",
  user: "root",
  password: "ARsully01", // Kosong jika tanpa password
  database: "payroll_education",
};

// Simple test route
app.get("/api/test", async (req, res) => {
  try {
    console.log("🔍 Testing database connection...");
    const connection = await mysql.createConnection(dbConfig);
    console.log("✅ Database connected");

    // Test query employees
    const [employees] = await connection.execute(
      "SELECT * FROM employees LIMIT 2"
    );
    console.log(`📊 Found ${employees.length} employees`);

    // Test query loans
    const [loans] = await connection.execute(
      "SELECT * FROM employee_loans LIMIT 2"
    );
    console.log(`💰 Found ${loans.length} loans`);

    await connection.end();

    res.json({
      success: true,
      message: "✅ Enhanced Database Test Successful!",
      employees: employees,
      loans: loans,
      employees_count: employees.length,
      loans_count: loans.length,
    });
  } catch (error) {
    console.error("❌ Database error:", error.message);
    res.status(500).json({
      success: false,
      error: error.message,
      message: "❌ Database connection failed",
    });
  }
});

// Test basic route
app.get("/api/hello", (req, res) => {
  res.json({ message: "Hello from Enhanced Server!" });
});

// Test database connection only
app.get("/api/db-test", async (req, res) => {
  try {
    const connection = await mysql.createConnection(dbConfig);
    await connection.execute("SELECT 1 as test");
    await connection.end();
    res.json({ success: true, message: "✅ Database connection OK" });
  } catch (error) {
    res.json({ success: false, error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Test Server running at http://localhost:${PORT}`);
  console.log(`📊 Test endpoints:`);
  console.log(`   http://localhost:${PORT}/api/hello`);
  console.log(`   http://localhost:${PORT}/api/db-test`);
  console.log(`   http://localhost:${PORT}/api/test`);
});

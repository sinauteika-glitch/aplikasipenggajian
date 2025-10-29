const express = require("express");
const mysql = require("mysql2/promise");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();
const PORT = 3000;
const JWT_SECRET = "payroll_secret_key_education";

app.use(cors());
app.use(express.json());
app.use(express.static("public"));

// Database connection
const dbConfig = {
  host: "localhost",
  user: "root",
  password: "ARsully01", // sesuaikan dengan password MySQL Anda
  database: "payroll_education",
};

// Middleware untuk koneksi database
async function getConnection() {
  return await mysql.createConnection(dbConfig);
}

// ==================== ROUTES ====================

// Get all employees
app.get("/api/employees", async (req, res) => {
  try {
    const connection = await getConnection();
    const [rows] = await connection.execute(
      "SELECT * FROM employees ORDER BY name"
    );
    await connection.end();
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get employee by ID
app.get("/api/employees/:id", async (req, res) => {
  try {
    const connection = await getConnection();
    const [rows] = await connection.execute(
      "SELECT * FROM employees WHERE id = ?",
      [req.params.id]
    );
    await connection.end();
    res.json(rows[0] || {});
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add new employee
app.post("/api/employees", async (req, res) => {
  try {
    const { nip, name, position, basic_salary, bank_account } = req.body;
    const connection = await getConnection();
    const [result] = await connection.execute(
      "INSERT INTO employees (nip, name, position, basic_salary, bank_account) VALUES (?, ?, ?, ?, ?)",
      [nip, name, position, basic_salary, bank_account]
    );
    await connection.end();
    res.json({ success: true, id: result.insertId });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Calculate payroll
app.post("/api/payroll/calculate", async (req, res) => {
  try {
    const {
      employee_id,
      period,
      overtime_hours = 0,
      allowances = 0,
      deductions = 0,
    } = req.body;
    const connection = await getConnection();

    // Get employee data
    const [employees] = await connection.execute(
      "SELECT * FROM employees WHERE id = ?",
      [employee_id]
    );
    if (employees.length === 0) {
      return res.status(404).json({ error: "Employee not found" });
    }

    const employee = employees[0];
    const overtimeRate = employee.basic_salary / 173; // Rate per jam
    const overtimePay = overtime_hours * overtimeRate;
    const netSalary =
      parseFloat(employee.basic_salary) +
      parseFloat(overtimePay) +
      parseFloat(allowances) -
      parseFloat(deductions);

    // Save to payroll
    const [result] = await connection.execute(
      `INSERT INTO payroll (employee_id, period, basic_salary, overtime_hours, overtime_pay, allowances, deductions, net_salary) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        employee_id,
        period,
        employee.basic_salary,
        overtime_hours,
        overtimePay,
        allowances,
        deductions,
        netSalary,
      ]
    );

    await connection.end();
    res.json({
      success: true,
      payroll_id: result.insertId,
      calculation: {
        basic_salary: employee.basic_salary,
        overtime_hours,
        overtime_pay: overtimePay,
        allowances,
        deductions,
        net_salary: netSalary,
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get payroll history
app.get("/api/payroll/:employee_id", async (req, res) => {
  try {
    const connection = await getConnection();
    const [rows] = await connection.execute(
      `SELECT p.*, e.name, e.nip 
             FROM payroll p 
             JOIN employees e ON p.employee_id = e.id 
             WHERE p.employee_id = ? 
             ORDER BY p.period DESC`,
      [req.params.employee_id]
    );
    await connection.end();
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});

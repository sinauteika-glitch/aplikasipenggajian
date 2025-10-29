const express = require("express");
const mysql = require("mysql2/promise");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const session = require("express-session");
const passport = require("passport");
const LocalStrategy = require("passport-local").Strategy;
const PDFDocument = require("pdfkit");
const ExcelJS = require("exceljs");
const multer = require("multer");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = 3000;
const JWT_SECRET = "payroll_secret_key_education_complete";

// Buat folder jika belum ada
const folders = ["uploads", "backups", "pdf_slips"];
folders.forEach((folder) => {
  if (!fs.existsSync(folder)) {
    fs.mkdirSync(folder);
  }
});

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

// Session configuration
app.use(
  session({
    secret: "payroll_session_secret",
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 }, // 24 hours
  })
);

// Passport configuration
app.use(passport.initialize());
app.use(passport.session());

// Database configuration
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

// Passport Local Strategy
// Passport Local Strategy - DITAMBAH DEBUG LOGGING
passport.use(
  new LocalStrategy(async (username, password, done) => {
    try {
      console.log(`🔐 Login attempt: ${username}`);

      const connection = await getConnection();
      const [users] = await connection.execute(
        "SELECT * FROM users WHERE username = ?",
        [username]
      );
      await connection.end();

      if (users.length === 0) {
        console.log("❌ User not found:", username);
        return done(null, false, { message: "User tidak ditemukan" });
      }

      const user = users[0];
      console.log("📋 User found:", user.username, "Role:", user.role);

      const isValidPassword = await bcrypt.compare(password, user.password);
      console.log(`🔑 Password validation: ${isValidPassword}`);

      if (!isValidPassword) {
        console.log("❌ Invalid password for user:", username);
        return done(null, false, { message: "Password salah" });
      }

      console.log("✅ Login successful for user:", username);
      return done(null, user);
    } catch (error) {
      console.error("💥 Login error:", error);
      return done(error);
    }
  })
);

passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const connection = await getConnection();
    const [users] = await connection.execute(
      "SELECT id, username, role, email FROM users WHERE id = ?",
      [id]
    );
    await connection.end();
    done(null, users[0]);
  } catch (error) {
    done(error);
  }
});

// Middleware untuk check authentication
function ensureAuthenticated(req, res, next) {
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ error: "Silakan login terlebih dahulu" });
}

// Middleware untuk check role
function requireRole(role) {
  return (req, res, next) => {
    if (req.user && req.user.role === role) {
      return next();
    }
    res.status(403).json({ error: "Akses ditolak. Role tidak sesuai." });
  };
}

// Helper function untuk translate status
function translateStatus(status) {
  const statusMap = {
    present: "Hadir",
    late: "Terlambat",
    absent: "Tidak Hadir",
    leave: "Cuti",
    sick: "Sakit",
  };
  return statusMap[status] || status;
}

// ==================== ROUTES ====================

// Auth Routes
app.post("/api/login", passport.authenticate("local"), (req, res) => {
  res.json({
    success: true,
    user: {
      id: req.user.id,
      username: req.user.username,
      role: req.user.role,
    },
  });
});

app.post("/api/logout", (req, res) => {
  req.logout(() => {
    res.json({ success: true });
  });
});

app.get("/api/user", (req, res) => {
  if (req.user) {
    res.json({ user: req.user });
  } else {
    res.status(401).json({ error: "Not authenticated" });
  }
});

// Employee Routes
app.get("/api/employees", ensureAuthenticated, async (req, res) => {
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

app.post("/api/employees", ensureAuthenticated, async (req, res) => {
  try {
    const {
      nip,
      name,
      position,
      basic_salary,
      bank_account,
      tax_number,
      bpjs_number,
      employment_type,
    } = req.body;
    const connection = await getConnection();
    const [result] = await connection.execute(
      "INSERT INTO employees (nip, name, position, basic_salary, bank_account, tax_number, bpjs_number, employment_type) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      [
        nip,
        name,
        position,
        basic_salary,
        bank_account,
        tax_number,
        bpjs_number,
        employment_type,
      ]
    );
    await connection.end();
    res.json({ success: true, id: result.insertId });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Attendance Routes - FIXED: Hanya gunakan query parameters
app.get("/api/attendance", ensureAuthenticated, async (req, res) => {
  try {
    const date = req.query.date || new Date().toISOString().split("T")[0];
    const connection = await getConnection();
    const [rows] = await connection.execute(
      `SELECT a.*, e.nip, e.name, e.position 
             FROM attendances a 
             JOIN employees e ON a.employee_id = e.id 
             WHERE a.work_date = ? 
             ORDER BY e.name`,
      [date]
    );
    await connection.end();
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/attendance", ensureAuthenticated, async (req, res) => {
  try {
    const {
      employee_id,
      work_date,
      check_in,
      check_out,
      status,
      overtime_hours,
      notes,
    } = req.body;
    const connection = await getConnection();

    // Check if attendance already exists
    const [existing] = await connection.execute(
      "SELECT id FROM attendances WHERE employee_id = ? AND work_date = ?",
      [employee_id, work_date]
    );

    if (existing.length > 0) {
      // Update existing
      await connection.execute(
        `UPDATE attendances SET check_in=?, check_out=?, status=?, overtime_hours=?, notes=? 
                 WHERE employee_id=? AND work_date=?`,
        [
          check_in,
          check_out,
          status,
          overtime_hours,
          notes,
          employee_id,
          work_date,
        ]
      );
    } else {
      // Insert new
      await connection.execute(
        `INSERT INTO attendances (employee_id, work_date, check_in, check_out, status, overtime_hours, notes) 
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          employee_id,
          work_date,
          check_in,
          check_out,
          status,
          overtime_hours,
          notes,
        ]
      );
    }

    await connection.end();
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Export Attendance to Excel
app.get("/api/export/attendance", ensureAuthenticated, async (req, res) => {
  try {
    const date = req.query.date || new Date().toISOString().split("T")[0];
    const connection = await getConnection();
    const [attendanceData] = await connection.execute(
      `SELECT a.*, e.nip, e.name, e.position 
             FROM attendances a 
             JOIN employees e ON a.employee_id = e.id 
             WHERE a.work_date = ? 
             ORDER BY e.name`,
      [date]
    );

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Data Absensi");

    // Add headers
    worksheet.columns = [
      { header: "NIP", key: "nip", width: 15 },
      { header: "Nama", key: "name", width: 25 },
      { header: "Jabatan", key: "position", width: 20 },
      { header: "Tanggal", key: "work_date", width: 15 },
      { header: "Check In", key: "check_in", width: 10 },
      { header: "Check Out", key: "check_out", width: 10 },
      { header: "Status", key: "status", width: 12 },
      { header: "Lembur (jam)", key: "overtime_hours", width: 12 },
      { header: "Catatan", key: "notes", width: 30 },
    ];

    // Add data
    attendanceData.forEach((record) => {
      worksheet.addRow({
        nip: record.nip,
        name: record.name,
        position: record.position,
        work_date: record.work_date,
        check_in: record.check_in,
        check_out: record.check_out,
        status: translateStatus(record.status),
        overtime_hours: record.overtime_hours,
        notes: record.notes,
      });
    });

    // Format headers
    worksheet.getRow(1).font = { bold: true };

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="absensi_${date}.xlsx"`
    );

    await workbook.xlsx.write(res);
    await connection.end();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Enhanced Payroll Calculation with Tax and BPJS
app.post("/api/payroll/calculate", ensureAuthenticated, async (req, res) => {
  try {
    const {
      employee_id,
      period,
      allowances = 0,
      other_deductions = 0,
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

    // Calculate attendance days and overtime
    const [attendanceData] = await connection.execute(
      `SELECT COUNT(*) as work_days, COALESCE(SUM(overtime_hours), 0) as total_overtime 
             FROM attendances 
             WHERE employee_id = ? AND work_date BETWEEN ? AND LAST_DAY(?) AND status IN ('present', 'late')`,
      [employee_id, period, period]
    );

    const workDays = attendanceData[0].work_days;
    const totalOvertime = attendanceData[0].total_overtime;

    // Calculate components
    const dailySalary = employee.basic_salary / 22; // Assume 22 work days per month
    const actualSalary = dailySalary * workDays;
    const overtimeRate = employee.basic_salary / 173; // Rate per jam
    const overtimePay = totalOvertime * overtimeRate;

    // Calculate BPJS (example rates)
    const bpjsRateCompany = 0.04; // 4%
    const bpjsRateEmployee = 0.01; // 1%
    const bpjsCompany = actualSalary * bpjsRateCompany;
    const bpjsEmployee = actualSalary * bpjsRateEmployee;

    // Calculate Tax (simplified PPh 21)
    const annualSalary = actualSalary * 12;
    let taxDeduction = 0;

    if (annualSalary > 54000000) {
      // Above PTKP
      const taxable = annualSalary - 54000000; // PTKP
      taxDeduction = (taxable * 0.05) / 12; // 5% for first bracket
    }

    const totalDeductions =
      parseFloat(bpjsEmployee) +
      parseFloat(taxDeduction) +
      parseFloat(other_deductions);
    const netSalary =
      parseFloat(actualSalary) +
      parseFloat(overtimePay) +
      parseFloat(allowances) -
      totalDeductions;

    // Save to payroll
    const [result] = await connection.execute(
      `INSERT INTO payroll (employee_id, period, basic_salary, attendance_days, overtime_hours, overtime_pay, 
             allowances, bpjs_company, bpjs_employee, tax_deduction, other_deductions, total_deductions, net_salary, created_by) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        employee_id,
        period,
        actualSalary,
        workDays,
        totalOvertime,
        overtimePay,
        allowances,
        bpjsCompany,
        bpjsEmployee,
        taxDeduction,
        other_deductions,
        totalDeductions,
        netSalary,
        req.user.id,
      ]
    );

    await connection.end();
    res.json({
      success: true,
      payroll_id: result.insertId,
      calculation: {
        basic_salary: actualSalary,
        work_days: workDays,
        overtime_hours: totalOvertime,
        overtime_pay: overtimePay,
        allowances,
        bpjs_company: bpjsCompany,
        bpjs_employee: bpjsEmployee,
        tax_deduction: taxDeduction,
        other_deductions,
        total_deductions: totalDeductions,
        net_salary: netSalary,
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Generate PDF Slip Gaji
app.get(
  "/api/payroll/slip/:payroll_id",
  ensureAuthenticated,
  async (req, res) => {
    try {
      const connection = await getConnection();
      const [payrolls] = await connection.execute(
        `SELECT p.*, e.*, u.username as created_by_name 
             FROM payroll p 
             JOIN employees e ON p.employee_id = e.id 
             JOIN users u ON p.created_by = u.id 
             WHERE p.id = ?`,
        [req.params.payroll_id]
      );

      if (payrolls.length === 0) {
        return res.status(404).json({ error: "Payroll not found" });
      }

      const payroll = payrolls[0];
      const doc = new PDFDocument();
      const filename = `slip_gaji_${payroll.nip}_${payroll.period}.pdf`;

      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${filename}"`
      );

      doc.pipe(res);

      // Header
      doc.fontSize(20).font("Helvetica-Bold").text("SLIP GAJI", 100, 100);
      doc
        .fontSize(16)
        .font("Helvetica")
        .text("SEKOLAH MENENGAH ATAS BANGSA", 100, 130);
      doc.fontSize(10).text(
        `Periode: ${new Date(payroll.period).toLocaleDateString("id-ID", {
          month: "long",
          year: "numeric",
        })}`,
        100,
        160
      );

      // Employee Info
      doc.fontSize(12).text(`NIP: ${payroll.nip}`, 100, 200);
      doc.text(`Nama: ${payroll.name}`, 100, 220);
      doc.text(`Jabatan: ${payroll.position}`, 100, 240);

      // Earnings
      let y = 280;
      doc.fontSize(12).font("Helvetica-Bold").text("PENDAPATAN", 100, y);
      y += 30;
      doc
        .font("Helvetica")
        .text(
          `Gaji Pokok: Rp ${parseFloat(payroll.basic_salary).toLocaleString(
            "id-ID"
          )}`,
          120,
          y
        );
      y += 20;
      doc.text(
        `Lembur (${payroll.overtime_hours} jam): Rp ${parseFloat(
          payroll.overtime_pay
        ).toLocaleString("id-ID")}`,
        120,
        y
      );
      y += 20;
      doc.text(
        `Tunjangan: Rp ${parseFloat(payroll.allowances).toLocaleString(
          "id-ID"
        )}`,
        120,
        y
      );

      // Deductions
      y += 40;
      doc.font("Helvetica-Bold").text("POTONGAN", 100, y);
      y += 30;
      doc
        .font("Helvetica")
        .text(
          `BPJS Karyawan: Rp ${parseFloat(payroll.bpjs_employee).toLocaleString(
            "id-ID"
          )}`,
          120,
          y
        );
      y += 20;
      doc.text(
        `Pajak PPh 21: Rp ${parseFloat(payroll.tax_deduction).toLocaleString(
          "id-ID"
        )}`,
        120,
        y
      );
      y += 20;
      doc.text(
        `Potongan Lain: Rp ${parseFloat(
          payroll.other_deductions
        ).toLocaleString("id-ID")}`,
        120,
        y
      );

      // Total
      y += 40;
      doc
        .font("Helvetica-Bold")
        .text(
          `TOTAL DITERIMA: Rp ${parseFloat(payroll.net_salary).toLocaleString(
            "id-ID"
          )}`,
          100,
          y
        );

      // Footer
      y += 60;
      doc
        .fontSize(10)
        .font("Helvetica")
        .text(`Generated by: ${payroll.created_by_name}`, 100, y);
      doc.text(
        `Tanggal cetak: ${new Date().toLocaleDateString("id-ID")}`,
        100,
        y + 15
      );

      doc.end();

      await connection.end();
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

// Export to Excel
app.get(
  "/api/export/payroll/:period",
  ensureAuthenticated,
  async (req, res) => {
    try {
      const connection = await getConnection();
      const [payrolls] = await connection.execute(
        `SELECT p.*, e.nip, e.name, e.position, e.bank_account 
             FROM payroll p 
             JOIN employees e ON p.employee_id = e.id 
             WHERE p.period = ? AND p.status = 'paid'`,
        [req.params.period + "-01"]
      );

      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet("Data Penggajian");

      // Add headers
      worksheet.columns = [
        { header: "NIP", key: "nip", width: 15 },
        { header: "Nama", key: "name", width: 25 },
        { header: "Jabatan", key: "position", width: 20 },
        { header: "Gaji Pokok", key: "basic_salary", width: 15 },
        { header: "Lembur", key: "overtime_pay", width: 15 },
        { header: "Tunjangan", key: "allowances", width: 15 },
        { header: "BPJS", key: "bpjs_employee", width: 15 },
        { header: "Pajak", key: "tax_deduction", width: 15 },
        { header: "Gaji Bersih", key: "net_salary", width: 15 },
        { header: "Rekening", key: "bank_account", width: 20 },
      ];

      // Add data
      payrolls.forEach((payroll) => {
        worksheet.addRow({
          nip: payroll.nip,
          name: payroll.name,
          position: payroll.position,
          basic_salary: payroll.basic_salary,
          overtime_pay: payroll.overtime_pay,
          allowances: payroll.allowances,
          bpjs_employee: payroll.bpjs_employee,
          tax_deduction: payroll.tax_deduction,
          net_salary: payroll.net_salary,
          bank_account: payroll.bank_account,
        });
      });

      // Format headers
      worksheet.getRow(1).font = { bold: true };

      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      );
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="penggajian_${req.params.period}.xlsx"`
      );

      await workbook.xlsx.write(res);
      await connection.end();
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

// Backup Database
app.post(
  "/api/backup",
  ensureAuthenticated,
  requireRole("admin"),
  async (req, res) => {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      const filename = `backup_${timestamp}.sql`;
      const filepath = path.join(__dirname, "backups", filename);

      // Simple backup - in production you might want to use mysqldump
      const connection = await getConnection();

      // Get all data from main tables
      const tables = ["employees", "payroll", "attendances", "users"];
      let backupData = {};

      for (let table of tables) {
        const [rows] = await connection.execute(`SELECT * FROM ${table}`);
        backupData[table] = rows;
      }

      // Save to file
      fs.writeFileSync(filepath, JSON.stringify(backupData, null, 2));

      // Record backup history
      const stats = fs.statSync(filepath);
      await connection.execute(
        "INSERT INTO backup_history (filename, file_path, file_size, created_by) VALUES (?, ?, ?, ?)",
        [filename, filepath, stats.size, req.user.id]
      );

      await connection.end();

      res.json({
        success: true,
        filename,
        file_size: stats.size,
        message: "Backup berhasil dibuat",
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

// Get Backup History
app.get(
  "/api/backups",
  ensureAuthenticated,
  requireRole("admin"),
  async (req, res) => {
    try {
      const connection = await getConnection();
      const [backups] = await connection.execute(
        `SELECT bh.*, u.username 
             FROM backup_history bh 
             JOIN users u ON bh.created_by = u.id 
             ORDER BY bh.created_at DESC`
      );
      await connection.end();
      res.json(backups);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

// Restore Backup
app.post(
  "/api/restore",
  ensureAuthenticated,
  requireRole("admin"),
  async (req, res) => {
    try {
      // Dalam implementasi real, Anda akan memproses file backup
      // Ini adalah implementasi sederhana
      res.json({
        success: true,
        message: "Restore berhasil dilakukan (simulasi)",
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
);

// Get payroll history dengan filter
app.get("/api/payroll", ensureAuthenticated, async (req, res) => {
  try {
    const { employee_id, period, status } = req.query;
    let query = `
            SELECT p.*, e.name, e.nip, e.position 
            FROM payroll p 
            JOIN employees e ON p.employee_id = e.id 
            WHERE 1=1
        `;
    const params = [];

    if (employee_id) {
      query += " AND p.employee_id = ?";
      params.push(employee_id);
    }

    if (period) {
      query += " AND p.period = ?";
      params.push(period + "-01");
    }

    if (status) {
      query += " AND p.status = ?";
      params.push(status);
    }

    query += " ORDER BY p.period DESC, e.name";

    const connection = await getConnection();
    const [rows] = await connection.execute(query, params);
    await connection.end();
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
  console.log(`📊 Aplikasi Penggajian Lengkap siap digunakan!`);
  console.log(`👤 Default login: admin/password atau hrd/password`);
});

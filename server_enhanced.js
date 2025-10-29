const express = require("express");
const mysql = require("mysql2/promise");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const session = require("express-session");
const passport = require("passport");
const LocalStrategy = require("passport-local").Strategy;
const path = require("path");

const app = express();
const PORT = 3000;

// Middleware
app.use(
  cors({
    origin: "http://localhost:3000",
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

// Session configuration
app.use(
  session({
    secret: "payroll_session_secret_enhanced",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: false,
      maxAge: 24 * 60 * 60 * 1000,
      httpOnly: true,
    },
  })
);

// Passport initialization
app.use(passport.initialize());
app.use(passport.session());

// Database configuration
const dbConfig = {
  host: "localhost",
  user: "root",
  password: "", // Kosong jika tanpa password
  database: "payroll_education",
};

// Database connection helper
async function getConnection() {
  try {
    const connection = await mysql.createConnection(dbConfig);
    return connection;
  } catch (error) {
    console.error("❌ Database connection failed:", error.message);
    throw error;
  }
}

// Passport configuration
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
      console.log("📋 User found:", user.username);

      const isValidPassword = await bcrypt.compare(password, user.password);
      console.log(`🔑 Password validation: ${isValidPassword}`);

      if (!isValidPassword) {
        console.log("❌ Invalid password for user:", username);
        return done(null, false, { message: "Password salah" });
      }

      console.log("✅ Login successful for user:", username);

      // Return user data tanpa password
      const userWithoutPassword = {
        id: user.id,
        username: user.username,
        role: user.role,
        email: user.email,
      };

      return done(null, userWithoutPassword);
    } catch (error) {
      console.error("💥 Login error:", error);
      return done(error);
    }
  })
);

passport.serializeUser((user, done) => {
  console.log("🔐 Serializing user:", user.username);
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

    if (users.length > 0) {
      done(null, users[0]);
    } else {
      done(new Error("User not found"));
    }
  } catch (error) {
    done(error);
  }
});

// Middleware untuk check authentication
function ensureAuthenticated(req, res, next) {
  console.log(
    "🔒 Auth check:",
    req.isAuthenticated() ? "Authenticated" : "Not authenticated"
  );
  if (req.isAuthenticated()) {
    return next();
  }
  res.status(401).json({ error: "Silakan login terlebih dahulu" });
}

// ==================== ROUTES ====================

// Auth Routes
app.post("/api/login", (req, res, next) => {
  console.log("📨 Login request:", req.body.username);

  passport.authenticate("local", (err, user, info) => {
    if (err) {
      console.error("❌ Auth error:", err);
      return res.status(500).json({ error: "Terjadi kesalahan saat login" });
    }

    if (!user) {
      console.log("❌ Auth failed:", info?.message);
      return res.status(401).json({ error: info?.message || "Login gagal" });
    }

    req.login(user, (loginErr) => {
      if (loginErr) {
        console.error("❌ Login error:", loginErr);
        return res.status(500).json({ error: "Terjadi kesalahan saat login" });
      }

      console.log("✅ User logged in:", user.username);
      return res.json({
        success: true,
        user: user,
      });
    });
  })(req, res, next);
});

app.post("/api/logout", (req, res) => {
  console.log("🚪 Logout request");
  req.logout(() => {
    res.json({ success: true });
  });
});

app.get("/api/user", (req, res) => {
  if (req.user) {
    console.log("👤 User data requested:", req.user.username);
    res.json({ user: req.user });
  } else {
    console.log("❌ No authenticated user");
    res.status(401).json({ error: "Not authenticated" });
  }
});

// Enhanced Employee Routes
app.get("/api/employees", ensureAuthenticated, async (req, res) => {
  try {
    console.log("📊 Fetching employees data");
    const connection = await getConnection();
    const [rows] = await connection.execute(
      "SELECT * FROM employees ORDER BY name"
    );
    await connection.end();

    console.log(`✅ Found ${rows.length} employees`);
    res.json(rows);
  } catch (error) {
    console.error("❌ Error fetching employees:", error);
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/employees", ensureAuthenticated, async (req, res) => {
  try {
    console.log("➕ Creating new employee:", req.body.name);

    const {
      nip,
      name,
      position,
      basic_salary,
      bank_account,
      tax_number,
      bpjs_number,
      employment_type,
      allowance_position,
      allowance_coordinator,
      allowance_transport,
      allowance_health,
      allowance_meal,
    } = req.body;

    const connection = await getConnection();
    const [result] = await connection.execute(
      `INSERT INTO employees (nip, name, position, basic_salary, bank_account, tax_number, bpjs_number, employment_type,
             allowance_position, allowance_coordinator, allowance_transport, allowance_health, allowance_meal) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        nip,
        name,
        position,
        basic_salary,
        bank_account,
        tax_number,
        bpjs_number,
        employment_type,
        allowance_position,
        allowance_coordinator,
        allowance_transport,
        allowance_health,
        allowance_meal,
      ]
    );
    await connection.end();

    console.log("✅ Employee created with ID:", result.insertId);
    res.json({ success: true, id: result.insertId });
  } catch (error) {
    console.error("❌ Error creating employee:", error);
    res.status(500).json({ error: error.message });
  }
});

// Loans Routes
app.get("/api/loans", ensureAuthenticated, async (req, res) => {
  try {
    const connection = await getConnection();
    const [rows] = await connection.execute(
      `SELECT el.*, e.name, e.nip, e.position 
             FROM employee_loans el 
             JOIN employees e ON el.employee_id = e.id 
             ORDER BY el.loan_date DESC`
    );
    await connection.end();

    console.log(`✅ Found ${rows.length} loans`);
    res.json(rows);
  } catch (error) {
    console.error("❌ Error fetching loans:", error);
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/loans", ensureAuthenticated, async (req, res) => {
  try {
    const {
      employee_id,
      loan_date,
      loan_amount,
      description,
      installment_count,
    } = req.body;
    const connection = await getConnection();

    const monthly_installment = loan_amount / installment_count;

    const [result] = await connection.execute(
      `INSERT INTO employee_loans (employee_id, loan_date, loan_amount, remaining_amount, description, 
             installment_count, monthly_installment, created_by) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        employee_id,
        loan_date,
        loan_amount,
        loan_amount,
        description,
        installment_count,
        monthly_installment,
        req.user.id,
      ]
    );

    await connection.end();

    console.log("✅ Loan created with ID:", result.insertId);
    res.json({ success: true, id: result.insertId });
  } catch (error) {
    console.error("❌ Error creating loan:", error);
    res.status(500).json({ error: error.message });
  }
});

// Test routes
app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    timestamp: new Date().toISOString(),
    server: "Enhanced Payroll Server",
  });
});

app.get("/api/test", async (req, res) => {
  try {
    const connection = await getConnection();

    const [employees] = await connection.execute(
      "SELECT COUNT(*) as count FROM employees"
    );
    const [loans] = await connection.execute(
      "SELECT COUNT(*) as count FROM employee_loans"
    );
    const [users] = await connection.execute(
      "SELECT username, role FROM users"
    );

    await connection.end();

    res.json({
      success: true,
      message: "✅ Enhanced Server is working!",
      stats: {
        employees: employees[0].count,
        loans: loans[0].count,
        users: users,
      },
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Serve frontend - FIXED: No wildcard route issues
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Handle SPA routing - serve index.html for all non-API routes
app.get(/.*/, (req, res) => {
  // If it's an API route, return 404
  if (req.path.startsWith("/api/")) {
    return res.status(404).json({ error: "API endpoint not found" });
  }
  // Otherwise serve the frontend for SPA
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Enhanced Server FIXED running at http://localhost:${PORT}`);
  console.log(`💰 Fitur Tunjangan & Kasbon sudah aktif!`);
  console.log(`📊 Test: http://localhost:${PORT}/api/health`);
  console.log(`🔐 Default login: admin/password`);
});

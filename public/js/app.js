// Main Application Module
const App = {
  currentTab: "dashboard",
  apiBase: "http://localhost:3000/api",
  isInitialized: false,

  async init() {
    if (this.isInitialized) {
      console.log("⚠️ App already initialized");
      return;
    }

    console.log("🔧 App.js loaded - Enhanced Version");

    try {
      await this.checkAuthStatus();
      this.bindEvents();
      await this.loadDashboard();
      this.setupNavigation();
      this.setupGlobalErrorHandling();

      this.isInitialized = true;
      console.log("✅ App initialized successfully");
    } catch (error) {
      console.error("❌ App initialization failed:", error);
      this.showFatalError("Gagal memuat aplikasi. Silakan refresh browser.");
    }
  },

  async checkAuthStatus() {
    try {
      const response = await fetch(`${this.apiBase}/user`, {
        credentials: "include",
        headers: {
          Accept: "application/json",
        },
      });

      if (response.status === 401) {
        console.log("🔐 User not authenticated, redirecting to login");
        this.redirectToLogin();
        return;
      }

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      console.log("✅ User authenticated:", data.user?.username);

      // Update UI dengan info user
      this.updateUserInfo(data.user);
    } catch (error) {
      console.error("❌ Auth check failed:", error);
      if (error.message.includes("Failed to fetch")) {
        this.showFatalError(
          "Tidak dapat terhubung ke server. Periksa koneksi internet Anda."
        );
      }
    }
  },

  updateUserInfo(user) {
    const userElement = document.getElementById("userInfo");
    if (userElement && user) {
      userElement.innerHTML = `
        <div style="display: flex; align-items: center; gap: 10px;">
          <div style="width: 32px; height: 32px; border-radius: 50%; background: var(--primary); 
                      display: flex; align-items: center; justify-content: center; color: white; font-weight: bold;">
            ${user.username?.charAt(0).toUpperCase() || "U"}
          </div>
          <div>
            <div style="font-weight: bold;">${user.username}</div>
            <div style="font-size: 0.8em; color: var(--gray);">${
              user.role
            }</div>
          </div>
        </div>
      `;
    }
  },

  redirectToLogin() {
    // Clear any existing session data
    localStorage.removeItem("userSession");
    sessionStorage.removeItem("tempData");

    // Redirect to login page
    window.location.href = "/login.html"; // atau halaman login Anda
  },

  bindEvents() {
    try {
      const sidebarToggle = document.getElementById("sidebarToggle");
      if (sidebarToggle) {
        sidebarToggle.addEventListener("click", () => {
          document.getElementById("sidebar").classList.toggle("active");
        });
      }

      // Close sidebar when clicking outside on mobile
      document.addEventListener("click", (e) => {
        const sidebar = document.getElementById("sidebar");
        const toggle = document.getElementById("sidebarToggle");

        if (
          window.innerWidth <= 768 &&
          sidebar &&
          toggle &&
          !sidebar.contains(e.target) &&
          !toggle.contains(e.target)
        ) {
          sidebar.classList.remove("active");
        }
      });

      // Logout handler
      const logoutBtn = document.getElementById("logoutBtn");
      if (logoutBtn) {
        logoutBtn.addEventListener("click", (e) => {
          e.preventDefault();
          this.handleLogout();
        });
      }
    } catch (error) {
      console.error("❌ Error binding events:", error);
    }
  },

  async handleLogout() {
    try {
      const response = await fetch(`${this.apiBase}/logout`, {
        method: "POST",
        credentials: "include",
      });

      if (response.ok) {
        this.showNotification("Logout berhasil", "success");
        setTimeout(() => {
          this.redirectToLogin();
        }, 1000);
      }
    } catch (error) {
      console.error("❌ Logout error:", error);
      // Force redirect anyway
      this.redirectToLogin();
    }
  },

  setupNavigation() {
    try {
      const menuItems = document.querySelectorAll(".menu-item");
      if (menuItems.length === 0) {
        console.warn("⚠️ No menu items found");
        return;
      }

      menuItems.forEach((item) => {
        item.addEventListener("click", (e) => {
          e.preventDefault();
          const tab = item.getAttribute("data-tab");

          if (tab) {
            this.switchTab(tab);
          } else {
            console.warn("⚠️ Menu item has no data-tab attribute:", item);
          }

          // Close sidebar on mobile after selection
          if (window.innerWidth <= 768) {
            const sidebar = document.getElementById("sidebar");
            if (sidebar) {
              sidebar.classList.remove("active");
            }
          }
        });
      });

      console.log(
        `✅ Navigation setup complete with ${menuItems.length} menu items`
      );
    } catch (error) {
      console.error("❌ Error setting up navigation:", error);
    }
  },

  switchTab(tabName) {
    console.log("🔄 Switching to tab:", tabName);

    try {
      // Update active menu item
      document.querySelectorAll(".menu-item").forEach((item) => {
        item.classList.remove("active");
      });

      const activeTabElement = document.querySelector(
        `[data-tab="${tabName}"]`
      );
      if (activeTabElement) {
        activeTabElement.classList.add("active");
      } else {
        console.warn(`⚠️ Menu item for tab ${tabName} not found`);
      }

      // Hide all tab contents
      document.querySelectorAll(".tab-content").forEach((tab) => {
        tab.classList.remove("active");
      });

      // Show selected tab content
      const targetTab = document.getElementById(`${tabName}-tab`);
      if (targetTab) {
        targetTab.classList.add("active");
        this.loadTabContent(tabName);
      } else {
        console.error("❌ Tab content not found:", tabName);
        this.showModuleError(`${tabName}-tab`, tabName);
      }
    } catch (error) {
      console.error("❌ Error switching tab:", error);
      this.showNotification("Gagal memuat tab", "error");
    }
  },

  async loadTabContent(tabName) {
    console.log("🔄 Loading tab content:", tabName);

    // Show loading state
    this.showTabLoading(tabName);

    try {
      switch (tabName) {
        case "dashboard":
          await this.loadDashboard();
          break;
        case "employees":
          await this.loadModuleSafely(
            "EmployeesEnhanced",
            "loadEmployees",
            tabName
          );
          break;
        case "attendance":
          await this.loadModuleSafely("Attendance", "loadAttendance", tabName);
          break;
        case "payroll":
          await this.loadModuleSafely(
            "PayrollEnhanced",
            "loadPayroll",
            tabName
          );
          break;
        case "loans":
          await this.loadModuleSafely("Loans", "loadLoans", tabName);
          break;
        case "reports":
          await this.loadModuleSafely("Reports", "loadReports", tabName);
          break;
        case "slips":
          await this.loadModuleSafely("Reports", "loadSlips", tabName);
          break;
        case "backup":
          await this.loadModuleSafely("Admin", "loadBackup", tabName);
          break;
        case "users":
          await this.loadModuleSafely("Admin", "loadUsers", tabName);
          break;
        default:
          console.warn("Unknown tab:", tabName);
          this.showModuleError(`${tabName}-tab`, tabName);
      }
    } catch (error) {
      console.error(`❌ Error loading tab ${tabName}:`, error);
      this.showModuleError(`${tabName}-tab`, tabName);
    }
  },

  async loadModuleSafely(moduleName, methodName, tabName) {
    // Delay sedikit untuk memberikan feedback visual
    await new Promise((resolve) => setTimeout(resolve, 100));

    if (
      window[moduleName] &&
      typeof window[moduleName][methodName] === "function"
    ) {
      console.log(`✅ Loading ${moduleName}.${methodName}`);
      await window[moduleName][methodName]();
    } else {
      console.error(`❌ ${moduleName}.${methodName} not available`);

      // Coba load module dynamically
      await this.loadDynamicModule(moduleName, methodName, tabName);
    }
  },

  async loadDynamicModule(moduleName, methodName, tabName) {
    const modulePath = `js/${moduleName.toLowerCase()}.js`;

    try {
      console.log(`🔄 Attempting to load module: ${modulePath}`);

      // Cek jika module sudah ada di global scope
      if (
        window[moduleName] &&
        typeof window[moduleName][methodName] === "function"
      ) {
        await window[moduleName][methodName]();
        return;
      }

      // Fallback untuk module yang tidak tersedia
      this.handleModuleFallback(moduleName, tabName);
    } catch (error) {
      console.error(`❌ Failed to load module ${moduleName}:`, error);
      this.handleModuleFallback(moduleName, tabName);
    }
  },

  handleModuleFallback(moduleName, tabName) {
    if (moduleName === "PayrollEnhanced") {
      this.showPayrollFallback();
    } else {
      this.showModuleError(`${tabName}-tab`, moduleName);
    }
  },

  showTabLoading(tabName) {
    const tab = document.getElementById(`${tabName}-tab`);
    if (tab) {
      const existingLoader = tab.querySelector(".tab-loader");
      if (!existingLoader) {
        tab.innerHTML += `
          <div class="tab-loader" style="text-align: center; padding: 2rem;">
            <div style="font-size: 2rem; margin-bottom: 1rem;">⏳</div>
            <p>Memuat ${tabName}...</p>
          </div>
        `;
      }
    }
  },

  showModuleError(tabId, moduleName) {
    const tab = document.getElementById(tabId);
    if (tab) {
      tab.innerHTML = `
        <div class="tab-header">
          <h2>❌ Module Error</h2>
        </div>
        <div class="card">
          <h3>${moduleName} Module Not Loaded</h3>
          <p>Pastikan file <strong>${moduleName.toLowerCase()}.js</strong> sudah ada di folder js/</p>
          <p>Refresh browser untuk mencoba lagi.</p>
          <div class="form-actions">
            <button class="btn btn-secondary" onclick="location.reload()">
              🔄 Refresh Page
            </button>
            <button class="btn btn-primary" onclick="App.switchTab('dashboard')">
              📊 Kembali ke Dashboard
            </button>
          </div>
        </div>
      `;
    }
  },

  showPayrollFallback() {
    const tab = document.getElementById("payroll-tab");
    if (tab) {
      tab.innerHTML = `
        <div class="tab-header">
          <h2>💰 Penggajian Enhanced</h2>
          <p>Fitur sedang dalam pengembangan</p>
        </div>
        <div class="card">
          <h3>Coming Soon!</h3>
          <p>Modul penggajian dengan tunjangan dan kasbon akan segera tersedia.</p>
          <div class="feature-list">
            <p><strong>Fitur yang akan datang:</strong></p>
            <ul>
              <li>✅ Perhitungan 5 jenis tunjangan otomatis</li>
              <li>✅ Potongan kasbon berdasarkan cicilan</li>
              <li>✅ Breakdown detail pendapatan dan potongan</li>
              <li>✅ Slip gaji dengan format lengkap</li>
            </ul>
          </div>
          <div class="form-actions">
            <button class="btn btn-primary" onclick="App.switchTab('dashboard')">
              📊 Kembali ke Dashboard
            </button>
          </div>
        </div>
      `;
    }
  },

  async loadDashboard() {
    try {
      console.log("📊 Loading dashboard data...");

      // Show loading state
      this.showDashboardLoading();

      const [employees, payrolls, attendance, stats] = await Promise.allSettled(
        [
          this.apiCall("/employees"),
          this.apiCall("/payroll?status=paid&limit=5"),
          this.apiCall("/attendance"),
          this.apiCall("/dashboard/stats"), // New endpoint dari server yang diperbaiki
        ]
      );

      // Process results
      const employeesData =
        employees.status === "fulfilled" ? employees.value : [];
      const payrollsData =
        payrolls.status === "fulfilled" ? payrolls.value : [];
      const attendanceData =
        attendance.status === "fulfilled" ? attendance.value : [];
      const statsData = stats.status === "fulfilled" ? stats.value : null;

      console.log("📊 Dashboard data loaded:", {
        employees: employeesData.length,
        payrolls: payrollsData.length,
        attendance: attendanceData.length,
        stats: !!statsData,
      });

      if (statsData) {
        this.renderEnhancedDashboard(statsData);
      } else {
        this.renderDashboardStats(employeesData, payrollsData, attendanceData);
      }

      this.renderRecentActivities(payrollsData);
    } catch (error) {
      console.error("💥 Error loading dashboard:", error);
      this.renderDashboardStats([], [], []);
      this.renderRecentActivities([]);
      this.showNotification("Gagal memuat dashboard", "error");
    }
  },

  showDashboardLoading() {
    const statsContainer = document.getElementById("dashboardStats");
    const activitiesContainer = document.getElementById("recentActivities");

    if (statsContainer) {
      statsContainer.innerHTML = `
        <div style="text-align: center; padding: 2rem;">
          <div style="font-size: 2rem; margin-bottom: 1rem;">📊</div>
          <p>Memuat data dashboard...</p>
        </div>
      `;
    }

    if (activitiesContainer) {
      activitiesContainer.innerHTML = `
        <div style="text-align: center; padding: 1rem;">
          <p>Memuat aktivitas terbaru...</p>
        </div>
      `;
    }
  },

  renderEnhancedDashboard(statsData) {
    const statsContainer = document.getElementById("dashboardStats");
    if (!statsContainer) return;

    const stats = statsData.stats || {};

    statsContainer.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-number">${stats.total_employees || 0}</div>
          <div class="stat-label">Total Karyawan</div>
        </div>
        <div class="stat-card">
          <div class="stat-number">${stats.active_payroll || 0}</div>
          <div class="stat-label">Gaji Dibayar</div>
        </div>
        <div class="stat-card">
          <div class="stat-number">Rp ${(stats.total_loans || 0).toLocaleString(
            "id-ID"
          )}</div>
          <div class="stat-label">Total Kasbon</div>
        </div>
        <div class="stat-card">
          <div class="stat-number">${stats.recent_payrolls?.length || 0}</div>
          <div class="stat-label">Periode Aktif</div>
        </div>
      </div>
    `;
  },

  renderDashboardStats(employees, payrolls, attendance) {
    const statsContainer = document.getElementById("dashboardStats");
    if (!statsContainer) return;

    // Data validation yang lebih robust
    const employeesArray = Array.isArray(employees) ? employees : [];
    const payrollsArray = Array.isArray(payrolls) ? payrolls : [];
    const attendanceArray = Array.isArray(attendance) ? attendance : [];

    const totalSalary = payrollsArray.reduce((sum, p) => {
      const salary = p?.net_salary ? parseFloat(p.net_salary) : 0;
      return sum + (isNaN(salary) ? 0 : salary);
    }, 0);

    const presentToday = attendanceArray.filter(
      (a) => a && a.status === "present"
    ).length;

    const today = new Date().toISOString().split("T")[0];
    const todayAttendance = attendanceArray.filter(
      (a) => a && a.work_date === today
    ).length;

    statsContainer.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card">
          <div class="stat-number">${employeesArray.length}</div>
          <div class="stat-label">Total Karyawan</div>
        </div>
        <div class="stat-card">
          <div class="stat-number">${payrollsArray.length}</div>
          <div class="stat-label">Gaji Dibayar</div>
        </div>
        <div class="stat-card">
          <div class="stat-number">Rp ${totalSalary.toLocaleString(
            "id-ID"
          )}</div>
          <div class="stat-label">Total Pengeluaran</div>
        </div>
        <div class="stat-card">
          <div class="stat-number">${todayAttendance}</div>
          <div class="stat-label">Hadir Hari Ini</div>
        </div>
      </div>
    `;
  },

  renderRecentActivities(payrolls) {
    const activitiesContainer = document.getElementById("recentActivities");
    if (!activitiesContainer) return;

    const payrollsArray = Array.isArray(payrolls) ? payrolls : [];
    const recentPayrolls = payrollsArray.slice(0, 5);

    if (recentPayrolls.length === 0) {
      activitiesContainer.innerHTML = `
        <div class="card">
          <div style="text-align: center; padding: 2rem; color: var(--gray);">
            <div style="font-size: 3rem; margin-bottom: 1rem;">📝</div>
            <p>Tidak ada aktivitas penggajian terbaru</p>
          </div>
        </div>
      `;
      return;
    }

    activitiesContainer.innerHTML = recentPayrolls
      .map((payroll) => {
        const netSalary = payroll?.net_salary
          ? parseFloat(payroll.net_salary)
          : 0;
        const employeeName =
          payroll?.name || payroll?.employee_name || "Unknown";
        const position = payroll?.position || "";
        const period = payroll?.period || "";

        return `
          <div class="card" style="margin-bottom: 1rem;">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <div style="flex: 1;">
                <strong>${employeeName}</strong>
                <div style="color: var(--gray); font-size: 0.875rem;">
                  ${position} • ${
          period
            ? new Date(period + "-01").toLocaleDateString("id-ID", {
                month: "long",
                year: "numeric",
              })
            : "Unknown Period"
        }
                </div>
              </div>
              <div style="text-align: right; margin-left: 1rem;">
                <div style="font-weight: bold; color: var(--success);">
                  Rp ${netSalary.toLocaleString("id-ID")}
                </div>
                <span class="badge badge-success">Dibayar</span>
              </div>
            </div>
          </div>
        `;
      })
      .join("");
  },

  // Enhanced API call dengan error handling yang lebih baik
  async apiCall(endpoint, options = {}) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

    try {
      const response = await fetch(`${this.apiBase}${endpoint}`, {
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...options.headers,
        },
        signal: controller.signal,
        ...options,
      });

      clearTimeout(timeoutId);

      if (response.status === 401) {
        console.warn("🔐 Unauthorized, redirecting to login");
        this.redirectToLogin();
        throw new Error("Unauthorized");
      }

      if (response.status === 403) {
        this.showNotification("Akses ditolak", "error");
        throw new Error("Forbidden");
      }

      if (!response.ok) {
        const errorText = await response.text();
        console.error(`❌ API error ${response.status}:`, errorText);
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      // Coba parse sebagai JSON
      try {
        return await response.json();
      } catch (parseError) {
        console.warn("⚠️ Response is not JSON, returning raw text");
        return await response.text();
      }
    } catch (error) {
      clearTimeout(timeoutId);

      if (error.name === "AbortError") {
        this.showNotification("Timeout: Server tidak merespons", "error");
        throw new Error("Request timeout");
      }

      console.error(`❌ API call failed for ${endpoint}:`, error);

      if (error.message.includes("Failed to fetch")) {
        this.showNotification("Tidak dapat terhubung ke server", "error");
      }

      throw error;
    }
  },

  setupGlobalErrorHandling() {
    window.addEventListener("error", (event) => {
      console.error("Global error:", event.error);
      this.showNotification("Terjadi kesalahan dalam aplikasi", "error");
    });

    window.addEventListener("unhandledrejection", (event) => {
      console.error("Unhandled promise rejection:", event.reason);
      this.showNotification("Terjadi kesalahan dalam aplikasi", "error");
    });
  },

  showFatalError(message) {
    document.body.innerHTML = `
      <div style="display: flex; justify-content: center; align-items: center; height: 100vh; background: var(--light);">
        <div class="card" style="max-width: 500px; text-align: center;">
          <div style="font-size: 4rem; margin-bottom: 1rem;">❌</div>
          <h2>Application Error</h2>
          <p>${message}</p>
          <div class="form-actions">
            <button class="btn btn-primary" onclick="location.reload()">
              🔄 Refresh Application
            </button>
          </div>
        </div>
      </div>
    `;
  },

  showNotification(message, type = "info") {
    // Remove existing notifications
    const existingNotifications =
      document.querySelectorAll(".app-notification");
    existingNotifications.forEach((notif) => notif.remove());

    const notification = document.createElement("div");
    notification.className = `app-notification message ${type}`;
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      z-index: 10000;
      max-width: 300px;
      padding: 1rem;
      border-radius: 8px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      animation: slideIn 0.3s ease-out;
    `;

    // Style berdasarkan type
    const styles = {
      info: {
        background: "var(--info-light)",
        color: "var(--info)",
        border: "1px solid var(--info)",
      },
      success: {
        background: "var(--success-light)",
        color: "var(--success)",
        border: "1px solid var(--success)",
      },
      error: {
        background: "var(--error-light)",
        color: "var(--error)",
        border: "1px solid var(--error)",
      },
      warning: {
        background: "var(--warning-light)",
        color: "var(--warning)",
        border: "1px solid var(--warning)",
      },
    };

    Object.assign(notification.style, styles[type]);
    notification.textContent = message;

    document.body.appendChild(notification);

    // Auto remove after 5 seconds
    setTimeout(() => {
      if (notification.parentNode) {
        notification.style.animation = "slideOut 0.3s ease-in";
        setTimeout(() => notification.remove(), 300);
      }
    }, 5000);
  },
};

// Add CSS animations
const style = document.createElement("style");
style.textContent = `
  @keyframes slideIn {
    from { transform: translateX(100%); opacity: 0; }
    to { transform: translateX(0); opacity: 1; }
  }
  @keyframes slideOut {
    from { transform: translateX(0); opacity: 1; }
    to { transform: translateX(100%); opacity: 0; }
  }
`;
document.head.appendChild(style);

// Initialize app dengan error handling
function initializeApp() {
  try {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => App.init());
    } else {
      App.init();
    }
  } catch (error) {
    console.error("💥 Failed to initialize app:", error);
    App.showFatalError("Gagal memulai aplikasi. Silakan refresh browser.");
  }
}

// Start the application
initializeApp();

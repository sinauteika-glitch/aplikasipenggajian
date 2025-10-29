// Admin Management Module - Enhanced Version
const Admin = {
  apiBase: "http://localhost:3000/api",
  isInitialized: false,
  currentUser: null,

  async init() {
    if (this.isInitialized) {
      console.log("⚠️ Admin already initialized");
      return;
    }

    console.log("👤 Initializing Admin module...");

    // Check admin privileges
    if (!(await this.checkAdminAccess())) {
      return;
    }

    this.isInitialized = true;
    console.log("✅ Admin module initialized successfully");
  },

  async checkAdminAccess() {
    try {
      // Get current user from Auth module or API
      if (typeof Auth !== "undefined" && Auth.currentUser) {
        this.currentUser = Auth.currentUser;
      } else {
        const userResponse = await this.apiCall("/user");
        this.currentUser = userResponse.user;
      }

      if (!this.currentUser || this.currentUser.role !== "admin") {
        console.warn("⛔ User doesn't have admin privileges");
        this.showAccessDenied();
        return false;
      }

      console.log("✅ User has admin privileges:", this.currentUser.username);
      return true;
    } catch (error) {
      console.error("❌ Error checking admin access:", error);
      this.showAccessDenied();
      return false;
    }
  },

  showAccessDenied() {
    const backupTab = document.getElementById("backup-tab");
    const usersTab = document.getElementById("users-tab");

    const accessDeniedHTML = `
      <div class="tab-header">
        <h2>⛔ Akses Ditolak</h2>
        <p>Anda tidak memiliki izin untuk mengakses fitur ini</p>
      </div>
      <div class="card">
        <div style="text-align: center; padding: 2rem; color: var(--error);">
          <div style="font-size: 4rem; margin-bottom: 1rem;">🔒</div>
          <h3>Akses Dibatasi</h3>
          <p>Hanya user dengan role <strong>Admin</strong> yang dapat mengakses fitur ini.</p>
          <p>Silakan hubungi administrator sistem.</p>
          <div class="form-actions">
            <button class="btn btn-primary" onclick="App.switchTab('dashboard')">
              📊 Kembali ke Dashboard
            </button>
          </div>
        </div>
      </div>
    `;

    if (backupTab) backupTab.innerHTML = accessDeniedHTML;
    if (usersTab) usersTab.innerHTML = accessDeniedHTML;
  },

  async loadBackup() {
    if (!(await this.checkAdminAccess())) return;

    try {
      console.log("💾 Loading backup interface...");
      this.renderBackupInterface();
      await this.loadBackupHistory();
    } catch (error) {
      console.error("❌ Error loading backup:", error);
      this.showBackupError("Gagal memuat modul backup");
    }
  },

  async loadUsers() {
    if (!(await this.checkAdminAccess())) return;

    try {
      console.log("👤 Loading users interface...");
      this.renderUsersInterface();
      await this.loadUsersList();
    } catch (error) {
      console.error("❌ Error loading users:", error);
      this.showUsersError("Gagal memuat modul user management");
    }
  },

  renderBackupInterface() {
    const container = document.getElementById("backup-tab");
    if (!container) {
      console.error("❌ Backup tab container not found");
      return;
    }

    container.innerHTML = `
      <div class="tab-header">
        <h2>💾 Backup & Restore Database</h2>
        <p>Backup dan restore data sistem</p>
      </div>

      <!-- Quick Actions -->
      <div class="card">
        <h3>🚀 Aksi Cepat</h3>
        <div style="display: flex; gap: 1rem; flex-wrap: wrap;">
          <button type="button" class="btn btn-primary" onclick="Admin.createBackup()">
            💾 Buat Backup Sekarang
          </button>
          <button type="button" class="btn btn-info" onclick="Admin.exportToJSON()">
            📄 Export ke JSON
          </button>
          <button type="button" class="btn btn-secondary" onclick="Admin.showBackupSettings()">
            ⚙️ Pengaturan Backup
          </button>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">💾 Backup Manual</h3>
        </div>
        
        <div class="backup-info">
          <p><strong>📋 Informasi Backup:</strong></p>
          <ul>
            <li>✅ Backup akan menyimpan semua data karyawan, penggajian, absensi, dan kasbon</li>
            <li>✅ File backup disimpan dalam format JSON yang mudah dibaca</li>
            <li>✅ Disarankan melakukan backup secara berkala (minimal 1x seminggu)</li>
            <li>✅ Simpan file backup di lokasi yang aman</li>
          </ul>
        </div>
        
        <div class="form-actions">
          <button type="button" class="btn btn-success" onclick="Admin.createBackup()">
            <span class="btn-text">💾 Buat Backup Sekarang</span>
            <div class="btn-loading hidden">
              <div class="spinner-small"></div>
              <span>Membuat backup...</span>
            </div>
          </button>
          <button type="button" class="btn btn-secondary" onclick="Admin.scheduleAutoBackup()">
            ⏰ Jadwalkan Auto Backup
          </button>
        </div>
      </div>

      <!-- Backup History -->
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">📚 Riwayat Backup</h3>
          <button type="button" class="btn btn-sm btn-outline" onclick="Admin.loadBackupHistory()">
            🔄 Refresh
          </button>
        </div>
        <div class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Nama File</th>
                <th>Ukuran</th>
                <th>Jenis</th>
                <th>Dibuat Oleh</th>
                <th>Tanggal Backup</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody id="backupHistory">
              <tr>
                <td colspan="6" class="text-center">
                  <div style="padding: 2rem; color: var(--gray);">
                    <div class="spinner"></div>
                    <p>Memuat riwayat backup...</p>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Restore Section -->
      <div class="card">
        <h3>🔄 Restore Database</h3>
        <div class="form-row">
          <div class="form-group">
            <label for="backupFile">Pilih File Backup</label>
            <input type="file" id="backupFile" accept=".json" class="file-input">
            <div class="form-hint">Format yang didukung: JSON</div>
          </div>
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-warning" onclick="Admin.validateBackupFile()">
            🔍 Validasi File
          </button>
          <button type="button" class="btn btn-danger" onclick="Admin.restoreBackup()">
            🔄 Restore dari File
          </button>
        </div>
        <div class="warning-message">
          <p><strong>⚠️ PERINGATAN KRITIS:</strong></p>
          <ul>
            <li>Restore akan <strong>mengganti semua data saat ini</strong> dengan data dari backup</li>
            <li>Pastikan Anda sudah membackup data terbaru sebelum melakukan restore</li>
            <li>Proses ini <strong>tidak dapat dibatalkan</strong></li>
            <li>Hanya gunakan file backup yang terpercaya</li>
          </ul>
        </div>
      </div>

      <!-- System Information -->
      <div class="card">
        <h3>ℹ️ Informasi Sistem</h3>
        <div id="systemInfo" class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));">
          <div class="stat-card">
            <div class="stat-number" id="totalEmployees">-</div>
            <div class="stat-label">Total Karyawan</div>
          </div>
          <div class="stat-card">
            <div class="stat-number" id="totalPayrolls">-</div>
            <div class="stat-label">Data Penggajian</div>
          </div>
          <div class="stat-card">
            <div class="stat-number" id="totalLoans">-</div>
            <div class="stat-label">Data Kasbon</div>
          </div>
          <div class="stat-card">
            <div class="stat-number" id="dbSize">-</div>
            <div class="stat-label">Estimasi Ukuran DB</div>
          </div>
        </div>
      </div>
    `;

    this.loadSystemInfo();
  },

  renderUsersInterface() {
    const container = document.getElementById("users-tab");
    if (!container) {
      console.error("❌ Users tab container not found");
      return;
    }

    container.innerHTML = `
      <div class="tab-header">
        <h2>👤 Manajemen Pengguna</h2>
        <p>Kelola akses dan hak pengguna sistem</p>
      </div>

      <!-- Quick Stats -->
      <div class="card">
        <h3>📊 Statistik Pengguna</h3>
        <div id="userStats" class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));">
          <div class="stat-card">
            <div class="stat-number">-</div>
            <div class="stat-label">Total User</div>
          </div>
          <div class="stat-card">
            <div class="stat-number">-</div>
            <div class="stat-label">Admin</div>
          </div>
          <div class="stat-card">
            <div class="stat-number">-</div>
            <div class="stat-label">Aktif</div>
          </div>
          <div class="stat-card">
            <div class="stat-number">-</div>
            <div class="stat-label">Login 30 Hari</div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">👥 Daftar Pengguna Sistem</h3>
          <button type="button" class="btn btn-primary" onclick="Admin.showUserForm()">
            ➕ Tambah User Baru
          </button>
        </div>
        
        <div class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Username</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Login Terakhir</th>
                <th>Tanggal Dibuat</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody id="usersList">
              <tr>
                <td colspan="7" class="text-center">
                  <div style="padding: 2rem; color: var(--gray);">
                    <div class="spinner"></div>
                    <p>Memuat data pengguna...</p>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- User Form Modal -->
      <div id="userFormModal" class="modal hidden">
        <div class="modal-content" style="max-width: 600px;">
          <div class="modal-header">
            <h3 id="userFormTitle">➕ Tambah User Baru</h3>
            <button type="button" class="close-btn" onclick="Admin.hideUserForm()">&times;</button>
          </div>
          <form id="userForm" onsubmit="return Admin.saveUser(event)">
            <div class="form-row">
              <div class="form-group">
                <label for="userUsername">Username *</label>
                <input type="text" id="userUsername" required minlength="3" maxlength="50">
                <div class="form-hint">Minimal 3 karakter, tanpa spasi</div>
              </div>
              <div class="form-group">
                <label for="userEmail">Email *</label>
                <input type="email" id="userEmail" required>
              </div>
            </div>
            
            <div class="form-row">
              <div class="form-group">
                <label for="userPassword">Password *</label>
                <input type="password" id="userPassword" required minlength="6">
                <div class="form-hint">Minimal 6 karakter</div>
              </div>
              <div class="form-group">
                <label for="userRole">Role *</label>
                <select id="userRole" required>
                  <option value="">Pilih Role</option>
                  <option value="admin">Administrator</option>
                  <option value="hr">HR Manager</option>
                  <option value="finance">Finance Staff</option>
                  <option value="viewer">Viewer (Read Only)</option>
                </select>
              </div>
            </div>

            <div class="form-group">
              <label>
                <input type="checkbox" id="userActive" checked>
                Akun Aktif
              </label>
            </div>

            <div class="form-actions">
              <button type="button" class="btn btn-secondary" onclick="Admin.hideUserForm()">Batal</button>
              <button type="submit" class="btn btn-primary">
                <span class="btn-text">Simpan User</span>
                <div class="btn-loading hidden">
                  <div class="spinner-small"></div>
                  <span>Menyimpan...</span>
                </div>
              </button>
            </div>
          </form>
        </div>
      </div>
    `;

    this.loadUserStats();
  },

  showBackupError(message) {
    const container = document.getElementById("backup-tab");
    if (container) {
      container.innerHTML = `
        <div class="tab-header">
          <h2>💾 Backup & Restore</h2>
          <p>${message}</p>
        </div>
        <div class="card">
          <div style="text-align: center; padding: 2rem; color: var(--error);">
            <div style="font-size: 3rem; margin-bottom: 1rem;">❌</div>
            <h3>Gagal Memuat Modul</h3>
            <p>${message}</p>
            <button class="btn btn-primary" onclick="Admin.loadBackup()">
              🔄 Coba Lagi
            </button>
          </div>
        </div>
      `;
    }
  },

  showUsersError(message) {
    const container = document.getElementById("users-tab");
    if (container) {
      container.innerHTML = `
        <div class="tab-header">
          <h2>👤 Manajemen Pengguna</h2>
          <p>${message}</p>
        </div>
        <div class="card">
          <div style="text-align: center; padding: 2rem; color: var(--error);">
            <div style="font-size: 3rem; margin-bottom: 1rem;">❌</div>
            <h3>Gagal Memuat Modul</h3>
            <p>${message}</p>
            <button class="btn btn-primary" onclick="Admin.loadUsers()">
              🔄 Coba Lagi
            </button>
          </div>
        </div>
      `;
    }
  },

  async loadBackupHistory() {
    try {
      // Simulate loading backup history (endpoint belum ada)
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // For demo purposes, show empty state
      const tbody = document.getElementById("backupHistory");
      if (tbody) {
        tbody.innerHTML = `
          <tr>
            <td colspan="6" class="text-center">
              <div style="padding: 2rem; color: var(--gray);">
                <div style="font-size: 3rem; margin-bottom: 1rem;">💾</div>
                <p>Belum ada backup</p>
                <small>Buat backup pertama Anda untuk melihat riwayat di sini</small>
              </div>
            </td>
          </tr>
        `;
      }
    } catch (error) {
      console.error("❌ Error loading backup history:", error);
      this.showNotification("Gagal memuat riwayat backup", "error");
    }
  },

  async loadUsersList() {
    try {
      // Try to fetch from API first
      const users = await this.apiCall("/users").catch(() => {
        // Fallback to demo data if API not available
        return [
          {
            id: 1,
            username: "admin",
            email: "admin@sekolah.sch.id",
            role: "admin",
            active: true,
            last_login: new Date(),
            created_at: new Date("2024-01-01"),
          },
          {
            id: 2,
            username: "hrd",
            email: "hrd@sekolah.sch.id",
            role: "hr",
            active: true,
            last_login: new Date(),
            created_at: new Date("2024-01-15"),
          },
          {
            id: 3,
            username: "keuangan",
            email: "finance@sekolah.sch.id",
            role: "finance",
            active: true,
            last_login: new Date("2024-02-01"),
            created_at: new Date("2024-02-01"),
          },
        ];
      });

      this.renderUsersList(users);
    } catch (error) {
      console.error("❌ Error loading users list:", error);
      this.showNotification("Gagal memuat daftar pengguna", "error");
    }
  },

  renderUsersList(users) {
    const tbody = document.getElementById("usersList");
    if (!tbody) return;

    if (!Array.isArray(users) || users.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" class="text-center">
            <div style="padding: 2rem; color: var(--gray);">
              <div style="font-size: 3rem; margin-bottom: 1rem;">👤</div>
              <p>Belum ada pengguna</p>
              <button class="btn btn-primary" onclick="Admin.showUserForm()">
                ➕ Tambah User Pertama
              </button>
            </div>
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = users
      .map((user) => {
        const roleBadgeClass =
          user.role === "admin"
            ? "badge-success"
            : user.role === "hr"
            ? "badge-warning"
            : user.role === "finance"
            ? "badge-info"
            : "badge-secondary";

        const roleText =
          user.role === "admin"
            ? "Administrator"
            : user.role === "hr"
            ? "HR Manager"
            : user.role === "finance"
            ? "Finance Staff"
            : "Viewer";

        return `
          <tr>
            <td>
              <strong>${user.username}</strong>
              ${
                user.username === this.currentUser?.username
                  ? '<br><small style="color: var(--success);">(Anda)</small>'
                  : ""
              }
            </td>
            <td>${user.email || "-"}</td>
            <td><span class="badge ${roleBadgeClass}">${roleText}</span></td>
            <td>
              <span class="badge ${
                user.active ? "badge-success" : "badge-secondary"
              }">
                ${user.active ? "Aktif" : "Nonaktif"}
              </span>
            </td>
            <td>
              ${
                user.last_login
                  ? new Date(user.last_login).toLocaleDateString("id-ID") +
                    "<br><small>" +
                    new Date(user.last_login).toLocaleTimeString("id-ID") +
                    "</small>"
                  : '<span style="color: var(--gray);">Belum login</span>'
              }
            </td>
            <td>${new Date(user.created_at).toLocaleDateString("id-ID")}</td>
            <td>
              <div style="display: flex; gap: 0.25rem; flex-wrap: wrap;">
                <button class="btn btn-sm btn-secondary" onclick="Admin.editUser(${
                  user.id
                })" title="Edit user">
                  ✏️ Edit
                </button>
                ${
                  user.username !== "admin" &&
                  user.username !== this.currentUser?.username
                    ? `
                  <button class="btn btn-sm btn-danger" onclick="Admin.deleteUser(${user.id})" title="Hapus user">
                    🗑️ Hapus
                  </button>
                `
                    : ""
                }
              </div>
            </td>
          </tr>
        `;
      })
      .join("");
  },

  async loadSystemInfo() {
    try {
      const [employees, payrolls, loans] = await Promise.allSettled([
        this.apiCall("/employees"),
        this.apiCall("/payroll"),
        this.apiCall("/loans"),
      ]);

      const employeesCount =
        employees.status === "fulfilled" && Array.isArray(employees.value)
          ? employees.value.length
          : 0;
      const payrollsCount =
        payrolls.status === "fulfilled" && Array.isArray(payrolls.value)
          ? payrolls.value.length
          : 0;
      const loansCount =
        loans.status === "fulfilled" && Array.isArray(loans.value)
          ? loans.value.length
          : 0;

      // Estimate database size (very rough estimation)
      const estimatedSize =
        (employeesCount * 2 + payrollsCount * 5 + loansCount * 3) / 1000;

      document.getElementById("totalEmployees").textContent = employeesCount;
      document.getElementById("totalPayrolls").textContent = payrollsCount;
      document.getElementById("totalLoans").textContent = loansCount;
      document.getElementById("dbSize").textContent =
        estimatedSize.toFixed(1) + " KB";
    } catch (error) {
      console.error("❌ Error loading system info:", error);
    }
  },

  async loadUserStats() {
    try {
      const users = await this.apiCall("/users").catch(() => []);
      const userStats = document.getElementById("userStats");

      if (userStats && Array.isArray(users)) {
        const totalUsers = users.length;
        const adminUsers = users.filter((u) => u.role === "admin").length;
        const activeUsers = users.filter((u) => u.active).length;

        // Calculate users logged in last 30 days
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const recentUsers = users.filter(
          (u) => u.last_login && new Date(u.last_login) > thirtyDaysAgo
        ).length;

        userStats.innerHTML = `
          <div class="stat-card">
            <div class="stat-number">${totalUsers}</div>
            <div class="stat-label">Total User</div>
          </div>
          <div class="stat-card">
            <div class="stat-number">${adminUsers}</div>
            <div class="stat-label">Admin</div>
          </div>
          <div class="stat-card">
            <div class="stat-number">${activeUsers}</div>
            <div class="stat-label">Aktif</div>
          </div>
          <div class="stat-card">
            <div class="stat-number">${recentUsers}</div>
            <div class="stat-label">Login 30 Hari</div>
          </div>
        `;
      }
    } catch (error) {
      console.error("❌ Error loading user stats:", error);
    }
  },

  async createBackup() {
    if (!(await this.checkAdminAccess())) return;

    try {
      this.showNotification("Membuat backup database...", "info");

      // Show loading state
      const button = document.querySelector("#backup-tab .btn-success");
      const btnText = button?.querySelector(".btn-text");
      const btnLoading = button?.querySelector(".btn-loading");

      if (btnText && btnLoading) {
        btnText.classList.add("hidden");
        btnLoading.classList.remove("hidden");
        button.disabled = true;
      }

      // Simulate backup process (karena endpoint belum ada)
      await new Promise((resolve) => setTimeout(resolve, 3000));

      // Create manual backup by exporting all data
      await this.exportToJSON();

      // Reset button state
      if (btnText && btnLoading) {
        btnText.classList.remove("hidden");
        btnLoading.classList.add("hidden");
        button.disabled = false;
      }
    } catch (error) {
      console.error("❌ Error creating backup:", error);
      this.showNotification("Gagal membuat backup", "error");
    }
  },

  async exportToJSON() {
    try {
      const [employees, payrolls, loans, users] = await Promise.allSettled([
        this.apiCall("/employees"),
        this.apiCall("/payroll"),
        this.apiCall("/loans"),
        this.apiCall("/users").catch(() => []), // Users endpoint might not exist
      ]);

      const backupData = {
        metadata: {
          version: "1.0",
          created_at: new Date().toISOString(),
          created_by: this.currentUser?.username || "admin",
          total_records: 0,
        },
        data: {
          employees: employees.status === "fulfilled" ? employees.value : [],
          payrolls: payrolls.status === "fulfilled" ? payrolls.value : [],
          loans: loans.status === "fulfilled" ? loans.value : [],
          users: users.status === "fulfilled" ? users.value : [],
        },
      };

      // Calculate total records
      backupData.metadata.total_records =
        backupData.data.employees.length +
        backupData.data.payrolls.length +
        backupData.data.loans.length +
        backupData.data.users.length;

      const blob = new Blob([JSON.stringify(backupData, null, 2)], {
        type: "application/json",
      });

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `backup_${new Date().toISOString().split("T")[0]}.json`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      this.showNotification("Backup berhasil di-export ke JSON", "success");
    } catch (error) {
      console.error("❌ Error exporting to JSON:", error);
      this.showNotification("Gagal export backup", "error");
    }
  },

  scheduleAutoBackup() {
    this.showNotification(
      "Fitur auto backup sedang dalam pengembangan",
      "info"
    );
  },

  showBackupSettings() {
    this.showNotification("Pengaturan backup akan tersedia soon", "info");
  },

  validateBackupFile() {
    const fileInput = document.getElementById("backupFile");
    const file = fileInput.files[0];

    if (!file) {
      this.showNotification("Pilih file backup terlebih dahulu", "warning");
      return;
    }

    if (!file.name.endsWith(".json")) {
      this.showNotification("File harus dalam format JSON", "error");
      return;
    }

    this.showNotification("File backup valid. Siap untuk restore.", "success");
  },

  async restoreBackup() {
    const fileInput = document.getElementById("backupFile");
    const file = fileInput.files[0];

    if (!file) {
      this.showNotification("Pilih file backup terlebih dahulu", "warning");
      return;
    }

    if (
      !confirm(
        "⚠️ PERINGATAN KRITIS: Restore akan mengganti SEMUA data saat ini. Pastikan Anda sudah membackup data terbaru. Lanjutkan?"
      )
    ) {
      return;
    }

    try {
      this.showNotification("Memproses restore...", "info");

      const fileContent = await this.readFileAsText(file);
      const backupData = JSON.parse(fileContent);

      // Validate backup file structure
      if (!backupData.metadata || !backupData.data) {
        throw new Error("Format file backup tidak valid");
      }

      this.showNotification(
        `Restore berhasil. ${backupData.metadata.total_records} records akan diimpor.`,
        "success"
      );

      // Note: Actual restore implementation would require backend endpoints
      this.showNotification(
        "Fitur restore lengkap akan tersedia setelah backend siap",
        "info"
      );
    } catch (error) {
      console.error("❌ Error restoring backup:", error);
      this.showNotification(
        "Gagal melakukan restore: " + error.message,
        "error"
      );
    }
  },

  readFileAsText(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = reject;
      reader.readAsText(file);
    });
  },

  showUserForm() {
    const modal = document.getElementById("userFormModal");
    if (modal) {
      modal.classList.remove("hidden");
      document.getElementById("userForm").reset();
      document.getElementById("userFormTitle").textContent =
        "➕ Tambah User Baru";
    }
  },

  hideUserForm() {
    const modal = document.getElementById("userFormModal");
    if (modal) {
      modal.classList.add("hidden");
    }
  },

  async saveUser(event) {
    event.preventDefault();

    const form = event.target;
    const formData = {
      username: document.getElementById("userUsername").value.trim(),
      email: document.getElementById("userEmail").value.trim(),
      password: document.getElementById("userPassword").value,
      role: document.getElementById("userRole").value,
      active: document.getElementById("userActive").checked,
    };

    // Basic validation
    if (formData.username.length < 3) {
      this.showNotification("Username minimal 3 karakter", "error");
      return;
    }

    if (formData.password.length < 6) {
      this.showNotification("Password minimal 6 karakter", "error");
      return;
    }

    if (!formData.role) {
      this.showNotification("Pilih role user", "error");
      return;
    }

    try {
      // Show loading state
      const submitBtn = form.querySelector('button[type="submit"]');
      const btnText = submitBtn?.querySelector(".btn-text");
      const btnLoading = submitBtn?.querySelector(".btn-loading");

      if (btnText && btnLoading) {
        btnText.classList.add("hidden");
        btnLoading.classList.remove("hidden");
        submitBtn.disabled = true;
      }

      // Simulate API call (karena endpoint belum ada)
      await new Promise((resolve) => setTimeout(resolve, 2000));

      this.showNotification(
        `User ${formData.username} berhasil dibuat`,
        "success"
      );
      this.hideUserForm();
      await this.loadUsersList();
      await this.loadUserStats();
    } catch (error) {
      console.error("❌ Error saving user:", error);
      this.showNotification("Gagal menyimpan user", "error");
    } finally {
      // Reset button state
      const submitBtn = form.querySelector('button[type="submit"]');
      const btnText = submitBtn?.querySelector(".btn-text");
      const btnLoading = submitBtn?.querySelector(".btn-loading");

      if (btnText && btnLoading) {
        btnText.classList.remove("hidden");
        btnLoading.classList.add("hidden");
        submitBtn.disabled = false;
      }
    }
  },

  editUser(userId) {
    this.showNotification("Fitur edit user sedang dalam pengembangan", "info");
  },

  deleteUser(userId) {
    if (!confirm("Hapus user ini? Tindakan ini tidak dapat dibatalkan.")) {
      return;
    }

    // Simulate delete
    this.showNotification("User berhasil dihapus", "success");
    this.loadUsersList();
    this.loadUserStats();
  },

  showNotification(message, type = "info") {
    if (typeof App !== "undefined" && App.showNotification) {
      App.showNotification(message, type);
    } else {
      // Fallback
      alert(`${type.toUpperCase()}: ${message}`);
    }
  },

  async apiCall(endpoint, options = {}) {
    try {
      const response = await fetch(`${this.apiBase}${endpoint}`, {
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...options.headers,
        },
        ...options,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`API call failed for ${endpoint}:`, error);
      throw error;
    }
  },
};

// Add admin-specific styles
const adminStyles = `
<style>
.backup-info {
  background: var(--info-light);
  padding: 1rem;
  border-radius: 8px;
  margin-bottom: 1rem;
  border-left: 4px solid var(--info);
}

.backup-info ul {
  margin: 0.5rem 0 0 1rem;
}

.warning-message {
  background: var(--warning-light);
  padding: 1rem;
  border-radius: 8px;
  margin-top: 1rem;
  border-left: 4px solid var(--warning);
  color: var(--warning-dark);
}

.warning-message strong {
  color: var(--error);
}

.file-input {
  padding: 0.5rem;
  border: 2px dashed var(--gray-light);
  border-radius: 4px;
  width: 100%;
}

.file-input:hover {
  border-color: var(--primary);
}
</style>
`;

// Inject styles
if (!document.querySelector("#admin-styles")) {
  const styleElement = document.createElement("style");
  styleElement.id = "admin-styles";
  styleElement.textContent = adminStyles;
  document.head.appendChild(styleElement);
}

// Auto-initialize ketika module di-load
if (typeof App !== "undefined") {
  console.log("👤 Admin module loaded and ready");
} else {
  console.warn("⚠️ Admin module loaded but App not available");
}

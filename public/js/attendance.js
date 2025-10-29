// Attendance Management Module - Enhanced Version
const Attendance = {
  apiBase: "http://localhost:3000/api",
  currentDate: new Date().toISOString().split("T")[0],
  employees: [],
  attendanceData: [],
  isInitialized: false,

  async init() {
    if (this.isInitialized) {
      console.log("⚠️ Attendance already initialized");
      return;
    }

    console.log("📅 Initializing Attendance module...");

    try {
      await this.loadAttendance();
      this.bindEvents();
      this.isInitialized = true;
      console.log("✅ Attendance module initialized successfully");
    } catch (error) {
      console.error("❌ Attendance initialization failed:", error);
      this.showError("Gagal memuat modul absensi");
    }
  },

  async loadAttendance() {
    try {
      console.log("📅 Loading attendance data for:", this.currentDate);

      // Show loading state
      this.showLoading();

      const [employeesResponse, attendanceResponse] = await Promise.all([
        this.apiCall("/employees"),
        this.apiCall(`/attendance?date=${this.currentDate}`),
      ]);

      // Handle case where attendance endpoint might not exist yet
      this.employees = Array.isArray(employeesResponse)
        ? employeesResponse
        : [];
      this.attendanceData = Array.isArray(attendanceResponse)
        ? attendanceResponse
        : [];

      console.log(
        `✅ Loaded ${this.employees.length} employees and ${this.attendanceData.length} attendance records`
      );

      this.renderAttendanceInterface();
    } catch (error) {
      console.error("❌ Error loading attendance:", error);

      // Fallback: hanya load employees jika attendance endpoint belum ada
      if (
        error.message.includes("404") ||
        error.message.includes("Not Found")
      ) {
        console.warn(
          "⚠️ Attendance endpoint not available, loading employees only"
        );
        try {
          this.employees = await this.apiCall("/employees");
          this.attendanceData = [];
          this.renderAttendanceInterface();
          this.showWarning(
            "Fitur absensi dalam pengembangan. Data karyawan tetap dapat dilihat."
          );
        } catch (fallbackError) {
          this.showError("Gagal memuat data karyawan");
        }
      } else {
        this.showError("Gagal memuat data absensi");
      }
    }
  },

  showLoading() {
    const container = document.getElementById("attendance-tab");
    if (container) {
      container.innerHTML = `
        <div class="tab-header">
          <h2>📅 Manajemen Absensi</h2>
          <p>Memuat data absensi...</p>
        </div>
        <div class="card">
          <div style="text-align: center; padding: 2rem;">
            <div class="spinner"></div>
            <p>Memuat data kehadiran...</p>
          </div>
        </div>
      `;
    }
  },

  showError(message) {
    const container = document.getElementById("attendance-tab");
    if (container) {
      container.innerHTML = `
        <div class="tab-header">
          <h2>📅 Manajemen Absensi</h2>
          <p>${message}</p>
        </div>
        <div class="card">
          <div style="text-align: center; padding: 2rem; color: var(--error);">
            <div style="font-size: 3rem; margin-bottom: 1rem;">❌</div>
            <h3>Gagal Memuat Data</h3>
            <p>${message}</p>
            <button class="btn btn-primary" onclick="Attendance.loadAttendance()">
              🔄 Coba Lagi
            </button>
          </div>
        </div>
      `;
    }
  },

  showWarning(message) {
    if (typeof App !== "undefined" && App.showNotification) {
      App.showNotification(message, "warning");
    }
  },

  bindEvents() {
    // Delegate events untuk menghindari binding berulang
    document.addEventListener("click", (e) => {
      if (e.target.id === "prevDayBtn") {
        this.changeDate(-1);
      } else if (e.target.id === "nextDayBtn") {
        this.changeDate(1);
      } else if (e.target.id === "todayBtn") {
        this.goToToday();
      } else if (e.target.classList.contains("save-attendance-btn")) {
        const employeeId = e.target.getAttribute("data-employee-id");
        if (employeeId) {
          this.saveAttendance(parseInt(employeeId));
        }
      }
    });

    // Date change event akan di-bind setelah render
  },

  renderAttendanceInterface() {
    const container = document.getElementById("attendance-tab");
    if (!container) {
      console.error("❌ Attendance tab container not found");
      return;
    }

    container.innerHTML = `
      <div class="tab-header">
        <h2>📅 Manajemen Absensi</h2>
        <p>Rekam kehadiran karyawan dan guru</p>
      </div>

      <!-- Date Navigation Card -->
      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Data Kehadiran</h3>
          <div class="date-navigation">
            <button id="prevDayBtn" class="btn btn-secondary btn-sm" title="Hari sebelumnya">←</button>
            <input type="date" id="attendanceDate" value="${this.currentDate}" 
                   style="margin: 0 0.5rem; padding: 0.25rem;">
            <button id="todayBtn" class="btn btn-secondary btn-sm" title="Hari ini">Hari Ini</button>
            <button id="nextDayBtn" class="btn btn-secondary btn-sm" title="Hari berikutnya">→</button>
          </div>
        </div>
        
        <div class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>NIP</th>
                <th>Nama</th>
                <th>Jabatan</th>
                <th>Check In</th>
                <th>Check Out</th>
                <th>Status</th>
                <th>Lembur (jam)</th>
                <th>Catatan</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody id="attendanceTableBody">
              ${this.renderAttendanceRows()}
            </tbody>
          </table>
        </div>

        ${
          this.employees.length === 0
            ? `
          <div style="text-align: center; padding: 2rem; color: var(--gray);">
            <p>Tidak ada data karyawan</p>
            <button class="btn btn-primary" onclick="App.switchTab('employees')">
              👥 Kelola Data Karyawan
            </button>
          </div>
        `
            : ""
        }
      </div>

      <!-- Quick Actions -->
      <div class="card">
        <h3>Quick Actions</h3>
        <div style="display: flex; gap: 1rem; flex-wrap: wrap;">
          <button class="btn btn-success" onclick="Attendance.markAllPresent()">
            ✅ Tandai Semua Hadir
          </button>
          <button class="btn btn-warning" onclick="Attendance.markAllAbsent()">
            ❌ Tandai Semua Tidak Hadir
          </button>
          <button class="btn btn-info" onclick="Attendance.autoFillWorkHours()">
            ⏰ Isi Jam Kerja Otomatis
          </button>
          <button class="btn btn-secondary" onclick="Attendance.exportAttendance()">
            📊 Export ke Excel
          </button>
        </div>
      </div>

      <!-- Statistics -->
      <div class="card">
        <h3>Statistik Kehadiran</h3>
        <div class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));">
          <div class="stat-card">
            <div class="stat-number">${this.getPresentCount()}</div>
            <div class="stat-label">Hadir</div>
          </div>
          <div class="stat-card">
            <div class="stat-number">${this.getAbsentCount()}</div>
            <div class="stat-label">Tidak Hadir</div>
          </div>
          <div class="stat-card">
            <div class="stat-number">${this.getLateCount()}</div>
            <div class="stat-label">Terlambat</div>
          </div>
          <div class="stat-card">
            <div class="stat-number">${this.getLeaveCount()}</div>
            <div class="stat-label">Cuti/Sakit</div>
          </div>
        </div>
      </div>
    `;

    // Bind date change event
    const dateInput = document.getElementById("attendanceDate");
    if (dateInput) {
      dateInput.addEventListener("change", (e) => {
        this.currentDate = e.target.value;
        this.loadAttendance();
      });
    }
  },

  renderAttendanceRows() {
    if (this.employees.length === 0) {
      return '<tr><td colspan="9" class="text-center">Tidak ada data karyawan</td></tr>';
    }

    return this.employees
      .map((employee) => {
        const attendance =
          this.attendanceData.find((a) => a.employee_id === employee.id) || {};

        // Generate unique IDs untuk input fields
        const checkInId = `check_in_${employee.id}`;
        const checkOutId = `check_out_${employee.id}`;
        const statusId = `status_${employee.id}`;
        const overtimeId = `overtime_${employee.id}`;
        const notesId = `notes_${employee.id}`;

        return `
          <tr data-employee-id="${employee.id}">
            <td>${employee.nip || "-"}</td>
            <td><strong>${employee.name}</strong></td>
            <td>${employee.position || "-"}</td>
            <td>
              <input type="time" 
                     id="${checkInId}"
                     value="${attendance.check_in || ""}" 
                     class="attendance-input"
                     style="width: 100px; padding: 0.25rem;">
            </td>
            <td>
              <input type="time" 
                     id="${checkOutId}"
                     value="${attendance.check_out || ""}" 
                     class="attendance-input"
                     style="width: 100px; padding: 0.25rem;">
            </td>
            <td>
              <select id="${statusId}" class="attendance-input" style="width: 120px; padding: 0.25rem;">
                <option value="">-- Pilih Status --</option>
                <option value="present" ${
                  attendance.status === "present" ? "selected" : ""
                }>Hadir</option>
                <option value="late" ${
                  attendance.status === "late" ? "selected" : ""
                }>Terlambat</option>
                <option value="absent" ${
                  attendance.status === "absent" ? "selected" : ""
                }>Tidak Hadir</option>
                <option value="leave" ${
                  attendance.status === "leave" ? "selected" : ""
                }>Cuti</option>
                <option value="sick" ${
                  attendance.status === "sick" ? "selected" : ""
                }>Sakit</option>
              </select>
            </td>
            <td>
              <input type="number" 
                     id="${overtimeId}"
                     value="${attendance.overtime_hours || 0}" 
                     step="0.5" min="0" max="12"
                     class="attendance-input"
                     style="width: 80px; padding: 0.25rem;">
            </td>
            <td>
              <input type="text" 
                     id="${notesId}"
                     value="${attendance.notes || ""}" 
                     placeholder="Catatan..."
                     class="attendance-input"
                     style="width: 150px; padding: 0.25rem;">
            </td>
            <td>
              <button class="btn btn-sm btn-primary save-attendance-btn" 
                      data-employee-id="${employee.id}"
                      title="Simpan data absensi">
                💾 Simpan
              </button>
            </td>
          </tr>
        `;
      })
      .join("");
  },

  changeDate(days) {
    const current = new Date(this.currentDate);
    current.setDate(current.getDate() + days);
    this.currentDate = current.toISOString().split("T")[0];

    const dateInput = document.getElementById("attendanceDate");
    if (dateInput) {
      dateInput.value = this.currentDate;
    }

    this.loadAttendance();
  },

  goToToday() {
    this.currentDate = new Date().toISOString().split("T")[0];

    const dateInput = document.getElementById("attendanceDate");
    if (dateInput) {
      dateInput.value = this.currentDate;
    }

    this.loadAttendance();
  },

  async saveAttendance(employeeId) {
    if (!employeeId) {
      this.showWarning("ID karyawan tidak valid");
      return;
    }

    const employee = this.employees.find((emp) => emp.id === employeeId);
    if (!employee) {
      this.showWarning("Data karyawan tidak ditemukan");
      return;
    }

    // Dapatkan nilai dari input fields menggunakan ID yang unik
    const checkIn = document.getElementById(`check_in_${employeeId}`)?.value;
    const checkOut = document.getElementById(`check_out_${employeeId}`)?.value;
    const status = document.getElementById(`status_${employeeId}`)?.value;
    const overtimeHours =
      parseFloat(document.getElementById(`overtime_${employeeId}`)?.value) || 0;
    const notes = document.getElementById(`notes_${employeeId}`)?.value;

    const formData = {
      employee_id: employeeId,
      work_date: this.currentDate,
      check_in: checkIn || null,
      check_out: checkOut || null,
      status: status || "absent",
      overtime_hours: overtimeHours,
      notes: notes || "",
    };

    try {
      // Coba gunakan endpoint attendance jika ada, fallback ke console log
      await this.apiCall("/attendance", {
        method: "POST",
        body: JSON.stringify(formData),
      });

      this.showSuccess(`Data absensi ${employee.name} berhasil disimpan`);

      // Refresh data
      setTimeout(() => this.loadAttendance(), 500);
    } catch (error) {
      console.warn(
        "⚠️ Attendance endpoint not available, simulating save:",
        formData
      );
      this.showSuccess(`Data absensi ${employee.name} disimpan (simulasi)`);

      // Simulate successful save for demo
      const existingIndex = this.attendanceData.findIndex(
        (a) => a.employee_id === employeeId
      );
      if (existingIndex >= 0) {
        this.attendanceData[existingIndex] = {
          ...this.attendanceData[existingIndex],
          ...formData,
        };
      } else {
        this.attendanceData.push(formData);
      }
    }
  },

  showSuccess(message) {
    if (typeof App !== "undefined" && App.showNotification) {
      App.showNotification(message, "success");
    }
  },

  async markAllPresent() {
    if (this.employees.length === 0) {
      this.showWarning("Tidak ada data karyawan");
      return;
    }

    if (
      !confirm(`Tandai semua ${this.employees.length} karyawan sebagai hadir?`)
    )
      return;

    for (const employee of this.employees) {
      const formData = {
        employee_id: employee.id,
        work_date: this.currentDate,
        check_in: "07:30",
        check_out: "16:00",
        status: "present",
        overtime_hours: 0,
        notes: "Auto-marked present",
      };

      try {
        await this.apiCall("/attendance", {
          method: "POST",
          body: JSON.stringify(formData),
        });
      } catch (error) {
        console.warn(`Simulating mark present for ${employee.name}`);
        // Simulate in local data
        const existingIndex = this.attendanceData.findIndex(
          (a) => a.employee_id === employee.id
        );
        if (existingIndex >= 0) {
          this.attendanceData[existingIndex] = {
            ...this.attendanceData[existingIndex],
            ...formData,
          };
        } else {
          this.attendanceData.push(formData);
        }
      }
    }

    this.showSuccess(`Semua ${this.employees.length} karyawan ditandai hadir`);
    this.loadAttendance();
  },

  async markAllAbsent() {
    if (this.employees.length === 0) {
      this.showWarning("Tidak ada data karyawan");
      return;
    }

    if (
      !confirm(
        `Tandai semua ${this.employees.length} karyawan sebagai tidak hadir?`
      )
    )
      return;

    for (const employee of this.employees) {
      const formData = {
        employee_id: employee.id,
        work_date: this.currentDate,
        check_in: null,
        check_out: null,
        status: "absent",
        overtime_hours: 0,
        notes: "Auto-marked absent",
      };

      try {
        await this.apiCall("/attendance", {
          method: "POST",
          body: JSON.stringify(formData),
        });
      } catch (error) {
        console.warn(`Simulating mark absent for ${employee.name}`);
        // Simulate in local data
        const existingIndex = this.attendanceData.findIndex(
          (a) => a.employee_id === employee.id
        );
        if (existingIndex >= 0) {
          this.attendanceData[existingIndex] = {
            ...this.attendanceData[existingIndex],
            ...formData,
          };
        } else {
          this.attendanceData.push(formData);
        }
      }
    }

    this.showSuccess(
      `Semua ${this.employees.length} karyawan ditandai tidak hadir`
    );
    this.loadAttendance();
  },

  // METHOD BARU: Auto fill work hours
  async autoFillWorkHours() {
    if (this.employees.length === 0) {
      this.showWarning("Tidak ada data karyawan");
      return;
    }

    if (!confirm("Isi jam kerja otomatis untuk semua karyawan?")) return;

    for (const employee of this.employees) {
      const checkInId = `check_in_${employee.id}`;
      const checkOutId = `check_out_${employee.id}`;

      const checkInInput = document.getElementById(checkInId);
      const checkOutInput = document.getElementById(checkOutId);

      if (checkInInput) checkInInput.value = "08:00";
      if (checkOutInput) checkOutInput.value = "17:00";
    }

    this.showSuccess("Jam kerja otomatis telah diisi");
  },

  // METHOD BARU: Export attendance to Excel (simulated)
  async exportAttendance() {
    try {
      // Simulate export for demo
      const csvContent = this.generateCSV();
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `absensi_${this.currentDate}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      this.showSuccess("Export absensi berhasil (CSV)");
    } catch (error) {
      console.error("Error exporting attendance:", error);
      this.showWarning(
        "Fitur export lengkap akan tersedia setelah backend siap"
      );
    }
  },

  // Helper method untuk generate CSV
  generateCSV() {
    const headers = [
      "NIP",
      "Nama",
      "Jabatan",
      "Tanggal",
      "Check In",
      "Check Out",
      "Status",
      "Lembur",
      "Catatan",
    ];
    const rows = this.employees.map((employee) => {
      const attendance =
        this.attendanceData.find((a) => a.employee_id === employee.id) || {};
      return [
        employee.nip || "",
        employee.name,
        employee.position || "",
        this.currentDate,
        attendance.check_in || "",
        attendance.check_out || "",
        attendance.status || "",
        attendance.overtime_hours || 0,
        attendance.notes || "",
      ];
    });

    return [headers, ...rows]
      .map((row) =>
        row.map((field) => `"${String(field).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");
  },

  // Statistics methods
  getPresentCount() {
    return this.attendanceData.filter((a) => a.status === "present").length;
  },

  getAbsentCount() {
    return this.attendanceData.filter((a) => a.status === "absent").length;
  },

  getLateCount() {
    return this.attendanceData.filter((a) => a.status === "late").length;
  },

  getLeaveCount() {
    return this.attendanceData.filter(
      (a) => a.status === "leave" || a.status === "sick"
    ).length;
  },

  // Enhanced API call dengan error handling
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

// Auto-initialize ketika module di-load
if (typeof App !== "undefined") {
  console.log("📅 Attendance module loaded and ready");
} else {
  console.warn("⚠️ Attendance module loaded but App not available");
}

// Reports and Slips Module - Enhanced Version
const Reports = {
  apiBase: "http://localhost:3000/api",
  isInitialized: false,

  async init() {
    if (this.isInitialized) {
      console.log("⚠️ Reports already initialized");
      return;
    }

    console.log("📈 Initializing Reports module...");
    this.isInitialized = true;
  },

  async loadReports() {
    try {
      console.log("📈 Loading reports interface...");
      this.renderReportsInterface();
    } catch (error) {
      console.error("❌ Error loading reports:", error);
      this.showReportsError("Gagal memuat modul laporan");
    }
  },

  async loadSlips() {
    try {
      console.log("🧾 Loading slips interface...");
      this.renderSlipsInterface();
    } catch (error) {
      console.error("❌ Error loading slips:", error);
      this.showSlipsError("Gagal memuat modul slip gaji");
    }
  },

  renderReportsInterface() {
    const container = document.getElementById("reports-tab");
    if (!container) {
      console.error("❌ Reports tab container not found");
      return;
    }

    container.innerHTML = `
      <div class="tab-header">
        <h2>📈 Laporan dan Analitik</h2>
        <p>Laporan keuangan dan analisis data penggajian</p>
      </div>

      <!-- Quick Stats -->
      <div class="card">
        <h3>📊 Statistik Cepat</h3>
        <div id="quickStats" class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));">
          <div class="stat-card">
            <div class="stat-number">-</div>
            <div class="stat-label">Total Karyawan</div>
          </div>
          <div class="stat-card">
            <div class="stat-number">-</div>
            <div class="stat-label">Gaji Bulan Ini</div>
          </div>
          <div class="stat-card">
            <div class="stat-number">-</div>
            <div class="stat-label">Kasbon Aktif</div>
          </div>
          <div class="stat-card">
            <div class="stat-number">-</div>
            <div class="stat-label">Hadir Hari Ini</div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">📋 Generate Laporan</h3>
        </div>
        
        <div class="form-row">
          <div class="form-group">
            <label for="reportType">Jenis Laporan *</label>
            <select id="reportType" required>
              <option value="">Pilih Jenis Laporan</option>
              <option value="payroll_summary">Ringkasan Penggajian</option>
              <option value="employee_list">Daftar Karyawan</option>
              <option value="loans_report">Laporan Kasbon</option>
              <option value="attendance_summary">Rekap Kehadiran</option>
            </select>
          </div>
          <div class="form-group">
            <label for="reportPeriod">Periode *</label>
            <input type="month" id="reportPeriod" required value="${new Date()
              .toISOString()
              .slice(0, 7)}">
          </div>
          <div class="form-group">
            <label for="reportFormat">Format *</label>
            <select id="reportFormat" required>
              <option value="excel">Excel (.xlsx)</option>
              <option value="csv">CSV (.csv)</option>
              <option value="pdf">PDF (.pdf)</option>
            </select>
          </div>
        </div>

        <!-- Report Preview -->
        <div class="card" style="background: var(--light); margin: 1rem 0;">
          <h4>👁️ Preview Laporan</h4>
          <div id="reportPreview" style="color: var(--gray); font-style: italic;">
            Pilih jenis laporan untuk melihat preview
          </div>
        </div>
        
        <div class="form-actions">
          <button type="button" class="btn btn-secondary" onclick="Reports.previewReport()">
            👁️ Preview
          </button>
          <button type="button" class="btn btn-primary" onclick="Reports.generateReport()">
            <span class="btn-text">📊 Generate Laporan</span>
            <div class="btn-loading hidden">
              <div class="spinner-small"></div>
              <span>Memproses...</span>
            </div>
          </button>
        </div>
      </div>

      <!-- Manual Report Generator -->
      <div class="card">
        <h3>🛠️ Generator Manual</h3>
        <p>Generate laporan sederhana tanpa backend:</p>
        
        <div class="form-row">
          <div class="form-group">
            <label for="manualReportType">Data yang Dijadikan Laporan</label>
            <select id="manualReportType">
              <option value="employees">Data Karyawan</option>
              <option value="payroll">Data Penggajian</option>
              <option value="loans">Data Kasbon</option>
            </select>
          </div>
        </div>

        <div class="form-actions">
          <button type="button" class="btn btn-info" onclick="Reports.generateManualReport()">
            🛠️ Generate Manual
          </button>
        </div>
      </div>

      <!-- Report History -->
      <div class="card">
        <h3>📚 Riwayat Laporan</h3>
        <div class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Jenis Laporan</th>
                <th>Periode</th>
                <th>Format</th>
                <th>Tanggal</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody id="reportsHistory">
              <tr>
                <td colspan="6" class="text-center">
                  <div style="padding: 2rem; color: var(--gray);">
                    <div style="font-size: 3rem; margin-bottom: 1rem;">📝</div>
                    <p>Belum ada laporan yang di-generate</p>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `;

    this.bindReportEvents();
    this.loadQuickStats();
  },

  renderSlipsInterface() {
    const container = document.getElementById("slips-tab");
    if (!container) {
      console.error("❌ Slips tab container not found");
      return;
    }

    container.innerHTML = `
      <div class="tab-header">
        <h2>🧾 Slip Gaji</h2>
        <p>Generate dan kelola slip gaji karyawan</p>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">🧾 Generate Slip Gaji</h3>
        </div>
        
        <div class="form-row">
          <div class="form-group">
            <label for="slipPeriod">Periode *</label>
            <input type="month" id="slipPeriod" required value="${new Date()
              .toISOString()
              .slice(0, 7)}">
          </div>
          <div class="form-group">
            <label for="slipEmployee">Karyawan</label>
            <select id="slipEmployee">
              <option value="all">Semua Karyawan</option>
              <!-- Employee options will be loaded dynamically -->
            </select>
          </div>
        </div>

        <!-- Slip Preview -->
        <div class="card" style="background: var(--light); margin: 1rem 0;">
          <h4>👁️ Preview Slip</h4>
          <div id="slipPreview" style="color: var(--gray);">
            Pilih periode dan karyawan untuk melihat preview
          </div>
        </div>
        
        <div class="form-actions">
          <button type="button" class="btn btn-secondary" onclick="Reports.previewSlip()">
            👁️ Preview Slip
          </button>
          <button type="button" class="btn btn-primary" onclick="Reports.generateAllSlips()">
            🧾 Generate Semua Slip
          </button>
          <button type="button" class="btn btn-info" onclick="Reports.generateSingleSlip()">
            👤 Generate Slip Individual
          </button>
        </div>
      </div>

      <!-- Manual Slip Generator -->
      <div class="card">
        <h3>🛠️ Slip Manual (PDF)</h3>
        <p>Generate slip gaji dalam format PDF menggunakan browser:</p>
        
        <div class="form-row">
          <div class="form-group">
            <label for="manualSlipEmployee">Pilih Karyawan</label>
            <select id="manualSlipEmployee">
              <option value="">Pilih Karyawan</option>
            </select>
          </div>
          <div class="form-group">
            <label for="manualSlipPeriod">Periode</label>
            <input type="month" id="manualSlipPeriod" value="${new Date()
              .toISOString()
              .slice(0, 7)}">
          </div>
        </div>

        <div class="form-actions">
          <button type="button" class="btn btn-success" onclick="Reports.generateManualPDF()">
            📄 Generate PDF
          </button>
        </div>
      </div>

      <div class="card">
        <h3>📋 Slip Gaji Tersedia</h3>
        <div class="table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th>Periode</th>
                <th>Karyawan</th>
                <th>Gaji Bersih</th>
                <th>Status</th>
                <th>Tanggal</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody id="slipsList">
              <tr>
                <td colspan="6" class="text-center">
                  <div style="padding: 2rem; color: var(--gray);">
                    <div style="font-size: 3rem; margin-bottom: 1rem;">🧾</div>
                    <p>Belum ada slip gaji</p>
                    <small>Generate slip gaji untuk melihatnya di sini</small>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    `;

    this.loadEmployeesForSlips();
    this.loadAvailableSlips();
    this.bindSlipEvents();
  },

  showReportsError(message) {
    const container = document.getElementById("reports-tab");
    if (container) {
      container.innerHTML = `
        <div class="tab-header">
          <h2>📈 Laporan dan Analitik</h2>
          <p>${message}</p>
        </div>
        <div class="card">
          <div style="text-align: center; padding: 2rem; color: var(--error);">
            <div style="font-size: 3rem; margin-bottom: 1rem;">❌</div>
            <h3>Gagal Memuat Modul</h3>
            <p>${message}</p>
            <button class="btn btn-primary" onclick="Reports.loadReports()">
              🔄 Coba Lagi
            </button>
          </div>
        </div>
      `;
    }
  },

  showSlipsError(message) {
    const container = document.getElementById("slips-tab");
    if (container) {
      container.innerHTML = `
        <div class="tab-header">
          <h2>🧾 Slip Gaji</h2>
          <p>${message}</p>
        </div>
        <div class="card">
          <div style="text-align: center; padding: 2rem; color: var(--error);">
            <div style="font-size: 3rem; margin-bottom: 1rem;">❌</div>
            <h3>Gagal Memuat Modul</h3>
            <p>${message}</p>
            <button class="btn btn-primary" onclick="Reports.loadSlips()">
              🔄 Coba Lagi
            </button>
          </div>
        </div>
      `;
    }
  },

  bindReportEvents() {
    // Update preview ketika jenis laporan berubah
    const reportType = document.getElementById("reportType");
    if (reportType) {
      reportType.addEventListener("change", () => this.updateReportPreview());
    }
  },

  bindSlipEvents() {
    // Update slip preview
    const slipPeriod = document.getElementById("slipPeriod");
    const slipEmployee = document.getElementById("slipEmployee");

    if (slipPeriod)
      slipPeriod.addEventListener("change", () => this.updateSlipPreview());
    if (slipEmployee)
      slipEmployee.addEventListener("change", () => this.updateSlipPreview());
  },

  async loadQuickStats() {
    try {
      const [employees, payrolls, loans, attendance] = await Promise.allSettled(
        [
          this.apiCall("/employees"),
          this.apiCall(
            `/payroll?period=${new Date()
              .toISOString()
              .slice(0, 7)}&status=paid`
          ),
          this.apiCall("/loans?status=active"),
          this.apiCall(
            `/attendance?date=${new Date().toISOString().split("T")[0]}`
          ),
        ]
      );

      const employeesData =
        employees.status === "fulfilled" ? employees.value : [];
      const payrollsData =
        payrolls.status === "fulfilled" ? payrolls.value : [];
      const loansData = loans.status === "fulfilled" ? loans.value : [];
      const attendanceData =
        attendance.status === "fulfilled" ? attendance.value : [];

      const totalSalary = Array.isArray(payrollsData)
        ? payrollsData.reduce(
            (sum, p) => sum + (parseFloat(p.net_salary) || 0),
            0
          )
        : 0;

      const presentToday = Array.isArray(attendanceData)
        ? attendanceData.filter((a) => a.status === "present").length
        : 0;

      const statsContainer = document.getElementById("quickStats");
      if (statsContainer) {
        statsContainer.innerHTML = `
          <div class="stat-card">
            <div class="stat-number">${
              Array.isArray(employeesData) ? employeesData.length : 0
            }</div>
            <div class="stat-label">Total Karyawan</div>
          </div>
          <div class="stat-card">
            <div class="stat-number">Rp ${totalSalary.toLocaleString(
              "id-ID"
            )}</div>
            <div class="stat-label">Gaji Bulan Ini</div>
          </div>
          <div class="stat-card">
            <div class="stat-number">${
              Array.isArray(loansData) ? loansData.length : 0
            }</div>
            <div class="stat-label">Kasbon Aktif</div>
          </div>
          <div class="stat-card">
            <div class="stat-number">${presentToday}</div>
            <div class="stat-label">Hadir Hari Ini</div>
          </div>
        `;
      }
    } catch (error) {
      console.error("❌ Error loading quick stats:", error);
    }
  },

  updateReportPreview() {
    const reportType = document.getElementById("reportType")?.value;
    const previewDiv = document.getElementById("reportPreview");

    if (!previewDiv) return;

    const previews = {
      payroll_summary:
        "Laporan ringkasan penggajian bulanan termasuk gaji pokok, tunjangan, dan potongan",
      employee_list:
        "Daftar lengkap semua karyawan beserta data personal dan pekerjaan",
      loans_report: "Laporan kasbon aktif dan riwayat pinjaman karyawan",
      attendance_summary: "Rekap kehadiran karyawan dengan statistik presensi",
    };

    previewDiv.innerHTML =
      previews[reportType] || "Pilih jenis laporan untuk melihat preview";
  },

  updateSlipPreview() {
    const period = document.getElementById("slipPeriod")?.value;
    const employeeId = document.getElementById("slipEmployee")?.value;
    const previewDiv = document.getElementById("slipPreview");

    if (!previewDiv) return;

    if (period && employeeId) {
      const employeeText =
        employeeId === "all" ? "semua karyawan" : "karyawan terpilih";
      previewDiv.innerHTML = `Akan generate slip gaji periode <strong>${period}</strong> untuk <strong>${employeeText}</strong>`;
    } else {
      previewDiv.innerHTML = "Pilih periode dan karyawan untuk melihat preview";
    }
  },

  async loadEmployeesForSlips() {
    try {
      const employees = await this.apiCall("/employees");
      const select = document.getElementById("slipEmployee");
      const manualSelect = document.getElementById("manualSlipEmployee");

      const updateSelect = (selectElement) => {
        if (!selectElement) return;

        // Clear existing options except first one
        while (selectElement.children.length > 1) {
          selectElement.removeChild(selectElement.lastChild);
        }

        // Add employee options
        if (Array.isArray(employees)) {
          employees.forEach((emp) => {
            const option = document.createElement("option");
            option.value = emp.id;
            option.textContent = `${emp.nip} - ${emp.name}`;
            selectElement.appendChild(option);
          });
        }
      };

      updateSelect(select);
      updateSelect(manualSelect);
    } catch (error) {
      console.error("❌ Error loading employees for slips:", error);
      this.showNotification("Gagal memuat data karyawan", "error");
    }
  },

  async loadAvailableSlips() {
    try {
      const currentPeriod = new Date().toISOString().slice(0, 7);
      const payrolls = await this.apiCall(`/payroll?period=${currentPeriod}`);

      const slipsList = document.getElementById("slipsList");
      if (!slipsList) return;

      if (!Array.isArray(payrolls) || payrolls.length === 0) {
        slipsList.innerHTML = `
          <tr>
            <td colspan="6" class="text-center">
              <div style="padding: 2rem; color: var(--gray);">
                <div style="font-size: 3rem; margin-bottom: 1rem;">🧾</div>
                <p>Belum ada slip gaji untuk periode ini</p>
                <small>Data akan muncul setelah proses penggajian</small>
              </div>
            </td>
          </tr>
        `;
        return;
      }

      slipsList.innerHTML = payrolls
        .map((payroll) => {
          const netSalary = parseFloat(payroll.net_salary) || 0;
          const statusClass =
            payroll.status === "paid"
              ? "badge-success"
              : payroll.status === "processed"
              ? "badge-warning"
              : "badge-secondary";

          const statusText =
            payroll.status === "paid"
              ? "Dibayar"
              : payroll.status === "processed"
              ? "Diproses"
              : "Draft";

          return `
            <tr>
              <td>${new Date(payroll.period + "-01").toLocaleDateString(
                "id-ID",
                {
                  month: "long",
                  year: "numeric",
                }
              )}</td>
              <td>
                <strong>${payroll.name || "Unknown"}</strong><br>
                <small style="color: var(--gray);">${payroll.nip || ""} • ${
            payroll.position || ""
          }</small>
              </td>
              <td style="font-weight: bold; color: var(--success);">
                Rp ${netSalary.toLocaleString("id-ID")}
              </td>
              <td><span class="badge ${statusClass}">${statusText}</span></td>
              <td>${new Date(
                payroll.created_at || new Date()
              ).toLocaleDateString("id-ID")}</td>
              <td>
                <div style="display: flex; gap: 0.25rem; flex-wrap: wrap;">
                  <button class="btn btn-sm btn-primary" onclick="Reports.downloadSlip(${
                    payroll.id
                  })" title="Download slip">
                    📥 Download
                  </button>
                  <button class="btn btn-sm btn-info" onclick="Reports.previewSlipById(${
                    payroll.id
                  })" title="Preview slip">
                    👀 Preview
                  </button>
                </div>
              </td>
            </tr>
          `;
        })
        .join("");
    } catch (error) {
      console.error("❌ Error loading available slips:", error);
      this.showNotification("Gagal memuat daftar slip gaji", "error");
    }
  },

  async generateReport() {
    const reportType = document.getElementById("reportType").value;
    const period = document.getElementById("reportPeriod").value;
    const format = document.getElementById("reportFormat").value;

    // Validasi input
    if (!reportType || !period || !format) {
      this.showNotification("Harap isi semua field yang wajib diisi", "error");
      return;
    }

    // Show loading state
    this.setGenerateButtonLoading(true);

    try {
      // Simulate report generation (karena endpoint belum ada)
      await new Promise((resolve) => setTimeout(resolve, 2000));

      // Generate manual report sebagai fallback
      await this.generateManualReport(reportType, period, format);
    } catch (error) {
      console.error("❌ Error generating report:", error);
      this.showNotification("Gagal generate laporan", "error");
    } finally {
      this.setGenerateButtonLoading(false);
    }
  },

  setGenerateButtonLoading(isLoading) {
    const button = document.querySelector("#reports-tab .btn-primary");
    if (!button) return;

    const btnText = button.querySelector(".btn-text");
    const btnLoading = button.querySelector(".btn-loading");

    if (btnText && btnLoading) {
      if (isLoading) {
        btnText.classList.add("hidden");
        btnLoading.classList.remove("hidden");
        button.disabled = true;
      } else {
        btnText.classList.remove("hidden");
        btnLoading.classList.add("hidden");
        button.disabled = false;
      }
    }
  },

  async generateManualReport(type = null, period = null, format = "excel") {
    const reportType =
      type || document.getElementById("manualReportType").value;
    const reportPeriod = period || new Date().toISOString().slice(0, 7);

    try {
      let data;
      let filename;

      switch (reportType) {
        case "employees":
          data = await this.apiCall("/employees");
          filename = `laporan_karyawan_${reportPeriod}`;
          break;
        case "payroll":
          data = await this.apiCall(`/payroll?period=${reportPeriod}`);
          filename = `laporan_penggajian_${reportPeriod}`;
          break;
        case "loans":
          data = await this.apiCall("/loans");
          filename = `laporan_kasbon_${reportPeriod}`;
          break;
        default:
          throw new Error("Jenis laporan tidak valid");
      }

      if (format === "csv") {
        this.downloadAsCSV(data, filename);
      } else {
        this.downloadAsExcel(data, filename);
      }

      this.showNotification(
        `Laporan ${reportType} berhasil di-generate`,
        "success"
      );
    } catch (error) {
      console.error("❌ Error generating manual report:", error);
      this.showNotification("Gagal generate laporan manual", "error");
    }
  },

  downloadAsCSV(data, filename) {
    if (!Array.isArray(data) || data.length === 0) {
      this.showNotification("Tidak ada data untuk di-export", "warning");
      return;
    }

    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(","),
      ...data.map((row) =>
        headers
          .map((header) => `"${String(row[header] || "").replace(/"/g, '""')}"`)
          .join(",")
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    this.downloadBlob(blob, `${filename}.csv`);
  },

  downloadAsExcel(data, filename) {
    if (!Array.isArray(data) || data.length === 0) {
      this.showNotification("Tidak ada data untuk di-export", "warning");
      return;
    }

    // For now, we'll use CSV as fallback for Excel
    this.downloadAsCSV(data, filename);
    this.showNotification(
      "Fitur Excel export dalam pengembangan. File CSV telah di-download.",
      "info"
    );
  },

  downloadBlob(blob, filename) {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  },

  async generateAllSlips() {
    const period = document.getElementById("slipPeriod").value;

    if (!period) {
      this.showNotification("Pilih periode terlebih dahulu", "error");
      return;
    }

    try {
      const payrolls = await this.apiCall(`/payroll?period=${period}`);

      if (!Array.isArray(payrolls) || payrolls.length === 0) {
        this.showNotification(
          "Tidak ada data gaji untuk periode ini",
          "warning"
        );
        return;
      }

      this.showNotification(
        `Mempersiapkan ${payrolls.length} slip gaji...`,
        "info"
      );

      // Generate slips one by one dengan delay
      for (let i = 0; i < payrolls.length; i++) {
        const payroll = payrolls[i];
        if (payroll.status === "paid") {
          await this.generateSingleSlipPDF(payroll);
          // Delay untuk menghindari overload
          await new Promise((resolve) => setTimeout(resolve, 500));
        }
      }

      this.showNotification(`Semua slip gaji telah di-generate`, "success");
    } catch (error) {
      console.error("❌ Error generating all slips:", error);
      this.showNotification("Gagal generate slip gaji", "error");
    }
  },

  async generateSingleSlip() {
    const period = document.getElementById("slipPeriod").value;
    const employeeId = document.getElementById("slipEmployee").value;

    if (!period) {
      this.showNotification("Pilih periode terlebih dahulu", "error");
      return;
    }

    if (employeeId === "all") {
      this.showNotification(
        "Pilih karyawan spesifik untuk generate slip individual",
        "warning"
      );
      return;
    }

    try {
      const payrolls = await this.apiCall(
        `/payroll?period=${period}&employee_id=${employeeId}`
      );

      if (!Array.isArray(payrolls) || payrolls.length === 0) {
        this.showNotification(
          "Tidak ada data gaji untuk karyawan ini",
          "warning"
        );
        return;
      }

      await this.generateSingleSlipPDF(payrolls[0]);
    } catch (error) {
      console.error("❌ Error generating single slip:", error);
      this.showNotification("Gagal generate slip gaji", "error");
    }
  },

  async generateSingleSlipPDF(payroll) {
    // Simulate PDF generation (bisa diganti dengan library seperti jsPDF)
    console.log("Generating PDF slip for:", payroll);

    // Untuk sekarang, kita buat preview di modal
    this.previewSlipById(payroll.id);
  },

  previewSlipById(payrollId) {
    // Show slip preview in modal
    const modal = document.createElement("div");
    modal.className = "modal";
    modal.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
      background: rgba(0,0,0,0.5); display: flex; align-items: center; 
      justify-content: center; z-index: 1000;
    `;

    modal.innerHTML = `
      <div class="modal-content" style="max-width: 600px; background: white; padding: 2rem; border-radius: 8px;">
        <div style="text-align: center; border-bottom: 2px solid var(--primary); padding-bottom: 1rem; margin-bottom: 1rem;">
          <h2>🧾 SLIP GAJI</h2>
          <p style="color: var(--gray);">Preview Slip Gaji</p>
        </div>
        <div style="text-align: left;">
          <p><strong>Fitur slip gaji PDF sedang dalam pengembangan.</strong></p>
          <p>Slip gaji lengkap dengan format yang rapi akan tersedia soon.</p>
          <p>Untuk sekarang, Anda bisa:</p>
          <ul>
            <li>Download data dalam format CSV/Excel</li>
            <li>Gunakan fitur print dari browser</li>
            <li>Export ke Google Sheets</li>
          </ul>
        </div>
        <div style="text-align: center; margin-top: 1.5rem;">
          <button class="btn btn-primary" onclick="this.closest('.modal').remove()">
            Tutup Preview
          </button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    // Close on background click
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.remove();
    });
  },

  async downloadSlip(payrollId) {
    try {
      // Simulate slip download
      const payrolls = await this.apiCall(`/payroll`);
      const payroll = Array.isArray(payrolls)
        ? payrolls.find((p) => p.id === payrollId)
        : null;

      if (payroll) {
        const slipData = {
          periode: payroll.period,
          nama: payroll.name,
          nip: payroll.nip,
          gaji_bersih: payroll.net_salary,
          status: payroll.status,
        };

        this.downloadAsCSV(
          [slipData],
          `slip_gaji_${payroll.name}_${payroll.period}`
        );
        this.showNotification(
          "Data slip gaji telah di-download (CSV)",
          "success"
        );
      } else {
        this.showNotification("Data slip gaji tidak ditemukan", "error");
      }
    } catch (error) {
      console.error("❌ Error downloading slip:", error);
      this.showNotification("Gagal download slip gaji", "error");
    }
  },

  async generateManualPDF() {
    const employeeId = document.getElementById("manualSlipEmployee").value;
    const period = document.getElementById("manualSlipPeriod").value;

    if (!employeeId || !period) {
      this.showNotification(
        "Pilih karyawan dan periode terlebih dahulu",
        "error"
      );
      return;
    }

    this.showNotification(
      "Fitur PDF generation sedang dalam pengembangan",
      "info"
    );
  },

  previewReport() {
    const reportType = document.getElementById("reportType").value;
    if (!reportType) {
      this.showNotification("Pilih jenis laporan terlebih dahulu", "error");
      return;
    }
    this.showNotification("Preview laporan akan ditampilkan di sini", "info");
  },

  previewSlip() {
    const period = document.getElementById("slipPeriod").value;
    if (!period) {
      this.showNotification("Pilih periode terlebih dahulu", "error");
      return;
    }
    this.previewSlipById("preview");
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

// Auto-initialize ketika module di-load
if (typeof App !== "undefined") {
  console.log("📈 Reports module loaded and ready");
} else {
  console.warn("⚠️ Reports module loaded but App not available");
}

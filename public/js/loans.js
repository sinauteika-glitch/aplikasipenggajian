// Loans Management Module (Kasbon) - Enhanced Version
const Loans = {
  apiBase: "http://localhost:3000/api",
  currentLoans: [],
  employees: [],
  isInitialized: false,

  async init() {
    if (this.isInitialized) {
      console.log("⚠️ Loans already initialized");
      return;
    }

    console.log("🏦 Initializing Loans module...");

    try {
      await this.loadLoans();
      this.bindEvents();
      this.isInitialized = true;
      console.log("✅ Loans module initialized successfully");
    } catch (error) {
      console.error("❌ Loans initialization failed:", error);
      this.showError("Gagal memuat modul kasbon");
    }
  },

  async loadLoans() {
    try {
      console.log("🏦 Loading loans data...");

      // Show loading state
      this.showLoading();

      const [loansResponse, employeesResponse] = await Promise.all([
        this.apiCall("/loans"),
        this.apiCall("/employees"),
      ]);

      // Handle potential undefined responses
      this.currentLoans = Array.isArray(loansResponse) ? loansResponse : [];
      this.employees = Array.isArray(employeesResponse)
        ? employeesResponse
        : [];

      console.log(
        `✅ Loaded ${this.currentLoans.length} loans and ${this.employees.length} employees`
      );

      this.renderLoansInterface();
    } catch (error) {
      console.error("❌ Error loading loans:", error);
      this.showError("Gagal memuat data kasbon");
    }
  },

  showLoading() {
    const container = document.getElementById("loans-tab");
    if (container) {
      container.innerHTML = `
        <div class="tab-header">
          <h2>🏦 Manajemen Kasbon</h2>
          <p>Memuat data kasbon...</p>
        </div>
        <div class="card">
          <div style="text-align: center; padding: 2rem;">
            <div class="spinner"></div>
            <p>Memuat data pinjaman...</p>
          </div>
        </div>
      `;
    }
  },

  showError(message) {
    const container = document.getElementById("loans-tab");
    if (container) {
      container.innerHTML = `
        <div class="tab-header">
          <h2>🏦 Manajemen Kasbon</h2>
          <p>${message}</p>
        </div>
        <div class="card">
          <div style="text-align: center; padding: 2rem; color: var(--error);">
            <div style="font-size: 3rem; margin-bottom: 1rem;">❌</div>
            <h3>Gagal Memuat Data</h3>
            <p>${message}</p>
            <button class="btn btn-primary" onclick="Loans.loadLoans()">
              🔄 Coba Lagi
            </button>
          </div>
        </div>
      `;
    }
  },

  bindEvents() {
    // Use event delegation untuk menghindari binding issues
    document.addEventListener("click", (e) => {
      if (e.target.id === "addLoanBtn") {
        this.showLoanForm();
      } else if (e.target.id === "saveLoanBtn") {
        this.saveLoan();
      } else if (e.target.id === "cancelLoanBtn") {
        this.hideLoanForm();
      } else if (e.target.classList.contains("mark-paid-btn")) {
        const loanId = e.target.getAttribute("data-loan-id");
        if (loanId) {
          this.markAsPaid(parseInt(loanId));
        }
      } else if (e.target.classList.contains("view-details-btn")) {
        const loanId = e.target.getAttribute("data-loan-id");
        if (loanId) {
          this.viewLoanDetails(parseInt(loanId));
        }
      }
    });
  },

  renderLoansInterface() {
    const container = document.getElementById("loans-tab");
    if (!container) {
      console.error("❌ Loans tab container not found");
      return;
    }

    container.innerHTML = `
      <div class="tab-header">
        <h2>🏦 Manajemen Kasbon</h2>
        <p>Kelola pinjaman dan cicilan karyawan</p>
      </div>

      <!-- Statistics Card -->
      <div class="card">
        <h3>Statistik Kasbon</h3>
        <div class="stats-grid" style="grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));">
          <div class="stat-card">
            <div class="stat-number">${this.getTotalLoans()}</div>
            <div class="stat-label">Total Kasbon</div>
          </div>
          <div class="stat-card">
            <div class="stat-number">${this.getActiveLoans()}</div>
            <div class="stat-label">Kasbon Aktif</div>
          </div>
          <div class="stat-card">
            <div class="stat-number">Rp ${this.getTotalAmount().toLocaleString(
              "id-ID"
            )}</div>
            <div class="stat-label">Total Nilai</div>
          </div>
          <div class="stat-card">
            <div class="stat-number">Rp ${this.getRemainingAmount().toLocaleString(
              "id-ID"
            )}</div>
            <div class="stat-label">Sisa Hutang</div>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-header">
          <h3 class="card-title">Daftar Kasbon</h3>
          <button id="addLoanBtn" class="btn btn-primary">
            ➕ Tambah Kasbon
          </button>
        </div>
        
        ${
          this.currentLoans.length === 0
            ? `
          <div style="text-align: center; padding: 2rem; color: var(--gray);">
            <p>Tidak ada data kasbon</p>
            <button id="addLoanBtn" class="btn btn-primary">
              ➕ Tambah Kasbon Pertama
            </button>
          </div>
        `
            : `
          <div class="table-container">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Karyawan</th>
                  <th>Jumlah Pinjaman</th>
                  <th>Sisa Hutang</th>
                  <th>Cicilan/Bulan</th>
                  <th>Status</th>
                  <th>Keterangan</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody id="loansTableBody">
                ${this.renderLoansRows()}
              </tbody>
            </table>
          </div>
        `
        }
      </div>

      <!-- Loan Form Modal -->
      <div id="loanFormModal" class="modal hidden">
        <div class="modal-content" style="max-width: 600px;">
          <div class="modal-header">
            <h3>➕ Tambah Kasbon Baru</h3>
            <button type="button" class="close-btn" aria-label="Tutup">&times;</button>
          </div>
          <form id="loanForm">
            <div class="form-row">
              <div class="form-group">
                <label for="loanEmployee">Pilih Karyawan *</label>
                <select id="loanEmployee" required>
                  <option value="">Pilih Karyawan</option>
                  ${this.renderEmployeeOptions()}
                </select>
              </div>
              <div class="form-group">
                <label for="loanDate">Tanggal Pinjaman *</label>
                <input type="date" id="loanDate" required value="${
                  new Date().toISOString().split("T")[0]
                }">
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label for="loanAmount">Jumlah Pinjaman *</label>
                <div style="position: relative;">
                  <span style="position: absolute; left: 10px; top: 50%; transform: translateY(-50%); color: var(--gray);">Rp</span>
                  <input type="number" id="loanAmount" required min="100000" step="50000" 
                         placeholder="0" style="padding-left: 30px;">
                </div>
                <div class="form-hint">Minimal Rp 100.000</div>
              </div>
              <div class="form-group">
                <label for="loanInstallments">Jumlah Cicilan *</label>
                <select id="loanInstallments" required>
                  <option value="1">1x (Lunas 1 bulan)</option>
                  <option value="2">2x (2 bulan)</option>
                  <option value="3" selected>3x (3 bulan)</option>
                  <option value="4">4x (4 bulan)</option>
                  <option value="6">6x (6 bulan)</option>
                  <option value="12">12x (1 tahun)</option>
                </select>
              </div>
            </div>

            <div class="form-group">
              <label for="loanDescription">Keterangan</label>
              <textarea id="loanDescription" rows="3" placeholder="Alasan pinjaman... (opsional)"></textarea>
            </div>

            <!-- Loan Preview -->
            <div class="card" style="background: var(--light);">
              <h4>Preview Cicilan</h4>
              <div id="loanPreview" style="color: var(--gray); font-style: italic;">
                Pilih jumlah pinjaman dan cicilan untuk melihat preview
              </div>
            </div>

            <div class="form-actions">
              <button type="button" id="cancelLoanBtn" class="btn btn-secondary">Batal</button>
              <button type="submit" id="saveLoanBtn" class="btn btn-primary">
                <span class="btn-text">Simpan Kasbon</span>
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

    this.bindModalEvents();
    this.bindLoanPreview();
  },

  renderLoansRows() {
    return this.currentLoans
      .map((loan) => {
        const statusClass =
          loan.status === "paid"
            ? "badge-success"
            : loan.status === "active"
            ? "badge-warning"
            : "badge-secondary";

        const statusText =
          loan.status === "paid"
            ? "Lunas"
            : loan.status === "active"
            ? "Aktif"
            : "Dibatalkan";

        const loanAmount = parseFloat(loan.loan_amount) || 0;
        const remainingAmount = parseFloat(loan.remaining_amount) || 0;
        const monthlyInstallment = parseFloat(loan.monthly_installment) || 0;

        return `
          <tr>
            <td>${new Date(loan.loan_date).toLocaleDateString("id-ID")}</td>
            <td>
              <strong>${loan.name}</strong><br>
              <small style="color: var(--gray);">${loan.nip} • ${
          loan.position
        }</small>
            </td>
            <td style="font-weight: bold; color: var(--error);">
              Rp ${loanAmount.toLocaleString("id-ID")}
            </td>
            <td style="font-weight: bold; color: ${
              remainingAmount > 0 ? "var(--warning)" : "var(--success)"
            };">
              Rp ${remainingAmount.toLocaleString("id-ID")}
            </td>
            <td>Rp ${monthlyInstallment.toLocaleString("id-ID")}</td>
            <td><span class="badge ${statusClass}">${statusText}</span></td>
            <td>${loan.description || "-"}</td>
            <td>
              <div style="display: flex; gap: 0.25rem; flex-wrap: wrap;">
                ${
                  loan.status === "active"
                    ? `
                  <button class="btn btn-sm btn-success mark-paid-btn" 
                          data-loan-id="${loan.id}"
                          title="Tandai sebagai lunas">
                    ✅ Lunasi
                  </button>
                `
                    : ""
                }
                <button class="btn btn-sm btn-info view-details-btn" 
                        data-loan-id="${loan.id}"
                        title="Lihat detail">
                  👀 Detail
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");
  },

  renderEmployeeOptions() {
    if (this.employees.length === 0) {
      return '<option value="">Tidak ada karyawan</option>';
    }

    return this.employees
      .map(
        (emp) =>
          `<option value="${emp.id}">${emp.nip} - ${emp.name} (${emp.position})</option>`
      )
      .join("");
  },

  bindLoanPreview() {
    const amountInput = document.getElementById("loanAmount");
    const installmentsSelect = document.getElementById("loanInstallments");
    const previewDiv = document.getElementById("loanPreview");

    if (amountInput && installmentsSelect && previewDiv) {
      const updatePreview = () => {
        const amount = parseFloat(amountInput.value) || 0;
        const installments = parseInt(installmentsSelect.value) || 1;

        if (amount > 0 && installments > 0) {
          const monthly = amount / installments;
          previewDiv.innerHTML = `
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; margin-top: 0.5rem;">
              <div>Total Pinjaman:</div>
              <div style="font-weight: bold;">Rp ${amount.toLocaleString(
                "id-ID"
              )}</div>
              <div>Jumlah Cicilan:</div>
              <div style="font-weight: bold;">${installments} bulan</div>
              <div>Cicilan per Bulan:</div>
              <div style="font-weight: bold; color: var(--success);">Rp ${monthly.toLocaleString(
                "id-ID"
              )}</div>
            </div>
          `;
        } else {
          previewDiv.innerHTML =
            "Pilih jumlah pinjaman dan cicilan untuk melihat preview";
        }
      };

      amountInput.addEventListener("input", updatePreview);
      installmentsSelect.addEventListener("change", updatePreview);
    }
  },

  showLoanForm() {
    if (this.employees.length === 0) {
      this.showError(
        "Tidak ada data karyawan. Silakan tambah karyawan terlebih dahulu."
      );
      return;
    }

    const modal = document.getElementById("loanFormModal");
    if (modal) {
      modal.classList.remove("hidden");
      // Reset form
      document.getElementById("loanForm")?.reset();
      document.getElementById("loanDate").value = new Date()
        .toISOString()
        .split("T")[0];
    }
  },

  hideLoanForm() {
    const modal = document.getElementById("loanFormModal");
    if (modal) {
      modal.classList.add("hidden");
    }
  },

  async saveLoan() {
    const form = document.getElementById("loanForm");
    if (!form) return;

    // Validasi input
    const employeeId = document.getElementById("loanEmployee").value;
    const loanAmount = parseFloat(document.getElementById("loanAmount").value);
    const installments = parseInt(
      document.getElementById("loanInstallments").value
    );

    if (!employeeId) {
      this.showNotification("Pilih karyawan terlebih dahulu", "error");
      return;
    }

    if (!loanAmount || loanAmount < 100000) {
      this.showNotification("Jumlah pinjaman minimal Rp 100.000", "error");
      return;
    }

    if (!installments || installments < 1) {
      this.showNotification("Pilih jumlah cicilan", "error");
      return;
    }

    const formData = {
      employee_id: employeeId,
      loan_date: document.getElementById("loanDate").value,
      loan_amount: loanAmount,
      description: document.getElementById("loanDescription").value,
      installment_count: installments,
    };

    // Show loading state
    const saveBtn = document.getElementById("saveLoanBtn");
    const btnText = saveBtn?.querySelector(".btn-text");
    const btnLoading = saveBtn?.querySelector(".btn-loading");

    if (saveBtn && btnText && btnLoading) {
      btnText.classList.add("hidden");
      btnLoading.classList.remove("hidden");
      saveBtn.disabled = true;
    }

    try {
      await this.apiCall("/loans", {
        method: "POST",
        body: JSON.stringify(formData),
      });

      this.showNotification("Kasbon berhasil ditambahkan", "success");
      this.hideLoanForm();
      await this.loadLoans(); // Reload data
    } catch (error) {
      console.error("❌ Error saving loan:", error);
      this.showNotification("Gagal menambahkan kasbon", "error");
    } finally {
      // Reset button state
      if (saveBtn && btnText && btnLoading) {
        btnText.classList.remove("hidden");
        btnLoading.classList.add("hidden");
        saveBtn.disabled = false;
      }
    }
  },

  async markAsPaid(loanId) {
    if (!loanId) return;

    const loan = this.currentLoans.find((l) => l.id === loanId);
    if (!loan) {
      this.showNotification("Data kasbon tidak ditemukan", "error");
      return;
    }

    if (!confirm(`Tandai kasbon ${loan.name} sebagai lunas?`)) return;

    try {
      // PERBAIKAN: Endpoint yang benar
      await this.apiCall(`/loans/${loanId}`, {
        method: "PUT",
        body: JSON.stringify({
          remaining_amount: 0,
          status: "paid",
        }),
      });

      this.showNotification("Kasbon berhasil dilunasi", "success");
      await this.loadLoans();
    } catch (error) {
      console.error("❌ Error marking loan as paid:", error);
      this.showNotification("Gagal melunasi kasbon", "error");
    }
  },

  viewLoanDetails(loanId) {
    const loan = this.currentLoans.find((l) => l.id === loanId);
    if (!loan) {
      this.showNotification("Data kasbon tidak ditemukan", "error");
      return;
    }

    const loanAmount = parseFloat(loan.loan_amount) || 0;
    const remainingAmount = parseFloat(loan.remaining_amount) || 0;
    const monthlyInstallment = parseFloat(loan.monthly_installment) || 0;
    const paidAmount = loanAmount - remainingAmount;
    const progress = loanAmount > 0 ? (paidAmount / loanAmount) * 100 : 0;

    const message = `
📋 <strong>Detail Kasbon</strong>

👤 <strong>Karyawan:</strong> ${loan.name} (${loan.nip})
📅 <strong>Tanggal:</strong> ${new Date(loan.loan_date).toLocaleDateString(
      "id-ID"
    )}
💰 <strong>Jumlah Pinjaman:</strong> Rp ${loanAmount.toLocaleString("id-ID")}
📊 <strong>Status:</strong> ${loan.status === "paid" ? "✅ LUNAS" : "🟡 AKTIF"}
⏰ <strong>Cicilan per Bulan:</strong> Rp ${monthlyInstallment.toLocaleString(
      "id-ID"
    )}

📈 <strong>Progress Pembayaran:</strong>
${this.renderProgressBar(progress)}
${paidAmount.toLocaleString("id-ID")} / ${loanAmount.toLocaleString(
      "id-ID"
    )} (${progress.toFixed(1)}%)

${loan.description ? `📝 <strong>Keterangan:</strong> ${loan.description}` : ""}
    `.trim();

    // Gunakan modal atau alert yang lebih baik
    this.showDetailModal(message);
  },

  renderProgressBar(percentage) {
    const width = Math.min(100, Math.max(0, percentage));
    const color =
      width === 100
        ? "var(--success)"
        : width >= 75
        ? "var(--info)"
        : width >= 50
        ? "var(--warning)"
        : "var(--error)";

    return `
      <div style="width: 100%; height: 20px; background: var(--light); border-radius: 10px; overflow: hidden; margin: 0.5rem 0;">
        <div style="width: ${width}%; height: 100%; background: ${color}; transition: width 0.3s ease;"></div>
      </div>
    `;
  },

  showDetailModal(content) {
    // Simple modal untuk detail
    const modal = document.createElement("div");
    modal.className = "modal";
    modal.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100%; height: 100%; 
      background: rgba(0,0,0,0.5); display: flex; align-items: center; 
      justify-content: center; z-index: 1000;
    `;

    modal.innerHTML = `
      <div class="modal-content" style="max-width: 500px; background: white; padding: 2rem; border-radius: 8px;">
        <div style="text-align: center; white-space: pre-line; text-align: left;">
          ${content}
        </div>
        <div style="text-align: center; margin-top: 1.5rem;">
          <button class="btn btn-primary" onclick="this.closest('.modal').remove()">
            Tutup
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

  bindModalEvents() {
    const modal = document.getElementById("loanFormModal");
    if (!modal) return;

    const closeBtn = modal.querySelector(".close-btn");
    const cancelBtn = document.getElementById("cancelLoanBtn");

    if (closeBtn) {
      closeBtn.addEventListener("click", () => this.hideLoanForm());
    }
    if (cancelBtn) {
      cancelBtn.addEventListener("click", () => this.hideLoanForm());
    }

    modal.addEventListener("click", (e) => {
      if (e.target === modal) this.hideLoanForm();
    });

    const loanForm = document.getElementById("loanForm");
    if (loanForm) {
      loanForm.addEventListener("submit", (e) => {
        e.preventDefault();
        this.saveLoan();
      });
    }
  },

  // Statistics methods
  getTotalLoans() {
    return this.currentLoans.length;
  },

  getActiveLoans() {
    return this.currentLoans.filter((loan) => loan.status === "active").length;
  },

  getTotalAmount() {
    return this.currentLoans.reduce(
      (sum, loan) => sum + (parseFloat(loan.loan_amount) || 0),
      0
    );
  },

  getRemainingAmount() {
    return this.currentLoans.reduce(
      (sum, loan) => sum + (parseFloat(loan.remaining_amount) || 0),
      0
    );
  },

  showNotification(message, type = "info") {
    if (typeof App !== "undefined" && App.showNotification) {
      App.showNotification(message, type);
    } else {
      // Fallback
      alert(`${type.toUpperCase()}: ${message}`);
    }
  },

  // Enhanced API call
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
  console.log("🏦 Loans module loaded and ready");
} else {
  console.warn("⚠️ Loans module loaded but App not available");
}

// Payroll Management Module
const Payroll = {
  apiBase: "http://localhost:3000/api",
  employees: [],
  currentPeriod: new Date().toISOString().slice(0, 7), // YYYY-MM

  init() {
    this.bindEvents();
  },

  bindEvents() {
    // Events will be bound after rendering
  },

  async loadPayroll() {
    try {
      const employeesData = await App.apiCall("/employees");
      this.employees = employeesData;
      this.renderPayrollInterface();
    } catch (error) {
      console.error("Error loading payroll:", error);
    }
  },

  renderPayrollInterface() {
    const container = document.getElementById("payroll-tab");
    container.innerHTML = `
            <div class="tab-header">
                <h2>💰 Manajemen Penggajian</h2>
                <p>Hitung dan proses gaji karyawan</p>
            </div>

            <div class="card">
                <div class="card-header">
                    <h3 class="card-title">Hitung Gaji</h3>
                    <div class="period-selector">
                        <label>Periode:</label>
                        <input type="month" id="payrollPeriod" value="${
                          this.currentPeriod
                        }">
                    </div>
                </div>

                <form id="payrollForm">
                    <div class="form-row">
                        <div class="form-group">
                            <label for="payrollEmployee">Pilih Karyawan *</label>
                            <select id="payrollEmployee" required>
                                <option value="">Pilih Karyawan</option>
                                ${this.renderEmployeeOptions()}
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="payrollAllowances">Tunjangan</label>
                            <input type="number" id="payrollAllowances" value="0" min="0">
                        </div>
                        <div class="form-group">
                            <label for="payrollDeductions">Potongan Lainnya</label>
                            <input type="number" id="payrollDeductions" value="0" min="0">
                        </div>
                    </div>
                    <div class="form-actions">
                        <button type="button" class="btn btn-secondary" onclick="Payroll.resetForm()">
                            🔄 Reset
                        </button>
                        <button type="submit" class="btn btn-primary">
                            🧮 Hitung Gaji
                        </button>
                    </div>
                </form>
            </div>

            <div id="calculationResult" class="card hidden">
                <h3>Hasil Perhitungan</h3>
                <div id="resultDetails"></div>
                <div class="form-actions" style="margin-top: 1rem;">
                    <button type="button" class="btn btn-success" onclick="Payroll.processPayment()">
                        💳 Proses Pembayaran
                    </button>
                    <button type="button" class="btn btn-primary" onclick="Payroll.generateSlip()">
                        🧾 Generate Slip Gaji
                    </button>
                </div>
            </div>

            <div class="card">
                <div class="card-header">
                    <h3 class="card-title">Riwayat Penggajian</h3>
                    <div class="filter-controls">
                        <select id="historyFilter" onchange="Payroll.loadPayrollHistory()">
                            <option value="">Semua Status</option>
                            <option value="draft">Draft</option>
                            <option value="processed">Diproses</option>
                            <option value="paid">Dibayar</option>
                        </select>
                    </div>
                </div>
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Periode</th>
                                <th>Karyawan</th>
                                <th>Gaji Pokok</th>
                                <th>Lembur</th>
                                <th>Tunjangan</th>
                                <th>Potongan</th>
                                <th>Bersih</th>
                                <th>Status</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody id="payrollHistoryBody">
                            <!-- Data akan diisi oleh loadPayrollHistory -->
                        </tbody>
                    </table>
                </div>
            </div>
        `;

    // Bind form events
    this.bindPayrollEvents();
    this.loadPayrollHistory();
  },

  renderEmployeeOptions() {
    return this.employees
      .map(
        (emp) => `<option value="${emp.id}">${emp.nip} - ${emp.name}</option>`
      )
      .join("");
  },

  bindPayrollEvents() {
    document.getElementById("payrollForm").addEventListener("submit", (e) => {
      e.preventDefault();
      this.calculatePayroll();
    });

    document.getElementById("payrollPeriod").addEventListener("change", (e) => {
      this.currentPeriod = e.target.value;
      this.loadPayrollHistory();
    });
  },

  async calculatePayroll() {
    const form = document.getElementById("payrollForm");
    const employeeId = document.getElementById("payrollEmployee").value;
    const allowances = document.getElementById("payrollAllowances").value;
    const deductions = document.getElementById("payrollDeductions").value;

    if (!employeeId) {
      App.showNotification("Pilih karyawan terlebih dahulu", "warning");
      return;
    }

    try {
      const result = await App.apiCall("/payroll/calculate", {
        method: "POST",
        body: JSON.stringify({
          employee_id: employeeId,
          period: this.currentPeriod + "-01",
          allowances: parseFloat(allowances) || 0,
          other_deductions: parseFloat(deductions) || 0,
        }),
      });

      if (result.success) {
        this.showCalculationResult(result.calculation, result.payroll_id);
      }
    } catch (error) {
      App.showNotification("Gagal menghitung gaji", "error");
    }
  },

  showCalculationResult(calculation, payrollId) {
    const resultDiv = document.getElementById("resultDetails");
    resultDiv.innerHTML = `
            <div class="calculation-grid">
                <div class="calc-row">
                    <span>Gaji Pokok:</span>
                    <span>Rp ${calculation.basic_salary.toLocaleString(
                      "id-ID"
                    )}</span>
                </div>
                <div class="calc-row">
                    <span>Hari Kerja:</span>
                    <span>${calculation.work_days} hari</span>
                </div>
                <div class="calc-row">
                    <span>Lembur (${calculation.overtime_hours} jam):</span>
                    <span>Rp ${calculation.overtime_pay.toLocaleString(
                      "id-ID"
                    )}</span>
                </div>
                <div class="calc-row">
                    <span>Tunjangan:</span>
                    <span>Rp ${calculation.allowances.toLocaleString(
                      "id-ID"
                    )}</span>
                </div>
                <div class="calc-section">
                    <strong>Potongan:</strong>
                    <div class="calc-subrow">
                        <span>BPJS Karyawan:</span>
                        <span>Rp ${calculation.bpjs_employee.toLocaleString(
                          "id-ID"
                        )}</span>
                    </div>
                    <div class="calc-subrow">
                        <span>Pajak PPh 21:</span>
                        <span>Rp ${calculation.tax_deduction.toLocaleString(
                          "id-ID"
                        )}</span>
                    </div>
                    <div class="calc-subrow">
                        <span>Potongan Lain:</span>
                        <span>Rp ${calculation.other_deductions.toLocaleString(
                          "id-ID"
                        )}</span>
                    </div>
                    <div class="calc-subrow total">
                        <span>Total Potongan:</span>
                        <span>Rp ${calculation.total_deductions.toLocaleString(
                          "id-ID"
                        )}</span>
                    </div>
                </div>
                <div class="calc-row grand-total">
                    <span><strong>GAJI BERSIH:</strong></span>
                    <span><strong>Rp ${calculation.net_salary.toLocaleString(
                      "id-ID"
                    )}</strong></span>
                </div>
            </div>
        `;

    // Store payroll ID for later use
    resultDiv.setAttribute("data-payroll-id", payrollId);

    document.getElementById("calculationResult").classList.remove("hidden");
  },

  resetForm() {
    document.getElementById("payrollForm").reset();
    document.getElementById("calculationResult").classList.add("hidden");
  },

  async processPayment() {
    const payrollId = document
      .getElementById("resultDetails")
      .getAttribute("data-payroll-id");

    if (!payrollId) {
      App.showNotification("Tidak ada data gaji untuk diproses", "warning");
      return;
    }

    if (
      confirm('Proses pembayaran gaji? Status akan diubah menjadi "Dibayar".')
    ) {
      try {
        // In a real application, you would call an API to update the status
        App.showNotification("Pembayaran berhasil diproses", "success");
        this.loadPayrollHistory();
      } catch (error) {
        App.showNotification("Gagal memproses pembayaran", "error");
      }
    }
  },

  async generateSlip() {
    const payrollId = document
      .getElementById("resultDetails")
      .getAttribute("data-payroll-id");

    if (payrollId) {
      window.open(`${this.apiBase}/payroll/slip/${payrollId}`, "_blank");
    }
  },

  async loadPayrollHistory() {
    try {
      const statusFilter =
        document.getElementById("historyFilter")?.value || "";
      const url = `/payroll?period=${this.currentPeriod}${
        statusFilter ? `&status=${statusFilter}` : ""
      }`;

      const payrolls = await App.apiCall(url);
      this.renderPayrollHistory(payrolls);
    } catch (error) {
      console.error("Error loading payroll history:", error);
    }
  },

  renderPayrollHistory(payrolls) {
    const tbody = document.getElementById("payrollHistoryBody");

    if (payrolls.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="9" class="text-center">Tidak ada data penggajian</td></tr>';
      return;
    }

    tbody.innerHTML = payrolls
      .map(
        (payroll) => `
            <tr>
                <td>${new Date(payroll.period).toLocaleDateString("id-ID", {
                  month: "long",
                  year: "numeric",
                })}</td>
                <td>${payroll.name}</td>
                <td>Rp ${parseFloat(payroll.basic_salary).toLocaleString(
                  "id-ID"
                )}</td>
                <td>Rp ${parseFloat(payroll.overtime_pay).toLocaleString(
                  "id-ID"
                )}</td>
                <td>Rp ${parseFloat(payroll.allowances).toLocaleString(
                  "id-ID"
                )}</td>
                <td>Rp ${parseFloat(payroll.total_deductions).toLocaleString(
                  "id-ID"
                )}</td>
                <td><strong>Rp ${parseFloat(payroll.net_salary).toLocaleString(
                  "id-ID"
                )}</strong></td>
                <td>
                    <span class="badge ${
                      payroll.status === "paid"
                        ? "badge-success"
                        : payroll.status === "processed"
                        ? "badge-warning"
                        : "badge-secondary"
                    }">
                        ${
                          payroll.status === "paid"
                            ? "Dibayar"
                            : payroll.status === "processed"
                            ? "Diproses"
                            : "Draft"
                        }
                    </span>
                </td>
                <td>
                    <button class="btn btn-sm btn-primary" 
                            onclick="window.open('${
                              this.apiBase
                            }/payroll/slip/${payroll.id}', '_blank')">
                        🧾 Slip
                    </button>
                </td>
            </tr>
        `
      )
      .join("");
  },
};

// Add calculation styles
const payrollStyles = `
<style>
.calculation-grid {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
}

.calc-row {
    display: flex;
    justify-content: space-between;
    padding: 0.5rem 0;
    border-bottom: 1px solid var(--border);
}

.calc-section {
    margin-top: 1rem;
    padding-top: 1rem;
    border-top: 2px solid var(--border);
}

.calc-subrow {
    display: flex;
    justify-content: space-between;
    padding: 0.25rem 0;
    margin-left: 1rem;
    font-size: 0.9rem;
}

.calc-subrow.total {
    font-weight: bold;
    border-top: 1px solid var(--border);
    margin-top: 0.5rem;
    padding-top: 0.5rem;
}

.grand-total {
    background: var(--primary);
    color: white;
    padding: 1rem;
    border-radius: 8px;
    margin-top: 1rem;
    font-size: 1.1rem;
}

.period-selector {
    display: flex;
    align-items: center;
    gap: 0.5rem;
}

.filter-controls select {
    width: auto;
    min-width: 150px;
}
</style>
`;

document.head.insertAdjacentHTML("beforeend", payrollStyles);

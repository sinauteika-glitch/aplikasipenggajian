// Enhanced Payroll Module dengan Tunjangan & Kasbon
const PayrollEnhanced = {
  apiBase: "http://localhost:3000/api",
  employees: [],
  loans: [],
  currentPeriod: new Date().toISOString().slice(0, 7),

  init() {
    console.log("💰 PayrollEnhanced initialized");
    this.bindEvents();
  },

  bindEvents() {
    // Event delegation untuk dynamic elements
    document.addEventListener("click", (e) => {
      if (
        e.target.id === "calculatePayrollBtn" ||
        e.target.closest("#calculatePayrollBtn")
      ) {
        this.calculatePayroll();
      }
      if (
        e.target.id === "processPaymentBtn" ||
        e.target.closest("#processPaymentBtn")
      ) {
        this.processPayment();
      }
      if (
        e.target.id === "generateSlipBtn" ||
        e.target.closest("#generateSlipBtn")
      ) {
        this.generateSlip();
      }
    });
  },

  async loadPayroll() {
    try {
      console.log("🔄 Loading payroll data...");

      // Load data dengan error handling individual
      let employeesData = [];
      let loansData = [];
      let payrollHistory = [];

      try {
        employeesData = await App.apiCall("/employees");
        console.log("✅ Employees loaded:", employeesData.length);
      } catch (error) {
        console.error("❌ Failed to load employees:", error);
        employeesData = [];
      }

      try {
        loansData = await App.apiCall("/loans");
        console.log("✅ Loans loaded:", loansData.length);
      } catch (error) {
        console.error("❌ Failed to load loans:", error);
        loansData = [];
      }

      try {
        payrollHistory = await App.apiCall(
          `/payroll?period=${this.currentPeriod}`
        );
        console.log("✅ Payroll history loaded:", payrollHistory.length);
      } catch (error) {
        console.error("❌ Failed to load payroll history:", error);
        payrollHistory = [];
      }

      this.employees = employeesData;
      this.loans = loansData;
      this.renderPayrollInterface(payrollHistory);
    } catch (error) {
      console.error("💥 Error in loadPayroll:", error);
      this.showErrorState();
    }
  },

  showErrorState() {
    const container = document.getElementById("payroll-tab");
    container.innerHTML = `
            <div class="tab-header">
                <h2>💰 Penggajian Enhanced</h2>
                <p>Terjadi kesalahan saat memuat data</p>
            </div>

            <div class="card">
                <h3>❌ Gagal Memuat Data</h3>
                <p>Silakan refresh halaman atau cek koneksi internet.</p>
                <div class="form-actions">
                    <button class="btn btn-primary" onclick="PayrollEnhanced.loadPayroll()">
                        🔄 Coba Lagi
                    </button>
                </div>
            </div>
        `;
  },

  renderPayrollInterface(payrollHistory) {
    const container = document.getElementById("payroll-tab");

    // Fallback jika data tidak ada
    const employees = this.employees.length > 0 ? this.employees : [];
    const loans = this.loans.length > 0 ? this.loans : [];
    const history = payrollHistory.length > 0 ? payrollHistory : [];

    container.innerHTML = `
            <div class="tab-header">
                <h2>💰 Penggajian Enhanced</h2>
                <p>Perhitungan gaji lengkap dengan tunjangan dan kasbon</p>
            </div>

            ${
              employees.length === 0
                ? `
            <div class="card">
                <div class="message warning">
                    <p>⚠️ Data karyawan tidak tersedia. Pastikan sudah ada data karyawan.</p>
                    <a href="#employees" class="btn btn-secondary" onclick="App.switchTab('employees')">
                        👥 Kelola Data Karyawan
                    </a>
                </div>
            </div>
            `
                : ""
            }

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
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="payrollEmployee">Pilih Karyawan *</label>
                        <select id="payrollEmployee" required ${
                          employees.length === 0 ? "disabled" : ""
                        }>
                            <option value="">Pilih Karyawan</option>
                            ${this.renderEmployeeOptions()}
                        </select>
                        ${
                          employees.length === 0
                            ? '<small class="text-warning">Tidak ada data karyawan</small>'
                            : ""
                        }
                    </div>
                    <div class="form-group">
                        <label for="includeLoans">
                            <input type="checkbox" id="includeLoans" checked ${
                              loans.length === 0 ? "disabled" : ""
                            }> 
                            Include Potongan Kasbon
                            ${
                              loans.length === 0
                                ? '<br><small class="text-warning">Tidak ada kasbon aktif</small>'
                                : ""
                            }
                        </label>
                    </div>
                </div>

                <div class="form-actions">
                    <button id="calculatePayrollBtn" class="btn btn-primary" ${
                      employees.length === 0 ? "disabled" : ""
                    }>
                        🧮 Hitung Gaji
                    </button>
                </div>
            </div>

            <!-- Calculation Result -->
            <div id="calculationResult" class="card hidden">
                <h3>Hasil Perhitungan Gaji</h3>
                <div id="resultDetails"></div>
                <div class="form-actions" style="margin-top: 1rem;">
                    <button id="processPaymentBtn" class="btn btn-success">
                        💳 Proses Pembayaran
                    </button>
                    <button id="generateSlipBtn" class="btn btn-primary">
                        🧾 Generate Slip Gaji
                    </button>
                </div>
            </div>

            <!-- Payroll History -->
            <div class="card">
                <div class="card-header">
                    <h3 class="card-title">Riwayat Penggajian ${new Date(
                      this.currentPeriod
                    ).toLocaleDateString("id-ID", {
                      month: "long",
                      year: "numeric",
                    })}</h3>
                </div>
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>Karyawan</th>
                                <th>Gaji Pokok</th>
                                <th>Tunjangan</th>
                                <th>Potongan</th>
                                <th>Bersih</th>
                                <th>Status</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody id="payrollHistoryBody">
                            ${this.renderPayrollHistory(history)}
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Quick Stats -->
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-number">${employees.length}</div>
                    <div class="stat-label">Total Karyawan</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${
                      history.filter((p) => p.status === "paid").length
                    }</div>
                    <div class="stat-label">Sudah Dibayar</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${loans.length}</div>
                    <div class="stat-label">Kasbon Aktif</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">
                        Rp ${history
                          .reduce(
                            (sum, p) => sum + parseFloat(p.net_salary || 0),
                            0
                          )
                          .toLocaleString("id-ID")}
                    </div>
                    <div class="stat-label">Total Pengeluaran</div>
                </div>
            </div>
        `;

    // Bind period change event
    document.getElementById("payrollPeriod").addEventListener("change", (e) => {
      this.currentPeriod = e.target.value;
      this.loadPayroll();
    });
  },

  renderEmployeeOptions() {
    if (this.employees.length === 0) {
      return '<option value="">Tidak ada data karyawan</option>';
    }

    return this.employees
      .map(
        (emp) =>
          `<option value="${emp.id}">${emp.nip} - ${emp.name} (${emp.position})</option>`
      )
      .join("");
  },

  renderPayrollHistory(payrollHistory) {
    if (payrollHistory.length === 0) {
      return '<tr><td colspan="7" class="text-center">Belum ada data penggajian untuk periode ini</td></tr>';
    }

    return payrollHistory
      .map((payroll) => {
        const employee = this.employees.find(
          (emp) => emp.id === payroll.employee_id
        );
        if (!employee) {
          return `
                    <tr>
                        <td colspan="7" class="text-center text-warning">
                            Data karyawan tidak ditemukan (ID: ${payroll.employee_id})
                        </td>
                    </tr>
                `;
        }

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
                    <td>${employee.name}</td>
                    <td>Rp ${parseFloat(
                      payroll.basic_salary || 0
                    ).toLocaleString("id-ID")}</td>
                    <td>Rp ${parseFloat(
                      payroll.total_allowances || 0
                    ).toLocaleString("id-ID")}</td>
                    <td>Rp ${parseFloat(
                      payroll.total_deductions || 0
                    ).toLocaleString("id-ID")}</td>
                    <td><strong>Rp ${parseFloat(
                      payroll.net_salary || 0
                    ).toLocaleString("id-ID")}</strong></td>
                    <td><span class="badge ${statusClass}">${statusText}</span></td>
                    <td>
                        <button class="btn btn-sm btn-primary" onclick="PayrollEnhanced.viewPayrollDetails(${
                          payroll.id
                        })">
                            👀 Detail
                        </button>
                        ${
                          payroll.status !== "paid"
                            ? `
                        <button class="btn btn-sm btn-success" onclick="PayrollEnhanced.markAsPaid(${payroll.id})">
                            💳 Bayar
                        </button>
                        `
                            : ""
                        }
                    </td>
                </tr>
            `;
      })
      .join("");
  },

  // ... (method calculatePayroll, calculateSalaryComponents, showCalculationResult tetap sama)
  async calculatePayroll() {
    const employeeId = document.getElementById("payrollEmployee").value;
    const includeLoans = document.getElementById("includeLoans").checked;

    if (!employeeId) {
      App.showNotification("Pilih karyawan terlebih dahulu", "warning");
      return;
    }

    try {
      const employee = this.employees.find((emp) => emp.id == employeeId);
      if (!employee) {
        App.showNotification("Data karyawan tidak ditemukan", "error");
        return;
      }

      const employeeLoans = this.loans.filter(
        (loan) => loan.employee_id == employeeId
      );

      // Hitung komponen gaji
      const calculation = this.calculateSalaryComponents(
        employee,
        employeeLoans,
        includeLoans
      );

      // Tampilkan hasil
      this.showCalculationResult(calculation, employee, employeeLoans);
    } catch (error) {
      console.error("Error calculating payroll:", error);
      App.showNotification("Gagal menghitung gaji: " + error.message, "error");
    }
  },

  calculateSalaryComponents(employee, employeeLoans, includeLoans) {
    // Pastikan nilai tidak undefined
    const basicSalary = parseFloat(employee.basic_salary) || 0;

    // Hitung tunjangan dengan default 0 jika undefined
    const totalAllowances =
      (parseFloat(employee.allowance_position) || 0) +
      (parseFloat(employee.allowance_coordinator) || 0) +
      (parseFloat(employee.allowance_transport) || 0) +
      (parseFloat(employee.allowance_health) || 0) +
      (parseFloat(employee.allowance_meal) || 0);

    // Hitung potongan kasbon
    let loanDeduction = 0;
    if (includeLoans && employeeLoans.length > 0) {
      employeeLoans.forEach((loan) => {
        loanDeduction += parseFloat(loan.monthly_installment) || 0;
      });
    }

    // Hitung BPJS (contoh: 4% perusahaan, 1% karyawan)
    const bpjsCompany = basicSalary * 0.04;
    const bpjsEmployee = basicSalary * 0.01;

    // Hitung Pajak (sederhana)
    const annualSalary = basicSalary * 12;
    let taxDeduction = 0;
    if (annualSalary > 54000000) {
      // Di atas PTKP
      const taxable = annualSalary - 54000000;
      taxDeduction = (taxable * 0.05) / 12; // 5% untuk bracket pertama
    }

    const totalDeductions = bpjsEmployee + taxDeduction + loanDeduction;
    const netSalary = basicSalary + totalAllowances - totalDeductions;

    return {
      basic_salary: basicSalary,
      allowances: {
        position: parseFloat(employee.allowance_position) || 0,
        coordinator: parseFloat(employee.allowance_coordinator) || 0,
        transport: parseFloat(employee.allowance_transport) || 0,
        health: parseFloat(employee.allowance_health) || 0,
        meal: parseFloat(employee.allowance_meal) || 0,
        total: totalAllowances,
      },
      deductions: {
        bpjs_company: bpjsCompany,
        bpjs_employee: bpjsEmployee,
        tax: taxDeduction,
        loans: loanDeduction,
        total: totalDeductions,
      },
      net_salary: netSalary,
      employee_loans: employeeLoans,
    };
  },

  // ... (method lainnya tetap sama)
};

// Add enhanced payroll styles
const payrollEnhancedStyles = `
<style>
.breakdown-section {
    margin-bottom: 2rem;
    padding: 1.5rem;
    background: #f8f9fa;
    border-radius: 8px;
    border-left: 4px solid var(--primary);
}

.breakdown-section h4 {
    margin-bottom: 1rem;
    color: var(--primary);
    border-bottom: 1px solid #dee2e6;
    padding-bottom: 0.5rem;
}

.breakdown-grid {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
}

.breakdown-item {
    display: flex;
    justify-content: space-between;
    padding: 0.5rem 0;
    border-bottom: 1px solid #e9ecef;
}

.breakdown-item.total {
    font-weight: bold;
    border-top: 2px solid var(--primary);
    border-bottom: none;
    padding-top: 1rem;
    margin-top: 0.5rem;
}

.grand-total {
    background: linear-gradient(135deg, var(--primary), var(--secondary));
    color: white;
    text-align: center;
}

.grand-total h4 {
    color: white;
    border-bottom-color: rgba(255,255,255,0.3);
}

.grand-total-amount {
    font-size: 2rem;
    font-weight: bold;
    margin: 1rem 0;
}

.loans-details {
    background: white;
    padding: 1rem;
    border-radius: 5px;
    margin-top: 0.5rem;
}

.loan-item {
    display: flex;
    justify-content: space-between;
    padding: 0.5rem 0;
    border-bottom: 1px solid #f1f3f4;
}

.loan-item:last-child {
    border-bottom: none;
}

.employee-info {
    background: white;
    padding: 1rem;
    border-radius: 5px;
}

.period-selector {
    display: flex;
    align-items: center;
    gap: 0.5rem;
}

.period-selector label {
    margin-bottom: 0;
    font-weight: 600;
}

.text-warning {
    color: var(--warning);
}

.message.warning {
    background: #fef3c7;
    color: #92400e;
    padding: 1rem;
    border-radius: 8px;
    border: 1px solid #fde68a;
}
</style>
`;

document.head.insertAdjacentHTML("beforeend", payrollEnhancedStyles);

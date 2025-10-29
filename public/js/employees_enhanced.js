// Enhanced Employees Management dengan Tunjangan
const EmployeesEnhanced = {
  apiBase: "http://localhost:3000/api",
  currentEmployees: [],

  init() {
    this.bindEvents();
  },

  // Di EmployeesEnhanced - PERBAIKI bindEvents
  bindEvents() {
    // Gunakan event delegation untuk handle dynamic elements
    document.addEventListener("click", (e) => {
      // Untuk button tambah karyawan
      if (
        e.target.id === "addEmployeeBtn" ||
        e.target.closest("#addEmployeeBtn")
      ) {
        this.showEmployeeForm();
      }

      // Untuk button save
      if (
        e.target.id === "saveEmployeeBtn" ||
        e.target.closest("#saveEmployeeBtn")
      ) {
        this.saveEmployee();
      }

      // Untuk button cancel
      if (
        e.target.id === "cancelEmployeeBtn" ||
        e.target.closest("#cancelEmployeeBtn")
      ) {
        this.hideEmployeeForm();
      }
    });
  },

  // Di EmployeesEnhanced - pastikan method ini ada
  async loadEmployees() {
    try {
      console.log("👥 Loading employees data...");
      const data = await App.apiCall("/employees");
      this.currentEmployees = data;
      this.renderEmployeesTable();
      // HAPUS: this.renderEmployeeForm(); // Method ini tidak ada
    } catch (error) {
      console.error("Error loading employees:", error);
      App.showNotification("Gagal memuat data karyawan", "error");
    }
  },

  // Di EmployeesEnhanced - TAMBAHKAN method yang missing
  renderEmployeeForm() {
    console.log("Employee form already rendered in table");
  },

  renderEmployeesTable() {
    const container = document.getElementById("employees-tab");
    container.innerHTML = `
            <div class="tab-header">
                <h2>👥 Data Karyawan Enhanced</h2>
                <p>Manajemen data karyawan dengan tunjangan lengkap</p>
            </div>
            
            <div class="card">
                <div class="card-header">
                    <h3 class="card-title">Daftar Karyawan</h3>
                    <button id="addEmployeeBtn" class="btn btn-primary">
                        ➕ Tambah Karyawan
                    </button>
                </div>
                <div class="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>NIP</th>
                                <th>Nama</th>
                                <th>Jabatan</th>
                                <th>Gaji Pokok</th>
                                <th>Tunjangan Total</th>
                                <th>Status</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody id="employeesTableBody">
                            ${this.renderEmployeesRows()}
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Enhanced Employee Form Modal -->
            <div id="employeeFormModal" class="modal hidden">
                <div class="modal-content" style="max-width: 800px;">
                    <div class="modal-header">
                        <h3>Tambah Karyawan Baru</h3>
                        <button type="button" class="close-btn">&times;</button>
                    </div>
                    <form id="employeeForm">
                        <div class="form-row">
                            <div class="form-group">
                                <label for="empNip">NIP *</label>
                                <input type="text" id="empNip" required>
                            </div>
                            <div class="form-group">
                                <label for="empName">Nama Lengkap *</label>
                                <input type="text" id="empName" required>
                            </div>
                            <div class="form-group">
                                <label for="empPosition">Jabatan *</label>
                                <input type="text" id="empPosition" required>
                            </div>
                            <div class="form-group">
                                <label for="empEmploymentType">Status Kepegawaian</label>
                                <select id="empEmploymentType">
                                    <option value="PNS">PNS</option>
                                    <option value="Honorer">Honorer</option>
                                    <option value="Kontrak">Kontrak</option>
                                </select>
                            </div>
                        </div>

                        <div class="form-row">
                            <div class="form-group">
                                <label for="empBasicSalary">Gaji Pokok *</label>
                                <input type="number" id="empBasicSalary" required>
                            </div>
                            <div class="form-group">
                                <label for="empBankAccount">No. Rekening *</label>
                                <input type="text" id="empBankAccount" required>
                            </div>
                            <div class="form-group">
                                <label for="empTaxNumber">NPWP</label>
                                <input type="text" id="empTaxNumber">
                            </div>
                            <div class="form-group">
                                <label for="empBpjsNumber">No. BPJS</label>
                                <input type="text" id="empBpjsNumber">
                            </div>
                        </div>

                        <!-- SECTION TUNJANGAN -->
                        <div class="section-header">
                            <h4>💰 Tunjangan</h4>
                        </div>
                        
                        <div class="form-row">
                            <div class="form-group">
                                <label for="empAllowancePosition">Tunjangan Jabatan</label>
                                <input type="number" id="empAllowancePosition" value="0" min="0">
                            </div>
                            <div class="form-group">
                                <label for="empAllowanceCoordinator">Tunjangan Koordinator</label>
                                <input type="number" id="empAllowanceCoordinator" value="0" min="0">
                            </div>
                            <div class="form-group">
                                <label for="empAllowanceTransport">Tunjangan Transport</label>
                                <input type="number" id="empAllowanceTransport" value="0" min="0">
                            </div>
                        </div>

                        <div class="form-row">
                            <div class="form-group">
                                <label for="empAllowanceHealth">Tunjangan Kesehatan</label>
                                <input type="number" id="empAllowanceHealth" value="0" min="0">
                            </div>
                            <div class="form-group">
                                <label for="empAllowanceMeal">Tunjangan Makan</label>
                                <input type="number" id="empAllowanceMeal" value="0" min="0">
                            </div>
                            <div class="form-group">
                                <label>Total Tunjangan</label>
                                <div id="totalAllowances" style="padding: 0.5rem; background: #f8f9fa; border-radius: 5px; font-weight: bold;">
                                    Rp 0
                                </div>
                            </div>
                        </div>

                        <div class="form-actions">
                            <button type="button" id="cancelEmployeeBtn" class="btn btn-secondary">Batal</button>
                            <button type="submit" id="saveEmployeeBtn" class="btn btn-primary">Simpan</button>
                        </div>
                    </form>
                </div>
            </div>
        `;

    this.bindModalEvents();
    this.bindAllowanceCalculations();
  },

  renderEmployeesRows() {
    if (this.currentEmployees.length === 0) {
      return '<tr><td colspan="7" class="text-center">Tidak ada data karyawan</td></tr>';
    }

    return this.currentEmployees
      .map((emp) => {
        const totalAllowances =
          parseFloat(emp.allowance_position || 0) +
          parseFloat(emp.allowance_coordinator || 0) +
          parseFloat(emp.allowance_transport || 0) +
          parseFloat(emp.allowance_health || 0) +
          parseFloat(emp.allowance_meal || 0);

        return `
                <tr>
                    <td>${emp.nip}</td>
                    <td>${emp.name}</td>
                    <td>${emp.position}</td>
                    <td>Rp ${parseFloat(emp.basic_salary).toLocaleString(
                      "id-ID"
                    )}</td>
                    <td>Rp ${totalAllowances.toLocaleString("id-ID")}</td>
                    <td>
                        <span class="badge ${
                          emp.employment_type === "PNS"
                            ? "badge-success"
                            : emp.employment_type === "Honorer"
                            ? "badge-warning"
                            : "badge-secondary"
                        }">
                            ${emp.employment_type}
                        </span>
                    </td>
                    <td>
                        <button class="btn btn-sm btn-secondary" onclick="EmployeesEnhanced.editEmployee(${
                          emp.id
                        })">
                            ✏️ Edit
                        </button>
                        <button class="btn btn-sm btn-info" onclick="EmployeesEnhanced.viewAllowances(${
                          emp.id
                        })">
                            💰 Tunjangan
                        </button>
                    </td>
                </tr>
            `;
      })
      .join("");
  },

  bindAllowanceCalculations() {
    const allowanceFields = [
      "empAllowancePosition",
      "empAllowanceCoordinator",
      "empAllowanceTransport",
      "empAllowanceHealth",
      "empAllowanceMeal",
    ];

    allowanceFields.forEach((field) => {
      document.getElementById(field).addEventListener("input", () => {
        this.calculateTotalAllowances();
      });
    });
  },

  calculateTotalAllowances() {
    const allowances = [
      "empAllowancePosition",
      "empAllowanceCoordinator",
      "empAllowanceTransport",
      "empAllowanceHealth",
      "empAllowanceMeal",
    ];

    let total = 0;
    allowances.forEach((field) => {
      total += parseFloat(document.getElementById(field).value) || 0;
    });

    document.getElementById(
      "totalAllowances"
    ).textContent = `Rp ${total.toLocaleString("id-ID")}`;
  },

  showEmployeeForm(employee = null) {
    const modal = document.getElementById("employeeFormModal");
    const form = document.getElementById("employeeForm");
    const title = modal.querySelector("h3");

    if (employee) {
      title.textContent = "Edit Karyawan";
      this.populateForm(employee);
    } else {
      title.textContent = "Tambah Karyawan Baru";
      form.reset();
      this.calculateTotalAllowances();
    }

    modal.classList.remove("hidden");
  },

  hideEmployeeForm() {
    const modal = document.getElementById("employeeFormModal");
    modal.classList.add("hidden");
  },

  populateForm(employee) {
    document.getElementById("empNip").value = employee.nip || "";
    document.getElementById("empName").value = employee.name || "";
    document.getElementById("empPosition").value = employee.position || "";
    document.getElementById("empEmploymentType").value =
      employee.employment_type || "Kontrak";
    document.getElementById("empBasicSalary").value =
      employee.basic_salary || "";
    document.getElementById("empBankAccount").value =
      employee.bank_account || "";
    document.getElementById("empTaxNumber").value = employee.tax_number || "";
    document.getElementById("empBpjsNumber").value = employee.bpjs_number || "";

    // Tunjangan
    document.getElementById("empAllowancePosition").value =
      employee.allowance_position || 0;
    document.getElementById("empAllowanceCoordinator").value =
      employee.allowance_coordinator || 0;
    document.getElementById("empAllowanceTransport").value =
      employee.allowance_transport || 0;
    document.getElementById("empAllowanceHealth").value =
      employee.allowance_health || 0;
    document.getElementById("empAllowanceMeal").value =
      employee.allowance_meal || 0;

    this.calculateTotalAllowances();
  },

  async saveEmployee() {
    const form = document.getElementById("employeeForm");
    const formData = {
      nip: document.getElementById("empNip").value,
      name: document.getElementById("empName").value,
      position: document.getElementById("empPosition").value,
      employment_type: document.getElementById("empEmploymentType").value,
      basic_salary: parseFloat(document.getElementById("empBasicSalary").value),
      bank_account: document.getElementById("empBankAccount").value,
      tax_number: document.getElementById("empTaxNumber").value,
      bpjs_number: document.getElementById("empBpjsNumber").value,
      // Tunjangan
      allowance_position:
        parseFloat(document.getElementById("empAllowancePosition").value) || 0,
      allowance_coordinator:
        parseFloat(document.getElementById("empAllowanceCoordinator").value) ||
        0,
      allowance_transport:
        parseFloat(document.getElementById("empAllowanceTransport").value) || 0,
      allowance_health:
        parseFloat(document.getElementById("empAllowanceHealth").value) || 0,
      allowance_meal:
        parseFloat(document.getElementById("empAllowanceMeal").value) || 0,
    };

    try {
      await App.apiCall("/employees", {
        method: "POST",
        body: JSON.stringify(formData),
      });

      App.showNotification("Data karyawan berhasil disimpan", "success");
      this.hideEmployeeForm();
      this.loadEmployees();
    } catch (error) {
      App.showNotification("Gagal menyimpan data karyawan", "error");
    }
  },

  async editEmployee(employeeId) {
    const employee = this.currentEmployees.find((emp) => emp.id === employeeId);
    if (employee) {
      this.showEmployeeForm(employee);
    }
  },

  viewAllowances(employeeId) {
    const employee = this.currentEmployees.find((emp) => emp.id === employeeId);
    if (employee) {
      const totalAllowances =
        parseFloat(employee.allowance_position || 0) +
        parseFloat(employee.allowance_coordinator || 0) +
        parseFloat(employee.allowance_transport || 0) +
        parseFloat(employee.allowance_health || 0) +
        parseFloat(employee.allowance_meal || 0);

      const message = `
                💰 Detail Tunjangan ${employee.name}:
                
                • Jabatan: Rp ${parseFloat(
                  employee.allowance_position || 0
                ).toLocaleString("id-ID")}
                • Koordinator: Rp ${parseFloat(
                  employee.allowance_coordinator || 0
                ).toLocaleString("id-ID")}
                • Transport: Rp ${parseFloat(
                  employee.allowance_transport || 0
                ).toLocaleString("id-ID")}
                • Kesehatan: Rp ${parseFloat(
                  employee.allowance_health || 0
                ).toLocaleString("id-ID")}
                • Makan: Rp ${parseFloat(
                  employee.allowance_meal || 0
                ).toLocaleString("id-ID")}
                
                📊 Total: Rp ${totalAllowances.toLocaleString("id-ID")}
            `;

      alert(message);
    }
  },

  bindModalEvents() {
    const modal = document.getElementById("employeeFormModal");
    const closeBtn = modal.querySelector(".close-btn");
    const cancelBtn = document.getElementById("cancelEmployeeBtn");

    closeBtn.addEventListener("click", () => this.hideEmployeeForm());
    cancelBtn.addEventListener("click", () => this.hideEmployeeForm());

    modal.addEventListener("click", (e) => {
      if (e.target === modal) this.hideEmployeeForm();
    });

    document.getElementById("employeeForm").addEventListener("submit", (e) => {
      e.preventDefault();
      this.saveEmployee();
    });
  },
};

// Add enhanced styles
const enhancedStyles = `
<style>
.section-header {
    margin: 1.5rem 0 1rem 0;
    padding-bottom: 0.5rem;
    border-bottom: 2px solid var(--primary);
}

.section-header h4 {
    color: var(--primary);
    margin: 0;
}

.allowance-breakdown {
    background: #f8f9fa;
    padding: 1rem;
    border-radius: 8px;
    margin: 1rem 0;
}

.allowance-item {
    display: flex;
    justify-content: space-between;
    padding: 0.25rem 0;
    border-bottom: 1px solid #e9ecef;
}

.allowance-item:last-child {
    border-bottom: none;
    font-weight: bold;
    padding-top: 0.5rem;
}
</style>
`;

document.head.insertAdjacentHTML("beforeend", enhancedStyles);

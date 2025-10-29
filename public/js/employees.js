// Employees Management Module
const Employees = {
  apiBase: "http://localhost:3000/api",
  currentEmployees: [],

  init() {
    this.bindEvents();
  },

  bindEvents() {
    // Employee form submission
    document.addEventListener("click", (e) => {
      if (e.target.matches("#addEmployeeBtn")) {
        this.showEmployeeForm();
      }
      if (e.target.matches("#saveEmployeeBtn")) {
        this.saveEmployee();
      }
      if (e.target.matches("#cancelEmployeeBtn")) {
        this.hideEmployeeForm();
      }
    });
  },

  async loadEmployees() {
    try {
      const data = await App.apiCall("/employees");
      this.currentEmployees = data;
      this.renderEmployeesTable();
      this.renderEmployeeForm();
    } catch (error) {
      console.error("Error loading employees:", error);
    }
  },

  renderEmployeesTable() {
    const container = document.getElementById("employees-tab");
    container.innerHTML = `
            <div class="tab-header">
                <h2>👥 Data Karyawan</h2>
                <p>Manajemen data karyawan dan guru</p>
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
                                <th>Status</th>
                                <th>Gaji Pokok</th>
                                <th>Rekening</th>
                                <th>Aksi</th>
                            </tr>
                        </thead>
                        <tbody id="employeesTableBody">
                            ${this.renderEmployeesRows()}
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Employee Form Modal -->
            <div id="employeeFormModal" class="modal hidden">
                <div class="modal-content">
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
                        <div class="form-actions">
                            <button type="button" id="cancelEmployeeBtn" class="btn btn-secondary">Batal</button>
                            <button type="submit" id="saveEmployeeBtn" class="btn btn-primary">Simpan</button>
                        </div>
                    </form>
                </div>
            </div>
        `;

    // Add modal event listeners
    this.bindModalEvents();
  },

  renderEmployeesRows() {
    if (this.currentEmployees.length === 0) {
      return '<tr><td colspan="7" class="text-center">Tidak ada data karyawan</td></tr>';
    }

    return this.currentEmployees
      .map(
        (emp) => `
            <tr>
                <td>${emp.nip}</td>
                <td>${emp.name}</td>
                <td>${emp.position}</td>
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
                <td>Rp ${parseFloat(emp.basic_salary).toLocaleString(
                  "id-ID"
                )}</td>
                <td>${emp.bank_account}</td>
                <td>
                    <button class="btn btn-sm btn-secondary" onclick="Employees.editEmployee(${
                      emp.id
                    })">
                        ✏️ Edit
                    </button>
                </td>
            </tr>
        `
      )
      .join("");
  },

  renderEmployeeForm() {
    // Form already rendered in renderEmployeesTable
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
    };

    try {
      await App.apiCall("/employees", {
        method: "POST",
        body: JSON.stringify(formData),
      });

      App.showNotification("Data karyawan berhasil disimpan", "success");
      this.hideEmployeeForm();
      this.loadEmployees(); // Reload data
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

  bindModalEvents() {
    const modal = document.getElementById("employeeFormModal");
    const closeBtn = modal.querySelector(".close-btn");
    const cancelBtn = document.getElementById("cancelEmployeeBtn");

    closeBtn.addEventListener("click", () => this.hideEmployeeForm());
    cancelBtn.addEventListener("click", () => this.hideEmployeeForm());

    // Close modal when clicking outside
    modal.addEventListener("click", (e) => {
      if (e.target === modal) {
        this.hideEmployeeForm();
      }
    });

    // Form submission
    document.getElementById("employeeForm").addEventListener("submit", (e) => {
      e.preventDefault();
      this.saveEmployee();
    });
  },
};

// Add modal styles
const modalStyles = `
<style>
.modal {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
}

.modal-content {
    background: white;
    border-radius: 10px;
    width: 90%;
    max-width: 600px;
    max-height: 90vh;
    overflow-y: auto;
}

.modal-header {
    display: flex;
    justify-content: between;
    align-items: center;
    padding: 1.5rem;
    border-bottom: 1px solid var(--border);
}

.modal-header h3 {
    margin: 0;
}

.close-btn {
    background: none;
    border: none;
    font-size: 1.5rem;
    cursor: pointer;
    padding: 0;
    width: 30px;
    height: 30px;
    display: flex;
    align-items: center;
    justify-content: center;
}

.form-actions {
    display: flex;
    gap: 1rem;
    justify-content: flex-end;
    padding: 1.5rem;
    border-top: 1px solid var(--border);
    margin-top: 1rem;
}

.badge-secondary {
    background: var(--gray);
    color: white;
}
</style>
`;

document.head.insertAdjacentHTML("beforeend", modalStyles);

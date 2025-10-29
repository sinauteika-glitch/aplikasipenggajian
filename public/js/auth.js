// Auth Module - Enhanced Version
const Auth = {
  currentUser: null,
  apiBase: "http://localhost:3000/api",
  isInitialized: false,

  // Initialize auth module
  async init() {
    if (this.isInitialized) {
      console.log("⚠️ Auth already initialized");
      return;
    }

    console.log("🔐 Initializing Auth module...");

    try {
      await this.checkAuthStatus();
      this.bindEvents();
      this.isInitialized = true;
      console.log("✅ Auth module initialized successfully");
    } catch (error) {
      console.error("❌ Auth initialization failed:", error);
      this.showLogin();
    }
  },

  // Check if user is logged in
  async checkAuthStatus() {
    try {
      console.log("🔍 Checking auth status...");

      const response = await fetch(`${this.apiBase}/user`, {
        credentials: "include",
        headers: {
          Accept: "application/json",
        },
      });

      console.log("🔐 Auth status response:", response.status);

      if (response.ok) {
        const data = await response.json();
        this.currentUser = data.user;
        console.log("✅ User authenticated:", this.currentUser.username);
        this.showApp();
      } else if (response.status === 401) {
        console.log("🔐 User not authenticated");
        this.showLogin();
      } else {
        console.error("❌ Auth check failed with status:", response.status);
        this.showLogin();
      }
    } catch (error) {
      console.error("❌ Auth check failed:", error);

      if (error.message.includes("Failed to fetch")) {
        this.showServerError();
      } else {
        this.showLogin();
      }
    }
  },

  // Bind auth events dengan error handling
  bindEvents() {
    try {
      // Login form
      const loginForm = document.getElementById("loginForm");
      if (loginForm) {
        loginForm.addEventListener("submit", (e) => {
          e.preventDefault();
          this.handleLogin();
        });
        console.log("✅ Login form event bound");
      } else {
        console.warn("⚠️ Login form not found");
      }

      // Logout button
      const logoutBtn = document.getElementById("logoutBtn");
      if (logoutBtn) {
        logoutBtn.addEventListener("click", (e) => {
          e.preventDefault();
          this.handleLogout();
        });
        console.log("✅ Logout button event bound");
      }

      // Enter key untuk login
      document.addEventListener("keypress", (e) => {
        if (e.key === "Enter") {
          const loginForm = document.getElementById("loginForm");
          if (loginForm && !loginForm.classList.contains("hidden")) {
            this.handleLogin();
          }
        }
      });
    } catch (error) {
      console.error("❌ Error binding auth events:", error);
    }
  },

  // Handle login - DIPERBAIKI dengan validasi
  async handleLogin() {
    const form = document.getElementById("loginForm");
    if (!form) {
      console.error("❌ Login form not found");
      return;
    }

    const formData = new FormData(form);
    const username = formData.get("username")?.toString().trim();
    const password = formData.get("password")?.toString();

    // Validasi input
    if (!username || !password) {
      this.showMessage("Username dan password harus diisi", "error");
      return;
    }

    if (username.length < 3) {
      this.showMessage("Username minimal 3 karakter", "error");
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    const btnText = submitBtn?.querySelector(".btn-text");
    const btnLoading = submitBtn?.querySelector(".btn-loading");
    const messageDiv = document.getElementById("loginMessage");

    // Show loading state
    if (submitBtn && btnText && btnLoading) {
      btnText.classList.add("hidden");
      btnLoading.classList.remove("hidden");
      submitBtn.disabled = true;
    }

    if (messageDiv) {
      messageDiv.classList.add("hidden");
    }

    try {
      console.log("🔐 Attempting login for user:", username);

      const response = await fetch(`${this.apiBase}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: username,
          password: password,
        }),
        credentials: "include",
      });

      const data = await response.json();
      console.log("🔐 Login response:", data);

      if (data.success && data.user) {
        this.currentUser = data.user;
        this.showApp();
        this.showMessage("Login berhasil! Redirecting...", "success");

        // Clear form
        form.reset();
      } else {
        const errorMsg =
          data.error || "Login gagal. Periksa username dan password.";
        this.showMessage(errorMsg, "error");

        // Focus kembali ke username field
        const usernameInput = form.querySelector('input[name="username"]');
        if (usernameInput) {
          usernameInput.focus();
          usernameInput.select();
        }
      }
    } catch (error) {
      console.error("❌ Login error:", error);

      let errorMessage = "Terjadi kesalahan saat login.";
      if (error.message.includes("Failed to fetch")) {
        errorMessage =
          "Tidak dapat terhubung ke server. Periksa koneksi internet dan pastikan server berjalan.";
      } else if (error.message.includes("NetworkError")) {
        errorMessage =
          "Koneksi jaringan terputus. Periksa koneksi internet Anda.";
      }

      this.showMessage(errorMessage, "error");
    } finally {
      // Reset button state
      if (submitBtn && btnText && btnLoading) {
        btnText.classList.remove("hidden");
        btnLoading.classList.add("hidden");
        submitBtn.disabled = false;
      }
    }
  },

  // Handle logout dengan konfirmasi
  async handleLogout() {
    // Konfirmasi logout
    if (!confirm("Apakah Anda yakin ingin logout?")) {
      return;
    }

    try {
      console.log("🚪 Logging out...");

      const response = await fetch(`${this.apiBase}/logout`, {
        method: "POST",
        credentials: "include",
      });

      if (response.ok) {
        console.log("✅ Logout successful");
        this.showMessage("Logout berhasil", "success");
      } else {
        console.warn("⚠️ Logout API returned:", response.status);
      }
    } catch (error) {
      console.error("❌ Logout error:", error);
      // Tetap lanjut logout meski API error
    } finally {
      this.currentUser = null;
      this.isInitialized = false;

      // Delay sedikit untuk menunjukkan pesan success
      setTimeout(() => {
        this.showLogin();
      }, 1000);
    }
  },

  // Show login screen
  showLogin() {
    console.log("👤 Showing login screen");

    this.hideAllScreens();

    const loginScreen = document.getElementById("loginScreen");
    if (loginScreen) {
      loginScreen.classList.remove("hidden");

      // Auto focus ke username field
      const usernameInput = loginScreen.querySelector('input[name="username"]');
      if (usernameInput) {
        setTimeout(() => usernameInput.focus(), 100);
      }
    }
  },

  // Show main application
  showApp() {
    console.log("🏠 Showing app screen for user:", this.currentUser?.username);

    this.hideAllScreens();

    const appScreen = document.getElementById("appScreen");
    if (appScreen) {
      appScreen.classList.remove("hidden");
    }

    // Update UI dengan user info
    this.updateUserInterface();

    // Initialize App module dengan safety check
    setTimeout(() => {
      if (typeof App !== "undefined" && typeof App.init === "function") {
        console.log("🚀 Initializing App module...");
        App.init();
      } else {
        console.error("❌ App module not found or init not a function");
        this.showMessage("Error: App module tidak ditemukan", "error");
      }
    }, 100);
  },

  // Show server error screen
  showServerError() {
    this.hideAllScreens();

    const loadingScreen = document.getElementById("loadingScreen");
    if (loadingScreen) {
      loadingScreen.classList.remove("hidden");
      loadingScreen.innerHTML = `
        <div class="server-error">
          <div style="text-align: center; padding: 2rem;">
            <div style="font-size: 4rem; margin-bottom: 1rem;">🔌</div>
            <h2>Server Tidak Dapat Diakses</h2>
            <p>Tidak dapat terhubung ke server payroll.</p>
            <p>Pastikan:</p>
            <ul style="text-align: left; display: inline-block; margin: 1rem 0;">
              <li>Server berjalan di http://localhost:3000</li>
              <li>Koneksi internet stabil</li>
              <li>Port 3000 tidak diblokir</li>
            </ul>
            <div class="form-actions">
              <button class="btn btn-primary" onclick="location.reload()">
                🔄 Coba Lagi
              </button>
            </div>
          </div>
        </div>
      `;
    }
  },

  // Hide all screens
  hideAllScreens() {
    const screens = ["loadingScreen", "loginScreen", "appScreen"];
    screens.forEach((screenId) => {
      const screen = document.getElementById(screenId);
      if (screen) {
        screen.classList.add("hidden");
      }
    });
  },

  // Update UI with user information
  updateUserInterface() {
    if (!this.currentUser) return;

    // Update user info di sidebar
    const userInfo = document.getElementById("userInfo");
    if (userInfo) {
      userInfo.innerHTML = `
        <div style="display: flex; align-items: center; gap: 10px; padding: 10px;">
          <div style="width: 40px; height: 40px; border-radius: 50%; background: var(--primary); 
                      display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 1.2em;">
            ${this.currentUser.username?.charAt(0).toUpperCase() || "U"}
          </div>
          <div>
            <div style="font-weight: bold; font-size: 0.9em;">${
              this.currentUser.username
            }</div>
            <div style="font-size: 0.8em; color: var(--gray);">${
              this.currentUser.role
            }</div>
          </div>
        </div>
      `;
    }

    // Show/hide admin sections berdasarkan role
    const adminSections = document.querySelectorAll(".admin-only");
    const isAdmin = this.currentUser.role === "admin";

    console.log(`🔐 User role: ${this.currentUser.role}, isAdmin: ${isAdmin}`);

    adminSections.forEach((section) => {
      if (isAdmin) {
        section.classList.remove("hidden");
      } else {
        section.classList.add("hidden");
      }
    });

    // Update page title
    document.title = `Payroll App - ${this.currentUser.username}`;
  },

  // Show message dengan improved styling
  showMessage(text, type = "info") {
    const messageDiv = document.getElementById("loginMessage");
    if (!messageDiv) {
      console.warn("⚠️ loginMessage element not found");
      return;
    }

    messageDiv.textContent = text;
    messageDiv.className = `message ${type}`;
    messageDiv.classList.remove("hidden");

    // Auto hide setelah 5 seconds untuk success, 8 seconds untuk error
    const hideTime = type === "error" ? 8000 : 5000;

    setTimeout(() => {
      if (messageDiv.parentNode) {
        messageDiv.classList.add("hidden");
      }
    }, hideTime);
  },

  // Get auth headers for API calls
  getAuthHeaders() {
    return {
      "Content-Type": "application/json",
    };
  },

  // Check if user has specific role
  hasRole(role) {
    return this.currentUser && this.currentUser.role === role;
  },

  // Check if user is authenticated
  isAuthenticated() {
    return this.currentUser !== null;
  },

  // Get current user
  getCurrentUser() {
    return this.currentUser;
  },
};

// Enhanced initialization dengan error handling
function initializeAuth() {
  try {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => {
        console.log("📄 DOM loaded, initializing Auth...");
        Auth.init();
      });
    } else {
      console.log("📄 DOM already ready, initializing Auth...");
      Auth.init();
    }
  } catch (error) {
    console.error("💥 Failed to initialize Auth:", error);

    // Fallback: Show login screen
    const loginScreen = document.getElementById("loginScreen");
    if (loginScreen) {
      loginScreen.classList.remove("hidden");
    }
  }
}

// Start auth initialization
initializeAuth();

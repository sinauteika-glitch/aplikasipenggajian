-- Hapus database lama jika ada
DROP DATABASE IF EXISTS payroll_education;

-- Buat database baru
CREATE DATABASE payroll_education;

-- Gunakan database
USE payroll_education;

-- Tabel users untuk login
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role ENUM('admin', 'hr', 'finance') DEFAULT 'hr',
    email VARCHAR(100),
    last_login TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabel karyawan
CREATE TABLE employees (
    id INT PRIMARY KEY AUTO_INCREMENT,
    nip VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    position VARCHAR(50) NOT NULL,
    basic_salary DECIMAL(12,2) NOT NULL,
    bank_account VARCHAR(50),
    tax_number VARCHAR(50),
    bpjs_number VARCHAR(50),
    employment_type ENUM('PNS', 'Honorer', 'Kontrak') DEFAULT 'Kontrak',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabel kehadiran
CREATE TABLE attendances (
    id INT PRIMARY KEY AUTO_INCREMENT,
    employee_id INT,
    work_date DATE NOT NULL,
    check_in TIME,
    check_out TIME,
    status ENUM('present', 'absent', 'late', 'leave', 'sick') DEFAULT 'present',
    overtime_hours DECIMAL(4,2) DEFAULT 0,
    notes TEXT,
    FOREIGN KEY (employee_id) REFERENCES employees(id),
    UNIQUE KEY unique_attendance (employee_id, work_date)
);

-- Tabel penggajian
CREATE TABLE payroll (
    id INT PRIMARY KEY AUTO_INCREMENT,
    employee_id INT,
    period DATE NOT NULL,
    basic_salary DECIMAL(12,2),
    attendance_days INT DEFAULT 0,
    overtime_hours DECIMAL(8,2) DEFAULT 0,
    overtime_pay DECIMAL(12,2) DEFAULT 0,
    allowances DECIMAL(12,2) DEFAULT 0,
    bpjs_company DECIMAL(12,2) DEFAULT 0,
    bpjs_employee DECIMAL(12,2) DEFAULT 0,
    tax_deduction DECIMAL(12,2) DEFAULT 0,
    other_deductions DECIMAL(12,2) DEFAULT 0,
    total_deductions DECIMAL(12,2) DEFAULT 0,
    net_salary DECIMAL(12,2),
    status ENUM('draft', 'processed', 'paid') DEFAULT 'draft',
    paid_date TIMESTAMP NULL,
    pdf_path VARCHAR(255),
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (employee_id) REFERENCES employees(id),
    FOREIGN KEY (created_by) REFERENCES users(id)
);

-- Tabel untuk backup history
CREATE TABLE backup_history (
    id INT PRIMARY KEY AUTO_INCREMENT,
    filename VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_size BIGINT,
    backup_type ENUM('full', 'incremental') DEFAULT 'full',
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id)
);

-- Insert default admin user (password: password)
INSERT INTO users (username, password, role, email) VALUES 
('admin', '$2a$10$N9qo8uLOickgx2ZMRZoMye.J.6LrDP3KZP1fP6YI.TBQWsj1qoq.G', 'admin', 'admin@sekolah.sch.id'),
('hrd', '$2a$10$N9qo8uLOickgx2ZMRZoMye.J.6LrDP3KZP1fP6YI.TBQWsj1qoq.G', 'hr', 'hrd@sekolah.sch.id');

-- Insert sample employees
INSERT INTO employees (nip, name, position, basic_salary, bank_account, tax_number, bpjs_number, employment_type) VALUES
('TEACH001', 'Budi Santoso', 'Guru Matematika', 5000000, '1234567890', '123456789012345', '0012345678901', 'PNS'),
('TEACH002', 'Sari Dewi', 'Guru Bahasa Indonesia', 4800000, '1234567891', '123456789012346', '0012345678902', 'PNS'),
('TEACH003', 'Ahmad Rizal', 'Guru IPA', 4700000, '1234567892', '123456789012347', '0012345678903', 'Honorer'),
('STAFF001', 'Dewi Lestari', 'Staff Administrasi', 3500000, '1234567893', '123456789012348', '0012345678904', 'Kontrak'),
('STAFF002', 'Rina Melati', 'Staff TU', 3200000, '1234567894', '123456789012349', '0012345678905', 'Kontrak');

-- Insert sample attendance
INSERT INTO attendances (employee_id, work_date, check_in, check_out, status, overtime_hours) VALUES
(1, CURDATE(), '07:30:00', '15:30:00', 'present', 1.5),
(2, CURDATE(), '07:45:00', '15:45:00', 'present', 1.0),
(3, CURDATE(), '08:00:00', '16:00:00', 'late', 0.5);
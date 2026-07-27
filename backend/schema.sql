mysql> create database skilllaunch;
Query OK, 1 row affected (0.04 sec)

mysql> use skilllaunch;
Database changed
mysql> CREATE DATABASE IF NOT EXISTS skilllaunch;
Query OK, 1 row affected, 1 warning (0.00 sec)

mysql> USE skilllaunch;
Database changed
mysql>
mysql> CREATE TABLE IF NOT EXISTS users (
    ->   user_id INT AUTO_INCREMENT PRIMARY KEY,
    ->   name VARCHAR(100) NOT NULL,
    ->   email VARCHAR(150) NOT NULL UNIQUE,
    ->   password VARCHAR(255) NOT NULL,
    ->   role ENUM('Admin', 'ContentProvider', 'Learner') NOT NULL DEFAULT 'Learner',
    ->   status BOOLEAN DEFAULT TRUE,
    ->   created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    -> );
Query OK, 0 rows affected (0.04 sec)

mysql>
mysql> CREATE TABLE IF NOT EXISTS content (
    ->   content_id INT AUTO_INCREMENT PRIMARY KEY,
    ->   title VARCHAR(200) NOT NULL,
    ->   description TEXT,
    ->   type ENUM('Journey', 'StudyMaterial', 'CodingQuestion') NOT NULL,
    ->   file_url VARCHAR(500),
    ->   uploaded_by INT NOT NULL,
    ->   approval_status ENUM('Pending', 'Approved', 'Rejected') DEFAULT 'Pending',
    ->   approved_by INT,
    ->   created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ->   FOREIGN KEY (uploaded_by) REFERENCES users(user_id) ON DELETE CASCADE,
    ->   FOREIGN KEY (approved_by) REFERENCES users(user_id) ON DELETE SET NULL
    -> );
Query OK, 0 rows affected (0.04 sec)

mysql>
mysql> ALTER TABLE content
    ->   ADD COLUMN IF NOT EXISTS file_url VARCHAR(500);
ERROR 1064 (42000): You have an error in your SQL syntax; check the manual that corresponds to your MySQL server version for the right syntax to use near 'IF NOT EXISTS file_url VARCHAR(500)' at line 2
mysql>
mysql> CREATE TABLE IF NOT EXISTS feedback (
    ->   feedback_id INT AUTO_INCREMENT PRIMARY KEY,
    ->   content_id INT NOT NULL,
    ->   user_id INT NOT NULL,
    ->   comment TEXT,
    ->   rating INT CHECK (rating >= 1 AND rating <= 5),
    ->   created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ->   FOREIGN KEY (content_id) REFERENCES content(content_id) ON DELETE CASCADE,
    ->   FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
    -> );
Query OK, 0 rows affected (0.06 sec)

mysql>
mysql> CREATE TABLE IF NOT EXISTS progress (
    ->   progress_id INT AUTO_INCREMENT PRIMARY KEY,
    ->   user_id INT NOT NULL,
    ->   content_id INT NOT NULL,
    ->   status ENUM('Viewed', 'Downloaded', 'Completed') DEFAULT 'Viewed',
    ->   accessed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ->   FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    ->   FOREIGN KEY (content_id) REFERENCES content(content_id) ON DELETE CASCADE,
    ->   UNIQUE KEY unique_progress (user_id, content_id)
    -> );
Query OK, 0 rows affected (0.04 sec)

mysql>
mysql> CREATE TABLE IF NOT EXISTS notifications (
    ->   notification_id INT AUTO_INCREMENT PRIMARY KEY,
    ->   user_id INT,
    ->   message TEXT NOT NULL,
    ->   is_read BOOLEAN DEFAULT FALSE,
    ->   created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    ->   content_id INT DEFAULT NULL,
    ->   FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
    ->    FOREIGN KEY (content_id) REFERENCES content(content_id) ON DELETE CASCADE
    -> );
Query OK, 0 rows affected (0.07 sec)

mysql>
mysql> -- Default admin login:
mysql> -- Email: admin@skilllaunch.com
mysql> -- Password: admin123
mysql> INSERT IGNORE INTO users (name, email, password, role) VALUES
    -> (
    ->   'Admin User',
    ->   'admin@skilllaunch.com',
    ->   '$2a$10$LCxzM4zuIle6IvSvM.i0KOWIRLq/DpAI.AGltywjwI2SS.Wt3174K',
    ->   'Admin'
    -> );
Query OK, 1 row affected (0.01 sec)

mysql> ALTER TABLE progress ADD COLUMN has_viewed TINYINT(1) NOT NULL DEFAULT 0;
Query OK, 0 rows affected, 1 warning (0.05 sec)
Records: 0  Duplicates: 0  Warnings: 1

mysql> ALTER TABLE progress ADD COLUMN has_downloaded TINYINT(1) NOT NULL DEFAULT 0;
Query OK, 0 rows affected, 1 warning (0.05 sec)
Records: 0  Duplicates: 0  Warnings: 1

mysql> ALTER TABLE progress ADD COLUMN has_completed TINYINT(1) NOT NULL DEFAULT 0;
Query OK, 0 rows affected, 1 warning (0.03 sec)
Records: 0  Duplicates: 0  Warnings: 1

mysql>
mysql> UPDATE progress SET has_viewed     = 1 WHERE status = 'Viewed';
Query OK, 1 row affected (0.00 sec)
Rows matched: 1  Changed: 1  Warnings: 0

mysql> UPDATE progress SET has_downloaded = 1 WHERE status = 'Downloaded';
Query OK, 0 rows affected (0.00 sec)
Rows matched: 0  Changed: 0  Warnings: 0

mysql> UPDATE progress SET has_completed  = 1 WHERE status = 'Completed';
Query OK, 0 rows affected (0.00 sec)
Rows matched: 0  Changed: 0  Warnings: 0

mysql> ALTER TABLE progress ADD COLUMN has_viewed TINYINT(1) NOT NULL DEFAULT 0;
ERROR 1060 (42S21): Duplicate column name 'has_viewed'
mysql> ALTER TABLE progress ADD COLUMN has_downloaded TINYINT(1) NOT NULL DEFAULT 0;
ERROR 1060 (42S21): Duplicate column name 'has_downloaded'
mysql>
mysql> UPDATE progress SET has_viewed     = 1 WHERE status = 'Viewed';
Query OK, 0 rows affected (0.00 sec)
Rows matched: 2  Changed: 0  Warnings: 0

mysql> UPDATE progress SET has_downloaded = 1 WHERE status = 'Downloaded';
Query OK, 0 rows affected (0.00 sec)
Rows matched: 0  Changed: 0  Warnings: 0

mysql> ALTER TABLE progress DROP COLUMN status;
Query OK, 0 rows affected (0.05 sec)
Records: 0  Duplicates: 0  Warnings: 0
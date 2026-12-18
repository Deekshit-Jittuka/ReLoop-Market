-- Run once in MySQL Workbench (or: mysql -u root -p < create_database.sql).
-- Tables are created automatically by Hibernate (spring.jpa.hibernate.ddl-auto=update) on first start.
-- Categories, the Network Verifier account and the optional demo data are created by the DataSeeder.

CREATE DATABASE IF NOT EXISTS reloop_market
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

-- Optional: a dedicated user instead of root.
-- CREATE USER 'reloop'@'localhost' IDENTIFIED BY 'choose-a-strong-password';
-- GRANT ALL PRIVILEGES ON reloop_market.* TO 'reloop'@'localhost';
-- FLUSH PRIVILEGES;

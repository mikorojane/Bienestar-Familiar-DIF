CREATE DATABASE bienestar_dif;
USE bienestar_dif;

CREATE TABLE usuario (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL
);

INSERT INTO usuario (username, password) VALUES ('admin_dif', '12345');
INSERT INTO usuario (username, password) VALUES ('prevencion_user', '2026');
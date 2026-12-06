-- Provision isolated test database alongside vestyle_dev.
SELECT 'CREATE DATABASE vestyle_test'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'vestyle_test')\gexec

-- Run as the migration owner on the migrated database via psql.
-- Create the login once, then assign a random password via \password.
\set ON_ERROR_STOP on
BEGIN;
SELECT 'CREATE ROLE seven_web LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT'
WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'seven_web') \gexec
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO seven_web;
GRANT SELECT, INSERT, UPDATE, DELETE ON content_entries, media_assets TO seven_web;
GRANT SELECT, INSERT, UPDATE ON site_settings TO seven_web;
GRANT SELECT, INSERT, UPDATE (status) ON form_requests TO seven_web;
GRANT SELECT, UPDATE (last_step, session_hash, attempts, window_start) ON cms_editors TO seven_web;
GRANT SELECT, INSERT ON audit_events TO seven_web;
GRANT INSERT ON content_revisions TO seven_web;
ALTER ROLE seven_web SET statement_timeout = '10s';
COMMIT;

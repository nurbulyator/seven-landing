CREATE TABLE "cms_editors" (
	"email" text PRIMARY KEY NOT NULL,
	"password_hash" text NOT NULL,
	"totp_encrypted" text NOT NULL,
	"last_step" integer NOT NULL,
	"session_hash" text,
	"attempts" integer DEFAULT 0 NOT NULL,
	"window_start" integer DEFAULT 0 NOT NULL
);

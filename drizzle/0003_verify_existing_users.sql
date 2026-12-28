-- Email verification became required. Accounts made before that keep working.
UPDATE "user" SET "email_verified" = true;

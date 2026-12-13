BEGIN;

CREATE SCHEMA IF NOT EXISTS "salmanesia";

CREATE TYPE "salmanesia"."role" AS ENUM ('USER', 'ADMIN');

CREATE TABLE "salmanesia"."users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "role" "salmanesia"."role" NOT NULL DEFAULT 'USER',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "salmanesia"."events" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "start_time" TIME(0) NOT NULL,
    "image" TEXT NOT NULL DEFAULT '',
    "capacity" INTEGER NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "events_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "events_capacity_positive" CHECK ("capacity" > 0)
);

CREATE TABLE "salmanesia"."registrations" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "event_id" TEXT NOT NULL,
    "ticket_id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "registered_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "checked_in_at" TIMESTAMPTZ(3),
    CONSTRAINT "registrations_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "registrations_user_id_fkey" FOREIGN KEY ("user_id")
        REFERENCES "salmanesia"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "registrations_event_id_fkey" FOREIGN KEY ("event_id")
        REFERENCES "salmanesia"."events"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "users_username_key" ON "salmanesia"."users"("username");
CREATE UNIQUE INDEX "users_email_key" ON "salmanesia"."users"("email");
CREATE UNIQUE INDEX "registrations_ticket_id_key" ON "salmanesia"."registrations"("ticket_id");
CREATE UNIQUE INDEX "registrations_user_id_event_id_key" ON "salmanesia"."registrations"("user_id", "event_id");
CREATE INDEX "registrations_event_id_idx" ON "salmanesia"."registrations"("event_id");

COMMIT;

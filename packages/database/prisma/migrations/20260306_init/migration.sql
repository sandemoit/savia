-- CreateTable: family_members
CREATE TABLE "family_members" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" VARCHAR(100) NOT NULL,
    "nickname" VARCHAR(100),
    "phone" VARCHAR(20),
    "role" VARCHAR(50),
    "traits" JSONB,
    "preferences" JSONB,
    "speaking_style" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "family_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable: family_memories
CREATE TABLE "family_memories" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "member_id" UUID NOT NULL,
    "category" VARCHAR(50),
    "content" TEXT NOT NULL,
    "importance" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "family_memories_pkey" PRIMARY KEY ("id")
);

-- CreateTable: conversation_threads
CREATE TABLE "conversation_threads" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "group_id" VARCHAR(100),
    "topic" VARCHAR(255),
    "last_message_at" TIMESTAMP(3),
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "conversation_threads_pkey" PRIMARY KEY ("id")
);

-- CreateTable: messages
CREATE TABLE "messages" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "group_id" VARCHAR(100),
    "sender_name" VARCHAR(100),
    "sender_jid" VARCHAR(100),
    "message" TEXT,
    "quoted_message" TEXT,
    "mentioned" BOOLEAN NOT NULL DEFAULT false,
    "reply_to_bot" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable: reminders
CREATE TABLE "reminders" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "title" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "remind_at" TIMESTAMP(3),
    "recurrence" VARCHAR(20),
    "target_member" UUID,
    "done" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reminders_pkey" PRIMARY KEY ("id")
);

-- CreateTable: ai_logs
CREATE TABLE "ai_logs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "prompt" TEXT,
    "response" TEXT,
    "model" VARCHAR(50),
    "latency_ms" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "family_members_phone_key" ON "family_members"("phone");

-- CreateIndex
CREATE INDEX "family_memories_member_id_idx" ON "family_memories"("member_id");

-- CreateIndex
CREATE INDEX "family_memories_category_idx" ON "family_memories"("category");

-- CreateIndex
CREATE INDEX "conversation_threads_group_id_active_idx" ON "conversation_threads"("group_id", "active");

-- CreateIndex
CREATE INDEX "messages_group_id_created_at_idx" ON "messages"("group_id", "created_at");

-- CreateIndex
CREATE INDEX "messages_sender_jid_idx" ON "messages"("sender_jid");

-- CreateIndex
CREATE INDEX "reminders_done_remind_at_idx" ON "reminders"("done", "remind_at");

-- CreateIndex
CREATE INDEX "ai_logs_created_at_idx" ON "ai_logs"("created_at");

-- AddForeignKey
ALTER TABLE "family_memories" ADD CONSTRAINT "family_memories_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "family_members"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reminders" ADD CONSTRAINT "reminders_target_member_fkey" FOREIGN KEY ("target_member") REFERENCES "family_members"("id") ON DELETE SET NULL ON UPDATE CASCADE;

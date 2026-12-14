-- CreateTable
CREATE TABLE "ReputationEvent" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "source_key" TEXT NOT NULL,
    "points" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "vote_id" UUID,

    CONSTRAINT "ReputationEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ReputationEvent_source_key_key" ON "ReputationEvent"("source_key");

-- CreateIndex
CREATE UNIQUE INDEX "ReputationEvent_vote_id_key" ON "ReputationEvent"("vote_id");

-- CreateIndex
CREATE INDEX "ReputationEvent_user_id_created_at_idx" ON "ReputationEvent"("user_id", "created_at");

-- AddForeignKey
ALTER TABLE "ReputationEvent" ADD CONSTRAINT "ReputationEvent_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReputationEvent" ADD CONSTRAINT "ReputationEvent_vote_id_fkey" FOREIGN KEY ("vote_id") REFERENCES "Vote"("id") ON DELETE CASCADE ON UPDATE CASCADE;

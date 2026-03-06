/**
 * @family-ai/api-core — Message Worker
 * BullMQ consumer: ambil dari incoming-messages queue → process → reply.
 *
 * Flow:
 * 1. Consume job dari incoming-messages
 * 2. Analyze trigger (mention / reply)
 * 3. Check rate limit
 * 4. Log pesan masuk ke DB
 * 5. Generate AI response
 * 6. Filter response
 * 7. Log AI response ke DB
 * 8. Push ke outgoing-messages queue
 */
const { createWorker, createQueue } = require('@family-ai/queue');
const { QUEUES } = require('@family-ai/shared-types');
const { prisma } = require('@family-ai/database');
const { analyzeTrigger } = require('../processor/trigger');
const { checkRateLimit, recordResponse, filterResponse } = require('../processor/response-policy');
const { generateResponse } = require('../services/ai-service');
const { logIncomingMessage, logAiResponse } = require('../services/message-logger');

const outgoingQueue = createQueue(QUEUES.OUTGOING_MESSAGES);

/**
 * Start message worker.
 */
function startMessageWorker() {
  const worker = createWorker(
    QUEUES.INCOMING_MESSAGES,
    async (job) => {
      const message = job.data;

      console.log(
        `\n📨 Processing: ${message.senderName}: ${message.text.substring(0, 60)}...`
      );

      // 1. Analyze trigger
      const trigger = analyzeTrigger(message);
      if (!trigger.shouldProcess) {
        console.log('⏭️ Skipped — no trigger');
        return;
      }

      // 2. Check rate limit
      const rateCheck = checkRateLimit(message.groupId);
      if (!rateCheck.allowed) {
        console.log(`⏳ ${rateCheck.reason}`);
        return;
      }

      // 3. Log pesan masuk
      await logIncomingMessage(prisma, message);

      // 4. Generate AI response
      const aiResult = await generateResponse(prisma, {
        groupId: message.groupId,
        senderJid: message.sender,
        senderName: message.senderName,
        userMessage: trigger.cleanText,
      });

      // 5. Filter response
      const { safe, filtered } = filterResponse(aiResult.text);
      if (!safe) {
        console.log('🚫 Response filtered — tidak dikirim');
        return;
      }

      // 6. Log AI response
      await logAiResponse(
        prisma,
        aiResult.systemPrompt,
        filtered,
        aiResult.model,
        aiResult.latencyMs
      );

      // 7. Record rate limit
      recordResponse(message.groupId);

      // 8. Push ke outgoing queue
      await outgoingQueue.add('send', {
        jid: message.groupId,
        text: filtered,
        quotedMsgId: message.id, // Reply ke pesan user
      });

      console.log(`📤 Response queued for ${message.groupId}`);
    },
    {
      concurrency: 1, // Process satu per satu supaya rate limit efektif
    }
  );

  return worker;
}

module.exports = { startMessageWorker };

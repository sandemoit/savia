/**
 * @family-ai/api-core — Message Worker
 * BullMQ consumer: process incoming-messages queue.
 *
 * Job types:
 * - 'process': triggered messages → AI reply
 * - 'context': non-triggered messages → DB log only (untuk context memory)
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

      // ========================================
      // Context-only job: log ke DB, no AI reply
      // ========================================
      if (job.name === 'context') {
        await logIncomingMessage(prisma, message);
        return;
      }

      // ========================================
      // Process job: triggered message → AI reply
      // ========================================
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
        senderPhone: message.senderPhone,
        senderName: message.senderName,
        userMessage: trigger.cleanText,
      });

      // 5. Filter response
      const { safe, filtered } = filterResponse(aiResult.text);
      if (!safe) {
        console.log('🚫 Response filtered — tidak dikirim');
        return;
      }

      // 6. Log AI response ke ai_logs
      await logAiResponse(
        prisma,
        aiResult.systemPrompt,
        filtered,
        aiResult.model,
        aiResult.latencyMs
      );

      // 7. Log SAVIA response ke messages table (untuk context memory)
      await logIncomingMessage(prisma, {
        groupId: message.groupId,
        senderName: 'SAVIA',
        sender: 'bot',
        text: filtered,
        isMentioned: false,
        isReplyToBot: false,
      });

      // 8. Record rate limit
      recordResponse(message.groupId);

      // 9. Push ke outgoing queue
      await outgoingQueue.add('send', {
        jid: message.groupId,
        text: filtered,
        quotedMsgId: message.id,
      });

      console.log(`📤 Response queued for ${message.groupId}`);
    },
    {
      concurrency: 1,
    }
  );

  return worker;
}

module.exports = { startMessageWorker };

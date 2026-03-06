/**
 * @family-ai/queue
 * BullMQ queue abstraction untuk SAVIA.
 * Semua service pakai ini untuk connect ke Redis queue.
 */

const { Queue, Worker, QueueEvents } = require('bullmq');
const IORedis = require('ioredis');

let connection = null;

/**
 * Buat atau ambil Redis connection (singleton).
 * @returns {IORedis} Redis connection instance
 */
function getRedisConnection() {
  if (!connection) {
    connection = new IORedis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379', 10),
      maxRetriesPerRequest: null, // Required oleh BullMQ
    });

    connection.on('connect', () => {
      console.log('🔗 Redis connected');
    });

    connection.on('error', (err) => {
      console.error('❌ Redis error:', err.message);
    });
  }

  return connection;
}

/**
 * Buat queue baru.
 * @param {string} name - Nama queue
 * @param {object} opts - BullMQ Queue options (opsional)
 * @returns {Queue}
 */
function createQueue(name, opts = {}) {
  return new Queue(name, {
    connection: getRedisConnection(),
    defaultJobOptions: {
      removeOnComplete: 100,
      removeOnFail: 50,
      attempts: 3,
      backoff: {
        type: 'exponential',
        delay: 1000,
      },
    },
    ...opts,
  });
}

/**
 * Buat worker untuk consume queue.
 * @param {string} queueName - Nama queue
 * @param {Function} processor - Async function(job) handler
 * @param {object} opts - BullMQ Worker options (opsional)
 * @returns {Worker}
 */
function createWorker(queueName, processor, opts = {}) {
  const worker = new Worker(queueName, processor, {
    connection: getRedisConnection(),
    ...opts,
  });

  worker.on('completed', (job) => {
    console.log(`✅ [${queueName}] Job ${job.id} completed`);
  });

  worker.on('failed', (job, err) => {
    console.error(`❌ [${queueName}] Job ${job?.id} failed:`, err.message);
  });

  console.log(`👷 Worker started for queue: ${queueName}`);
  return worker;
}

/**
 * Buat queue events listener.
 * @param {string} queueName - Nama queue
 * @returns {QueueEvents}
 */
function createQueueEvents(queueName) {
  return new QueueEvents(queueName, {
    connection: getRedisConnection(),
  });
}

/**
 * Graceful shutdown — close semua connections.
 */
async function closeConnection() {
  if (connection) {
    await connection.quit();
    connection = null;
    console.log('🔌 Redis disconnected');
  }
}

module.exports = {
  getRedisConnection,
  createQueue,
  createWorker,
  createQueueEvents,
  closeConnection,
  // Re-export BullMQ classes kalau perlu
  Queue,
  Worker,
  QueueEvents,
};

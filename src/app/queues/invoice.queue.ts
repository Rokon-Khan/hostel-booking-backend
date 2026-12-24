import { Queue } from "bullmq";
import config from "../../config";
import { createBullMQConnection } from "../../config/ioredis.config";
import logger from "../utils/logger";

export const BULLMQ_PREFIX = config.redis.prefix;
export const INVOICE_QUEUE_NAME = "invoice-queue";
export const EXPIRY_QUEUE_NAME = "booking-expiry-queue";

export interface InvoiceJobData {
  invoiceId: string;
}

let invoiceQueue: Queue<InvoiceJobData> | null = null;
let expiryQueue: Queue | null = null;

export function getInvoiceQueue(): Queue<InvoiceJobData> {
  if (!invoiceQueue) {
    invoiceQueue = new Queue<InvoiceJobData>(INVOICE_QUEUE_NAME, {
      connection: createBullMQConnection(),
      prefix: BULLMQ_PREFIX,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: "exponential",
          delay: 5000,
        },
        removeOnComplete: { count: 200 },
        removeOnFail: { count: 500 },
      },
    });
  }
  return invoiceQueue;
}

export function getExpiryQueue(): Queue {
  if (!expiryQueue) {
    expiryQueue = new Queue(EXPIRY_QUEUE_NAME, {
      connection: createBullMQConnection(),
      prefix: BULLMQ_PREFIX,
      defaultJobOptions: {
        attempts: 2,
        removeOnComplete: { count: 50 },
        removeOnFail: { count: 100 },
      },
    });
  }
  return expiryQueue;
}

export async function enqueueInvoiceJob(invoiceId: string): Promise<void> {
  try {
    const queue = getInvoiceQueue();
    await queue.add("send-invoice", { invoiceId }, { jobId: `inv-${invoiceId}-${Date.now()}` });
    logger.info({ invoiceId }, "Enqueued invoice email & PDF job");
  } catch (err) {
    logger.error({ err, invoiceId }, "Failed to enqueue invoice job");
  }
}

export async function scheduleBookingExpiryJob(): Promise<void> {
  try {
    const queue = getExpiryQueue();
    await queue.upsertJobScheduler(
      "expire-overdue-bookings",
      { every: 15 * 60 * 1000 }, // every 15 minutes
      { name: "expire-overdue-bookings" },
    );
  } catch (err) {
    logger.error({ err }, "Failed to schedule booking expiry job");
  }
}

export async function closeQueues(): Promise<void> {
  await invoiceQueue?.close().catch(() => undefined);
  await expiryQueue?.close().catch(() => undefined);
  invoiceQueue = null;
  expiryQueue = null;
}

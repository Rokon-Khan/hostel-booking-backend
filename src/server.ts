import { Server } from "http";
import app from "./app";
import { closeQueues } from "./app/queues/invoice.queue";
import logger from "./app/utils/logger";
import { startWorkers, stopWorkers } from "./app/workers/invoice.worker";
import config from "./config";
import { disconnectIORedis } from "./config/ioredis.config";
import { prisma } from "./lib/prisma";

async function bootstrap() {
  let server: Server;

  try {
    server = app.listen(config.port, "0.0.0.0", () => {
      logger.info(
        `Thikana Hostel Booking Backend running on http://localhost:${config.port}`,
      );
      if (!config.stripe.webhook_secret) {
        logger.warn(
          "STRIPE_WEBHOOK_SECRET is not configured; Stripe webhook events will be rejected.",
        );
      }
      startWorkers();
    });

    const shutdown = async (signal: string) => {
      logger.info({ signal }, "Shutting down gracefully...");
      server.close(async () => {
        await stopWorkers();
        await closeQueues();
        await disconnectIORedis();
        await prisma.$disconnect().catch(() => undefined);
        logger.info("Server closed cleanly.");
        process.exit(0);
      });
      setTimeout(() => process.exit(1), 10000).unref();
    };

    process.on("SIGINT", () => void shutdown("SIGINT"));
    process.on("SIGTERM", () => void shutdown("SIGTERM"));

    process.on("unhandledRejection", (error) => {
      logger.error({ error }, "Unhandled Rejection detected");
    });
  } catch (error) {
    logger.error({ error }, "Error during server startup");
    process.exit(1);
  }
}

bootstrap();

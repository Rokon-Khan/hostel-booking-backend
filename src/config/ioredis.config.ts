import Redis, { RedisOptions } from "ioredis";
import config from "./index";
import logger from "../app/utils/logger";

export function getRedisConnectionOptions(): RedisOptions {
  const options: RedisOptions = {
    host: config.redis.host,
    port: config.redis.port,
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
    lazyConnect: false,
  };

  if (config.redis.username) options.username = config.redis.username;
  if (config.redis.password) options.password = config.redis.password;
  if (config.redis.tls) {
    options.tls = {};
  }

  return options;
}

let sharedClient: Redis | null = null;

export function getIORedis(): Redis {
  if (!sharedClient) {
    sharedClient = new Redis(getRedisConnectionOptions());
    sharedClient.on("error", (err) => {
      logger.error({ err: err.message }, "Redis (ioredis) client error");
    });
    sharedClient.on("connect", () => {
      logger.info("Redis (ioredis) connected");
    });
  }
  return sharedClient;
}

export function createBullMQConnection(): Redis {
  const client = new Redis(getRedisConnectionOptions());
  client.on("error", (err) => {
    logger.error({ err: err.message }, "BullMQ Redis connection error");
  });
  return client;
}

export async function disconnectIORedis(): Promise<void> {
  if (sharedClient) {
    await sharedClient.quit().catch(() => undefined);
    sharedClient = null;
  }
}

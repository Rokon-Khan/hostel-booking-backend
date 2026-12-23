/* eslint-disable @typescript-eslint/no-explicit-any */
import { Server } from "http";
import app from "./app";
import logger from "./app/utils/logger";
import config from "./config";

async function bootstrap() {
  let server: Server;

  try {
    server = app.listen(config.port, () => {
      logger.info(
        `🚀 Ray Vision E-commerce Backend  Server is running on http://localhost:${config.port}`,
      );
    });

    // Function to gracefully shut down the server
    const exitHandler = () => {
      if (server) {
        server.close(() => {
          logger.info("Server closed gracefully.");
          process.exit(1);
        });
      } else {
        process.exit(1);
      }
    };

    process.on("unhandledRejection", (error) => {
      logger.error(
        "Unhandled Rejection is detected, we are closing our server...",
      );
      logger.error(error);
      if (server) {
        server.close(async () => {
          //   await disconnectRedis();
          console.log(error);
          exitHandler();
          process.exit(1);
        });
      } else {
        process.exit(1);
      }
    });
  } catch (error: any) {
    logger.error("Error during server startup:", error);
    process.exit(1);
  }
}

bootstrap();

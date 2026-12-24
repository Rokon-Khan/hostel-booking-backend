import swaggerJsdoc from "swagger-jsdoc";

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: "3.0.3",
    info: {
      title: "Thikana Hostel Booking Management API",
      version: "1.0.0",
      description:
        "REST API for Thikana student hostel seat booking, Stripe checkout & webhooks, BullMQ invoice PDF generation, Cloudinary media uploads, and RBAC dashboards.",
    },
    servers: [
      {
        url: "/api/v1",
        description: "API v1 base path",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
        cookieAuth: {
          type: "apiKey",
          in: "cookie",
          name: "accessToken",
        },
      },
    },
    security: [{ bearerAuth: [] }, { cookieAuth: [] }],
  },
  apis: [],
};

export const swaggerSpec = swaggerJsdoc(options);

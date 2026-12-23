import swaggerJsdoc from "swagger-jsdoc";

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "RayVision E-Commerce API",
      version: "1.0.0",
      description:
        "Complete REST API documentation for the RayVision E-Commerce backend. Use the **Authorize** button to set your Bearer token.",
      contact: { name: "RayVision Team" },
    },
    servers: [
      {
        url: "http://localhost:5000/api/v1",
        description: "Local Development Server",
      },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Enter your JWT access token",
        },
      },
      schemas: {
        // ─── Generic ───────────────────────────────────────────────────────────
        SuccessResponse: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            message: { type: "string", example: "Operation successful." },
            data: { type: "object" },
          },
        },
        PaginatedMeta: {
          type: "object",
          properties: {
            page: { type: "integer", example: 1 },
            limit: { type: "integer", example: 10 },
            total: { type: "integer", example: 100 },
            totalPages: { type: "integer", example: 10 },
            hasPrevPage: { type: "boolean", example: false },
            hasNextPage: { type: "boolean", example: true },
          },
        },
        ErrorResponse: {
          type: "object",
          properties: {
            success: { type: "boolean", example: false },
            message: { type: "string", example: "Something went wrong." },
            errorDetails: { type: "object" },
          },
        },
        ValidationError: {
          type: "object",
          properties: {
            success: { type: "boolean", example: false },
            message: { type: "string", example: "Validation failed." },
            errorDetails: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  field: { type: "string" },
                  message: { type: "string" },
                },
              },
            },
          },
        },

        // ─── Auth ──────────────────────────────────────────────────────────────
        RegistrationRequest: {
          type: "object",
          required: ["email", "fullName", "password"],
          properties: {
            email: {
              type: "string",
              format: "email",
              example: "user@example.com",
            },
            fullName: { type: "string", example: "John Doe" },
            password: { type: "string", minLength: 8, example: "Secret@123" },
            role: {
              type: "string",
              enum: ["SUPER_ADMIN", "ADMIN", "CUSTOMER", "STAFF"],
              example: "CUSTOMER",
            },
          },
        },
        VerifyEmailRequest: {
          type: "object",
          required: ["email", "otp"],
          properties: {
            email: {
              type: "string",
              format: "email",
              example: "user@example.com",
            },
            otp: {
              type: "string",
              minLength: 6,
              maxLength: 6,
              example: "123456",
            },
          },
        },
        LoginRequest: {
          type: "object",
          required: ["email", "password"],
          properties: {
            email: {
              type: "string",
              format: "email",
              example: "user@example.com",
            },
            password: { type: "string", example: "Secret@123" },
          },
        },
        LoginResponse: {
          type: "object",
          properties: {
            accessToken: { type: "string" },
            refreshToken: { type: "string" },
          },
        },
        ChangePasswordRequest: {
          type: "object",
          required: ["oldPassword", "newPassword"],
          properties: {
            oldPassword: { type: "string", example: "OldPass@123" },
            newPassword: {
              type: "string",
              minLength: 8,
              example: "NewPass@123",
            },
          },
        },
        ForgotPasswordRequest: {
          type: "object",
          required: ["email"],
          properties: {
            email: {
              type: "string",
              format: "email",
              example: "user@example.com",
            },
          },
        },
        ResetPasswordRequest: {
          type: "object",
          required: ["email", "otp", "newPassword"],
          properties: {
            email: {
              type: "string",
              format: "email",
              example: "user@example.com",
            },
            otp: {
              type: "string",
              minLength: 6,
              maxLength: 6,
              example: "123456",
            },
            newPassword: {
              type: "string",
              minLength: 8,
              example: "NewPass@123",
            },
          },
        },
        ResendOTPRequest: {
          type: "object",
          required: ["email", "purpose"],
          properties: {
            email: {
              type: "string",
              format: "email",
              example: "user@example.com",
            },
            purpose: {
              type: "string",
              enum: ["email_verification", "password_reset"],
              example: "email_verification",
            },
          },
        },

        // ─── User ──────────────────────────────────────────────────────────────
        User: {
          type: "object",
          properties: {
            id: { type: "integer", example: 1 },
            email: { type: "string", example: "user@example.com" },
            fullName: { type: "string", example: "John Doe" },
            phoneNumber: { type: "string", example: "+8801700000000" },
            profilePhoto: { type: "string", nullable: true },
            address: { type: "string", nullable: true },
            profession: { type: "string", nullable: true },
            bio: { type: "string", nullable: true },
            role: {
              type: "string",
              enum: ["SUPER_ADMIN", "ADMIN", "CUSTOMER", "STAFF"],
            },
            gender: {
              type: "string",
              enum: ["MALE", "FEMALE", "OTHER"],
              nullable: true,
            },
            dateOfBirth: { type: "string", format: "date", nullable: true },
            status: {
              type: "string",
              enum: ["ACTIVE", "INACTIVE", "BLOCKED", "DELETED"],
            },
            isEmailVerified: { type: "boolean" },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },
        UpdateProfileRequest: {
          type: "object",
          properties: {
            fullName: { type: "string", example: "Jane Doe" },
            phoneNumber: { type: "string", example: "+8801700000000" },
            address: { type: "string", example: "Dhaka, Bangladesh" },
            bio: { type: "string", example: "Software developer" },
            gender: { type: "string", enum: ["MALE", "FEMALE", "OTHER"] },
            dateOfBirth: {
              type: "string",
              format: "date",
              example: "1995-06-15",
            },
          },
        },
        UpdateStatusRequest: {
          type: "object",
          required: ["status"],
          properties: {
            status: {
              type: "string",
              enum: ["ACTIVE", "INACTIVE", "BLOCKED", "DELETED"],
              example: "ACTIVE",
            },
          },
        },

        // ─── Category ──────────────────────────────────────────────────────────
        Category: {
          type: "object",
          properties: {
            id: { type: "integer", example: 1 },
            name: { type: "string", example: "Electronics" },
            slug: { type: "string", example: "electronics" },
            description: { type: "string", nullable: true },
            image: { type: "string", nullable: true },
            parentId: { type: "integer", nullable: true },
            level: { type: "integer", example: 0 },
            path: { type: "string", example: "electronics", nullable: true },
            position: { type: "integer", example: 0 },
            isActive: { type: "boolean", example: true },
            seoTitle: { type: "string", nullable: true },
            seoDescription: { type: "string", nullable: true },
            seoKeywords: { type: "string", nullable: true },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },
        CreateCategoryRequest: {
          type: "object",
          required: ["name"],
          properties: {
            name: { type: "string", example: "Electronics" },
            description: { type: "string", example: "All electronic items" },
            image: { type: "string", example: "categories/electronics.jpg" },
            parentId: { type: "integer", nullable: true },
            position: { type: "integer", example: 0 },
            isActive: { type: "boolean", example: true },
            seoTitle: { type: "string", example: "Buy Electronics Online" },
            seoDescription: {
              type: "string",
              example: "Best electronics deals",
            },
            seoKeywords: { type: "string", example: "electronics, gadgets" },
          },
        },
        UpdateCategoryRequest: {
          type: "object",
          properties: {
            name: { type: "string", example: "Electronics" },
            description: { type: "string" },
            image: { type: "string" },
            parentId: { type: "integer", nullable: true },
            position: { type: "integer" },
            isActive: { type: "boolean" },
            seoTitle: { type: "string" },
            seoDescription: { type: "string" },
            seoKeywords: { type: "string" },
          },
        },

        // ─── Product ───────────────────────────────────────────────────────────
        ProductImage: {
          type: "object",
          properties: {
            id: { type: "integer" },
            imageUrl: { type: "string", example: "products/phone.jpg" },
            altText: { type: "string", nullable: true },
            position: { type: "integer", example: 0 },
            isPrimary: { type: "boolean", example: true },
          },
        },
        Specification: {
          type: "object",
          properties: {
            id: { type: "integer" },
            groupName: { type: "string", nullable: true, example: "General" },
            name: { type: "string", example: "Battery" },
            value: { type: "string", example: "5000 mAh" },
            position: { type: "integer", example: 0 },
          },
        },
        Product: {
          type: "object",
          properties: {
            id: { type: "integer", example: 1 },
            name: { type: "string", example: "Samsung Galaxy S24" },
            slug: { type: "string", example: "samsung-galaxy-s24" },
            description: { type: "string", nullable: true },
            shortDescription: { type: "string", nullable: true },
            categoryId: { type: "integer", example: 1 },
            brandId: { type: "integer", nullable: true },
            price: { type: "number", format: "decimal", example: 1200.0 },
            salePrice: {
              type: "number",
              format: "decimal",
              nullable: true,
              example: 999.99,
            },
            discountValue: {
              type: "number",
              format: "decimal",
              nullable: true,
              example: 200.01,
            },
            stockQuantity: { type: "integer", example: 50 },
            stockStatus: {
              type: "string",
              enum: ["IN_STOCK", "OUT_OF_STOCK", "LOW_STOCK", "BACKORDER"],
            },
            status: {
              type: "string",
              enum: ["DRAFT", "ACTIVE", "INACTIVE", "ARCHIVED", "OUT_OF_STOCK"],
            },
            isFeatured: { type: "boolean", example: false },
            viewCount: { type: "integer", example: 0 },
            avgRating: { type: "number", example: 0 },
            reviewCount: { type: "integer", example: 0 },
            images: {
              type: "array",
              items: { $ref: "#/components/schemas/ProductImage" },
            },
            specifications: {
              type: "array",
              items: { $ref: "#/components/schemas/Specification" },
            },
            category: { $ref: "#/components/schemas/Category" },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },
        CreateProductRequest: {
          type: "object",
          required: ["name", "categoryId", "price"],
          properties: {
            name: { type: "string", example: "Samsung Galaxy S24" },
            description: { type: "string", example: "Latest Samsung flagship" },
            shortDescription: { type: "string", example: "Samsung S24 Ultra" },
            categoryId: { type: "integer", example: 1 },
            brandId: { type: "integer", nullable: true },
            price: { type: "number", example: 1200.0 },
            salePrice: { type: "number", nullable: true, example: 999.99 },
            height: { type: "number", example: 16.2 },
            width: { type: "number", example: 7.9 },
            length: { type: "number", example: 0.8 },
            weight: { type: "number", example: 0.196 },
            weightUnit: { type: "string", example: "kg" },
            stockQuantity: { type: "integer", example: 50 },
            stockStatus: {
              type: "string",
              enum: ["IN_STOCK", "OUT_OF_STOCK", "LOW_STOCK"],
              example: "IN_STOCK",
            },
            status: {
              type: "string",
              enum: ["DRAFT", "PUBLISHED", "ARCHIVED"],
              example: "DRAFT",
            },
            isFeatured: { type: "boolean", example: false },
            metaTitle: { type: "string" },
            metaDescription: { type: "string" },
            metaKeywords: { type: "string" },
            images: {
              type: "array",
              items: {
                type: "object",
                required: ["imageUrl"],
                properties: {
                  imageUrl: { type: "string", example: "products/s24.jpg" },
                  altText: { type: "string" },
                  position: { type: "integer", example: 0 },
                  isPrimary: { type: "boolean", example: true },
                },
              },
            },
            specifications: {
              type: "array",
              items: {
                type: "object",
                required: ["name", "value"],
                properties: {
                  groupName: { type: "string", example: "General" },
                  name: { type: "string", example: "Battery" },
                  value: { type: "string", example: "5000 mAh" },
                  position: { type: "integer", example: 0 },
                },
              },
            },
          },
        },
        UpdateProductRequest: {
          type: "object",
          properties: {
            name: { type: "string" },
            description: { type: "string" },
            shortDescription: { type: "string" },
            categoryId: { type: "integer" },
            brandId: { type: "integer", nullable: true },
            price: { type: "number" },
            salePrice: { type: "number", nullable: true },
            stockQuantity: { type: "integer" },
            stockStatus: {
              type: "string",
              enum: ["IN_STOCK", "OUT_OF_STOCK", "LOW_STOCK"],
            },
            status: {
              type: "string",
              enum: ["DRAFT", "PUBLISHED", "ARCHIVED"],
            },
            isFeatured: { type: "boolean" },
            images: {
              type: "array",
              items: { $ref: "#/components/schemas/ProductImage" },
            },
            specifications: {
              type: "array",
              items: { $ref: "#/components/schemas/Specification" },
            },
          },
        },
        AddProductImagesRequest: {
          type: "object",
          required: ["images"],
          properties: {
            images: {
              type: "array",
              items: {
                type: "object",
                required: ["imageUrl"],
                properties: {
                  imageUrl: {
                    type: "string",
                    example: "products/s24-back.jpg",
                  },
                  altText: { type: "string" },
                  position: { type: "integer" },
                  isPrimary: { type: "boolean" },
                },
              },
            },
          },
        },

        // ─── Brand ─────────────────────────────────────────────────────────────
        Brand: {
          type: "object",
          properties: {
            id: { type: "integer", example: 1 },
            name: { type: "string", example: "Samsung" },
            slug: { type: "string", example: "samsung" },
            logo: {
              type: "string",
              nullable: true,
              example: "brands/samsung-logo.png",
            },
            description: {
              type: "string",
              nullable: true,
              example: "South Korean electronics giant",
            },
            seoTitle: { type: "string", nullable: true },
            seoDescription: { type: "string", nullable: true },
            isActive: { type: "boolean", example: true },
            deletedAt: { type: "string", format: "date-time", nullable: true },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
            _count: {
              type: "object",
              properties: { products: { type: "integer", example: 12 } },
            },
          },
        },
        CreateBrandRequest: {
          type: "object",
          required: ["name"],
          properties: {
            name: { type: "string", example: "Samsung" },
            logo: { type: "string", example: "brands/samsung-logo.png" },
            description: {
              type: "string",
              example: "South Korean electronics giant",
            },
            seoTitle: { type: "string", example: "Samsung Official Store" },
            seoDescription: {
              type: "string",
              example: "Buy Samsung products online",
            },
            isActive: { type: "boolean", example: true },
          },
        },
        UpdateBrandRequest: {
          type: "object",
          properties: {
            name: { type: "string", example: "Samsung" },
            logo: { type: "string" },
            description: { type: "string" },
            seoTitle: { type: "string" },
            seoDescription: { type: "string" },
            isActive: { type: "boolean" },
          },
        },

        // ─── Attribute ─────────────────────────────────────────────────────────
        AttributeValue: {
          type: "object",
          properties: {
            id: { type: "integer", example: 1 },
            attributeId: { type: "integer", example: 1 },
            value: { type: "string", example: "Red" },
            slug: { type: "string", example: "red" },
            colorCode: { type: "string", nullable: true, example: "#FF0000" },
            position: { type: "integer", example: 0 },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        Attribute: {
          type: "object",
          properties: {
            id: { type: "integer", example: 1 },
            name: { type: "string", example: "Color" },
            slug: { type: "string", example: "color" },
            type: {
              type: "string",
              enum: ["SELECT", "COLOR", "TEXT"],
              example: "COLOR",
            },
            isFilterable: { type: "boolean", example: true },
            position: { type: "integer", example: 0 },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
            values: {
              type: "array",
              items: { $ref: "#/components/schemas/AttributeValue" },
            },
          },
        },
        CreateAttributeRequest: {
          type: "object",
          required: ["name"],
          properties: {
            name: { type: "string", example: "Color" },
            type: {
              type: "string",
              enum: ["SELECT", "COLOR", "TEXT"],
              example: "COLOR",
            },
            isFilterable: { type: "boolean", example: true },
            position: { type: "integer", example: 0 },
          },
        },
        UpdateAttributeRequest: {
          type: "object",
          properties: {
            name: { type: "string", example: "Color" },
            type: { type: "string", enum: ["SELECT", "COLOR", "TEXT"] },
            isFilterable: { type: "boolean" },
            position: { type: "integer" },
          },
        },
        CreateAttributeValueRequest: {
          type: "object",
          required: ["value"],
          properties: {
            value: { type: "string", example: "Red" },
            colorCode: { type: "string", example: "#FF0000" },
            position: { type: "integer", example: 0 },
          },
        },
        UpdateAttributeValueRequest: {
          type: "object",
          properties: {
            value: { type: "string", example: "Red" },
            colorCode: { type: "string", example: "#FF0000" },
            position: { type: "integer" },
          },
        },
        AssignAttributeToProductRequest: {
          type: "object",
          required: ["attributeId"],
          properties: {
            attributeId: { type: "integer", example: 1 },
            isVariantAxis: {
              type: "boolean",
              example: true,
              description:
                "true = used to build variants, false = informational spec",
            },
          },
        },
        AssignVariantAttributesRequest: {
          type: "object",
          required: ["attributeValueIds"],
          properties: {
            attributeValueIds: {
              type: "array",
              items: { type: "integer" },
              example: [1, 5],
              description:
                "Replaces all existing attribute values on the variant",
            },
          },
        },
        ProductAttribute: {
          type: "object",
          properties: {
            id: { type: "integer" },
            productId: { type: "integer" },
            attributeId: { type: "integer" },
            isVariantAxis: { type: "boolean" },
            attribute: { $ref: "#/components/schemas/Attribute" },
          },
        },
        VariantAttribute: {
          type: "object",
          properties: {
            id: { type: "integer" },
            variantId: { type: "integer" },
            attributeValueId: { type: "integer" },
            attributeValue: { $ref: "#/components/schemas/AttributeValue" },
          },
        },

        // ─── ProductVariant ────────────────────────────────────────────────────
        ProductVariantImage: {
          type: "object",
          properties: {
            id: { type: "integer", example: 1 },
            variantId: { type: "integer", example: 1 },
            ImageUrl: { type: "string", example: "variants/s24-red.jpg" },
            altText: { type: "string", nullable: true },
            position: { type: "integer", example: 0 },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        ProductVariant: {
          type: "object",
          properties: {
            id: { type: "integer", example: 1 },
            productId: { type: "integer", example: 1 },
            sku: { type: "string", example: "SGS24-RED-256" },
            barcode: {
              type: "string",
              nullable: true,
              example: "8801234567890",
            },
            price: { type: "number", format: "decimal", example: 999.99 },
            compareAtPrice: {
              type: "number",
              format: "decimal",
              nullable: true,
              example: 1200.0,
            },
            costPrice: {
              type: "number",
              format: "decimal",
              nullable: true,
              example: 700.0,
            },
            weight: { type: "number", nullable: true, example: 0.196 },
            weightUnit: { type: "string", example: "kg" },
            height: { type: "number", nullable: true },
            width: { type: "number", nullable: true },
            length: { type: "number", nullable: true },
            stockQuantity: { type: "integer", example: 25 },
            stockStatus: {
              type: "string",
              enum: ["IN_STOCK", "OUT_OF_STOCK", "LOW_STOCK", "BACKORDER"],
            },
            isDefault: { type: "boolean", example: false },
            isActive: { type: "boolean", example: true },
            lowStockThreshold: { type: "integer", example: 5 },
            position: { type: "integer", example: 0 },
            deletedAt: { type: "string", format: "date-time", nullable: true },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
            images: {
              type: "array",
              items: { $ref: "#/components/schemas/ProductVariantImage" },
            },
            attributes: {
              type: "array",
              items: { $ref: "#/components/schemas/VariantAttribute" },
            },
          },
        },
        CreateProductVariantRequest: {
          type: "object",
          required: ["productId", "sku", "price"],
          properties: {
            productId: { type: "integer", example: 1 },
            sku: { type: "string", example: "SGS24-RED-256" },
            barcode: { type: "string", example: "8801234567890" },
            price: { type: "number", example: 999.99 },
            compareAtPrice: { type: "number", nullable: true, example: 1200.0 },
            costPrice: { type: "number", nullable: true, example: 700.0 },
            weight: { type: "number", example: 0.196 },
            weightUnit: { type: "string", example: "kg" },
            height: { type: "number" },
            width: { type: "number" },
            length: { type: "number" },
            stockQuantity: { type: "integer", example: 25 },
            stockStatus: {
              type: "string",
              enum: ["IN_STOCK", "OUT_OF_STOCK", "LOW_STOCK", "BACKORDER"],
              example: "IN_STOCK",
            },
            isDefault: { type: "boolean", example: false },
            isActive: { type: "boolean", example: true },
            lowStockThreshold: { type: "integer", example: 5 },
            position: { type: "integer", example: 0 },
          },
        },
        UpdateProductVariantRequest: {
          type: "object",
          properties: {
            sku: { type: "string" },
            barcode: { type: "string" },
            price: { type: "number" },
            compareAtPrice: { type: "number", nullable: true },
            costPrice: { type: "number", nullable: true },
            weight: { type: "number" },
            weightUnit: { type: "string" },
            height: { type: "number" },
            width: { type: "number" },
            length: { type: "number" },
            stockQuantity: { type: "integer" },
            stockStatus: {
              type: "string",
              enum: ["IN_STOCK", "OUT_OF_STOCK", "LOW_STOCK", "BACKORDER"],
            },
            isDefault: { type: "boolean" },
            isActive: { type: "boolean" },
            lowStockThreshold: { type: "integer" },
            position: { type: "integer" },
          },
        },
        UpdateStockRequest: {
          type: "object",
          required: ["stockQuantity"],
          properties: {
            stockQuantity: {
              type: "integer",
              example: 50,
              description:
                "New stock quantity. stockStatus is auto-derived if not provided.",
            },
            stockStatus: {
              type: "string",
              enum: ["IN_STOCK", "OUT_OF_STOCK", "LOW_STOCK", "BACKORDER"],
            },
          },
        },
        AddVariantImagesRequest: {
          type: "object",
          required: ["images"],
          properties: {
            images: {
              type: "array",
              items: {
                type: "object",
                required: ["ImageUrl"],
                properties: {
                  ImageUrl: {
                    type: "string",
                    example: "variants/s24-red-front.jpg",
                  },
                  altText: { type: "string" },
                  position: { type: "integer", example: 0 },
                },
              },
            },
          },
        },

        // ─── Settings ──────────────────────────────────────────────────────────
        DeliveryCharge: {
          type: "object",
          properties: {
            id: { type: "integer", example: 1 },
            settings_id: { type: "integer", example: 1 },
            zone: { type: "string", example: "Dhaka" },
            amount: { type: "number", example: 60 },
            free_delivery_threshold: { type: "number", nullable: true, example: 1000 },
            created_at: { type: "string", format: "date-time" },
            updated_at: { type: "string", format: "date-time" },
          },
        },
        SocialLinks: {
          type: "object",
          properties: {
            facebook_url: {
              type: "array",
              items: { type: "string" },
              example: ["https://facebook.com/rayvision"],
            },
            twitter_url: {
              type: "array",
              items: { type: "string" },
              example: [],
            },
            instagram_url: {
              type: "array",
              items: { type: "string" },
              example: [],
            },
            youTube_url: {
              type: "array",
              items: { type: "string" },
              example: [],
            },
            linkedin_url: {
              type: "array",
              items: { type: "string" },
              nullable: true,
            },
          },
        },
        ContactInfo: {
          type: "object",
          properties: {
            contact_email: {
              type: "string",
              nullable: true,
              example: "info@rayvision.com",
            },
            contact_phone: {
              type: "string",
              nullable: true,
              example: "+8801700000000",
            },
            address: {
              type: "string",
              nullable: true,
              example: "Dhaka, Bangladesh",
            },
            company_details: { type: "string", nullable: true },
            vat_number: { type: "string", nullable: true },
            tax_id: { type: "string", nullable: true },
            company_reg_number: { type: "string", nullable: true },
          },
        },
        Settings: {
          type: "object",
          properties: {
            id: { type: "integer", example: 1 },
            site_name: { type: "string", example: "Rayvision" },
            site_logo_url: {
              type: "string",
              nullable: true,
              example: "https://cdn.example.com/logo.png",
            },
            site_favicon_url: {
              type: "string",
              nullable: true,
              example: "https://cdn.example.com/favicon.ico",
            },
            contact_email: { type: "string", nullable: true },
            contact_phone: { type: "string", nullable: true },
            address: { type: "string", nullable: true },
            company_details: { type: "string", nullable: true },
            vat_number: { type: "string", nullable: true },
            tax_id: { type: "string", nullable: true },
            company_reg_number: { type: "string", nullable: true },
            facebook_url: { type: "array", items: { type: "string" } },
            twitter_url: { type: "array", items: { type: "string" } },
            instagram_url: { type: "array", items: { type: "string" } },
            youTube_url: { type: "array", items: { type: "string" } },
            linkedin_url: {
              type: "array",
              items: { type: "string" },
              nullable: true,
            },
            currency: { type: "string", example: "BDT" },
            timezone: { type: "string", example: "Asia/Dhaka" },
            date_format: { type: "string", example: "DD/MM/YYYY" },
            language: { type: "string", example: "en" },
            maintenance_mode: { type: "boolean", example: false },
            delivery_charges: {
              type: "array",
              items: { $ref: "#/components/schemas/DeliveryCharge" },
            },
            created_at: { type: "string", format: "date-time" },
            updated_at: { type: "string", format: "date-time" },
          },
        },
        CreateSettingsRequest: {
          type: "object",
          required: ["site_name"],
          properties: {
            site_name: { type: "string", example: "Rayvision" },
            site_logo: {
              type: "string",
              format: "binary",
              description: "Logo image file (max 5MB)",
            },
            site_favicon: {
              type: "string",
              format: "binary",
              description: "Favicon image file (max 5MB)",
            },
            contact_email: {
              type: "string",
              format: "email",
              example: "info@rayvision.com",
            },
            contact_phone: { type: "string", example: "+8801700000000" },
            address: { type: "string", example: "Dhaka, Bangladesh" },
            company_details: { type: "string" },
            vat_number: { type: "string" },
            tax_id: { type: "string" },
            company_reg_number: { type: "string" },
            facebook_url: {
              type: "array",
              items: { type: "string" },
              example: ["https://facebook.com/rayvision"],
            },
            twitter_url: { type: "array", items: { type: "string" } },
            instagram_url: { type: "array", items: { type: "string" } },
            youTube_url: { type: "array", items: { type: "string" } },
            linkedin_url: { type: "array", items: { type: "string" } },
            currency: { type: "string", example: "BDT" },
            timezone: { type: "string", example: "Asia/Dhaka" },
            date_format: { type: "string", example: "DD/MM/YYYY" },
            language: { type: "string", example: "en" },
            maintenance_mode: { type: "boolean", example: false },
            delivery_charges: {
              type: "string",
              description: 'JSON-stringified array of delivery zones, e.g. [{"zone":"Dhaka","amount":60,"free_delivery_threshold":1000}]',
              example: '[{"zone":"Inside Dhaka","amount":60,"free_delivery_threshold":1000},{"zone":"Outside Dhaka","amount":120}]',
            },
          },
        },
        UpdateSettingsRequest: {
          type: "object",
          properties: {
            site_name: { type: "string", example: "Rayvision" },
            site_logo: {
              type: "string",
              format: "binary",
              description: "Replacement logo image file (max 5MB)",
            },
            site_favicon: {
              type: "string",
              format: "binary",
              description: "Replacement favicon image file (max 5MB)",
            },
            contact_email: { type: "string", format: "email" },
            contact_phone: { type: "string" },
            address: { type: "string" },
            company_details: { type: "string" },
            vat_number: { type: "string" },
            tax_id: { type: "string" },
            company_reg_number: { type: "string" },
            facebook_url: { type: "array", items: { type: "string" } },
            twitter_url: { type: "array", items: { type: "string" } },
            instagram_url: { type: "array", items: { type: "string" } },
            youTube_url: { type: "array", items: { type: "string" } },
            linkedin_url: { type: "array", items: { type: "string" } },
            currency: { type: "string" },
            timezone: { type: "string" },
            date_format: { type: "string" },
            language: { type: "string" },
            maintenance_mode: { type: "boolean" },
            delivery_charges: {
              type: "string",
              description: 'JSON-stringified array. Replaces all existing zones. Omit to leave unchanged. e.g. [{"zone":"Dhaka","amount":60}]',
              example: '[{"zone":"Inside Dhaka","amount":60,"free_delivery_threshold":1000},{"zone":"Outside Dhaka","amount":120}]',
            },
          },
        },

        // ─── Coupon ────────────────────────────────────────────────────────────
        Coupon: {
          type: "object",
          properties: {
            id: { type: "integer", example: 1 },
            code: { type: "string", example: "SAVE20" },
            description: { type: "string", nullable: true },
            type: {
              type: "string",
              enum: ["PERCENTAGE", "FIXED_AMOUNT", "FREE_SHIPPING"],
            },
            value: { type: "number", format: "decimal", example: 20.0 },
            minOrderAmount: {
              type: "number",
              format: "decimal",
              nullable: true,
            },
            maxDiscountAmount: {
              type: "number",
              format: "decimal",
              nullable: true,
            },
            usageLimit: { type: "integer", nullable: true },
            usageLimitPerUser: { type: "integer", example: 1 },
            usedCount: { type: "integer", example: 0 },
            startsAt: { type: "string", format: "date-time", nullable: true },
            expiresAt: { type: "string", format: "date-time", nullable: true },
            isActive: { type: "boolean", example: true },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },
        CreateCouponRequest: {
          type: "object",
          required: ["code", "type", "value"],
          properties: {
            code: { type: "string", example: "SAVE20" },
            description: { type: "string" },
            type: {
              type: "string",
              enum: ["PERCENTAGE", "FIXED_AMOUNT", "FREE_SHIPPING"],
            },
            value: { type: "number", example: 20 },
            minOrderAmount: { type: "number" },
            maxDiscountAmount: { type: "number" },
            usageLimit: { type: "integer" },
            usageLimitPerUser: { type: "integer", default: 1 },
            startsAt: { type: "string", format: "date-time" },
            expiresAt: { type: "string", format: "date-time" },
            isActive: { type: "boolean", default: true },
          },
        },
        UpdateCouponRequest: {
          type: "object",
          properties: {
            code: { type: "string" },
            description: { type: "string" },
            type: {
              type: "string",
              enum: ["PERCENTAGE", "FIXED_AMOUNT", "FREE_SHIPPING"],
            },
            value: { type: "number" },
            minOrderAmount: { type: "number", nullable: true },
            maxDiscountAmount: { type: "number", nullable: true },
            usageLimit: { type: "integer", nullable: true },
            usageLimitPerUser: { type: "integer" },
            startsAt: { type: "string", format: "date-time", nullable: true },
            expiresAt: { type: "string", format: "date-time", nullable: true },
            isActive: { type: "boolean" },
          },
        },
        ValidateCouponRequest: {
          type: "object",
          required: ["code", "orderAmount"],
          properties: {
            code: { type: "string", example: "SAVE20" },
            orderAmount: { type: "number", example: 1000 },
            userId: { type: "integer" },
          },
        },

        // ─── Order ─────────────────────────────────────────────────────────────
        OrderAddress: {
          type: "object",
          properties: {
            id: { type: "integer" },
            type: { type: "string", enum: ["SHIPPING", "BILLING", "BOTH"] },
            fullName: { type: "string" },
            phone: { type: "string" },
            fullAdress: { type: "string" },
            city: { type: "string" },
            division: { type: "string", nullable: true },
            district: { type: "string", nullable: true },
            upazila: { type: "string", nullable: true },
            postalCode: { type: "string", nullable: true },
            country: { type: "string" },
            latitude: { type: "number", nullable: true },
            longitude: { type: "number", nullable: true },
          },
        },
        OrderItem: {
          type: "object",
          properties: {
            id: { type: "integer" },
            productId: { type: "integer" },
            variantId: { type: "integer", nullable: true },
            productName: { type: "string" },
            variantSku: { type: "string", nullable: true },
            variantAttributes: { type: "object", nullable: true },
            productImage: { type: "string", nullable: true },
            unitPrice: { type: "number", format: "decimal" },
            quantity: { type: "integer" },
            discountAmount: { type: "number", format: "decimal" },
            taxAmount: { type: "number", format: "decimal" },
            totalPrice: { type: "number", format: "decimal" },
          },
        },
        OrderStatusHistory: {
          type: "object",
          properties: {
            id: { type: "integer" },
            status: { type: "string" },
            note: { type: "string", nullable: true },
            changedBy: { type: "string", nullable: true },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        Order: {
          type: "object",
          properties: {
            id: { type: "integer" },
            orderNumber: { type: "string" },
            userId: { type: "integer", nullable: true },
            email: { type: "string" },
            phone: { type: "string" },
            subtotal: { type: "number", format: "decimal" },
            discountAmount: { type: "number", format: "decimal" },
            shippingCost: { type: "number", format: "decimal" },
            taxAmount: { type: "number", format: "decimal" },
            totalAmount: { type: "number", format: "decimal" },
            status: { type: "string" },
            paymentStatus: { type: "string" },
            couponId: { type: "integer", nullable: true },
            notes: { type: "string", nullable: true },
            source: { type: "string" },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
            items: {
              type: "array",
              items: { $ref: "#/components/schemas/OrderItem" },
            },
            addresses: {
              type: "array",
              items: { $ref: "#/components/schemas/OrderAddress" },
            },
            statusHistory: {
              type: "array",
              items: { $ref: "#/components/schemas/OrderStatusHistory" },
            },
          },
        },
        CreateOrderRequest: {
          type: "object",
          required: ["email", "phone", "addresses", "items"],
          properties: {
            email: {
              type: "string",
              format: "email",
              example: "customer@example.com",
            },
            phone: { type: "string", example: "01712345678" },
            couponCode: { type: "string", example: "SAVE20" },
            notes: { type: "string" },
            source: { type: "string", default: "WEB" },
            shippingCost: { type: "number", default: 60 },
            taxAmount: { type: "number", default: 0 },
            addresses: {
              type: "array",
              items: {
                type: "object",
                required: ["fullName", "phone", "fullAdress", "city"],
                properties: {
                  type: {
                    type: "string",
                    enum: ["SHIPPING", "BILLING", "BOTH"],
                    default: "SHIPPING",
                  },
                  fullName: { type: "string" },
                  phone: { type: "string" },
                  fullAdress: { type: "string" },
                  city: { type: "string" },
                  division: { type: "string" },
                  district: { type: "string" },
                  postalCode: { type: "string" },
                  country: { type: "string", default: "Bangladesh" },
                },
              },
            },
            items: {
              type: "array",
              items: {
                type: "object",
                required: ["productId", "quantity"],
                properties: {
                  productId: { type: "integer" },
                  variantId: { type: "integer" },
                  quantity: { type: "integer" },
                },
              },
            },
          },
        },
        UpdateOrderStatusRequest: {
          type: "object",
          required: ["status"],
          properties: {
            status: {
              type: "string",
              enum: [
                "PENDING",
                "CONFIRMED",
                "PROCESSING",
                "PACKED",
                "SHIPPED",
                "OUT_FOR_DELIVERY",
                "DELIVERED",
                "CANCELLED",
                "RETURNED",
                "REFUNDED",
                "FAILED",
              ],
            },
            note: { type: "string" },
          },
        },

        // ─── Payment ───────────────────────────────────────────────────────────
        PaymentTransaction: {
          type: "object",
          properties: {
            id: { type: "integer" },
            paymentId: { type: "integer" },
            transactionId: { type: "string", nullable: true },
            type: { type: "string", nullable: true },
            status: { type: "string" },
            amount: { type: "number", format: "decimal" },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        Payment: {
          type: "object",
          properties: {
            id: { type: "integer" },
            orderId: { type: "integer" },
            method: {
              type: "string",
              enum: [
                "COD",
                "CARD",
                "SSLCOMMERZ",
                "BKASH",
                "NAGAD",
                "ROCKET",
                "BANK_TRANSFER",
                "WALLET",
              ],
            },
            provider: { type: "string", nullable: true },
            amount: { type: "number", format: "decimal" },
            currency: { type: "string" },
            status: { type: "string" },
            paidAt: { type: "string", format: "date-time", nullable: true },
            createdAt: { type: "string", format: "date-time" },
            transactions: {
              type: "array",
              items: { $ref: "#/components/schemas/PaymentTransaction" },
            },
          },
        },
        ConfirmCODPaymentRequest: {
          type: "object",
          properties: {
            note: { type: "string", example: "Collected cash at doorstep" },
          },
        },

        // ─── AbandonedCheckout ──────────────────────────────────────────────────
        AbandonedCheckoutItem: {
          type: "object",
          properties: {
            id: { type: "integer" },
            productId: { type: "integer" },
            variantId: { type: "integer", nullable: true },
            productName: { type: "string" },
            variantSku: { type: "string", nullable: true },
            unitPrice: { type: "number", format: "decimal" },
            quantity: { type: "integer" },
            totalPrice: { type: "number", format: "decimal" },
          },
        },
        AbandonedCheckout: {
          type: "object",
          properties: {
            id: { type: "integer" },
            userId: { type: "integer", nullable: true },
            fullName: { type: "string" },
            email: { type: "string", nullable: true },
            phone: { type: "string" },
            fullAddress: { type: "string" },
            currentStep: { type: "string" },
            shippingAddress: { type: "object", nullable: true },
            billingAddress: { type: "object", nullable: true },
            selectedPaymentMethod: { type: "string", nullable: true },
            couponCode: { type: "string", nullable: true },
            subtotal: { type: "number", format: "decimal", nullable: true },
            discountAmount: {
              type: "number",
              format: "decimal",
              nullable: true,
            },
            shippingCost: { type: "number", format: "decimal", nullable: true },
            totalAmount: { type: "number", format: "decimal", nullable: true },
            status: { type: "string" },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
            items: {
              type: "array",
              items: { $ref: "#/components/schemas/AbandonedCheckoutItem" },
            },
          },
        },
        UpsertAbandonedCheckoutRequest: {
          type: "object",
          required: ["fullName", "phone", "fullAddress", "items"],
          properties: {
            fullName: { type: "string", example: "John Doe" },
            email: { type: "string", format: "email" },
            phone: { type: "string", example: "01712345678" },
            fullAddress: { type: "string" },
            currentStep: {
              type: "string",
              enum: [
                "CONTACT_INFO",
                "SHIPPING_ADDRESS",
                "SHIPPING_METHOD",
                "PAYMENT_METHOD",
                "REVIEW",
              ],
            },
            shippingAddress: { type: "object" },
            billingAddress: { type: "object" },
            selectedPaymentMethod: { type: "string" },
            couponCode: { type: "string" },
            shippingCost: { type: "number" },
            items: {
              type: "array",
              items: {
                type: "object",
                required: ["productId", "quantity"],
                properties: {
                  productId: { type: "integer" },
                  variantId: { type: "integer" },
                  quantity: { type: "integer" },
                },
              },
            },
          },
        },

        // ─── Banner ────────────────────────────────────────────────────────────
        Banner: {
          type: "object",
          properties: {
            id: { type: "integer" },
            title: { type: "string" },
            image: { type: "string" },
            sortOrder: { type: "integer" },
            startsAt: { type: "string", format: "date-time", nullable: true },
            endsAt: { type: "string", format: "date-time", nullable: true },
            isActive: { type: "boolean" },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        CreateBannerRequest: {
          type: "object",
          required: ["title", "image"],
          properties: {
            title: { type: "string", example: "Summer Sale 2026" },
            image: {
              type: "string",
              example: "cloudreve://my/application/banner/summer_sale.jpg",
            },
            sortOrder: { type: "integer", default: 0 },
            startsAt: { type: "string", format: "date-time" },
            endsAt: { type: "string", format: "date-time" },
            isActive: { type: "boolean", default: true },
          },
        },
        UpdateBannerRequest: {
          type: "object",
          properties: {
            title: { type: "string" },
            image: { type: "string" },
            sortOrder: { type: "integer" },
            startsAt: { type: "string", format: "date-time", nullable: true },
            endsAt: { type: "string", format: "date-time", nullable: true },
            isActive: { type: "boolean" },
          },
        },

        // ─── FAQ ───────────────────────────────────────────────────────────────
        FAQ: {
          type: "object",
          properties: {
            id: { type: "integer" },
            question: { type: "string" },
            answer: { type: "string" },
            category: { type: "string", nullable: true },
            position: { type: "integer" },
            isActive: { type: "boolean" },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        CreateFAQRequest: {
          type: "object",
          required: ["question", "answer"],
          properties: {
            question: {
              type: "string",
              example: "What is your return policy?",
            },
            answer: {
              type: "string",
              example: "We support returns within 7 days.",
            },
            category: { type: "string", example: "Shipping & Return" },
            position: { type: "integer", default: 0 },
            isActive: { type: "boolean", default: true },
          },
        },
        UpdateFAQRequest: {
          type: "object",
          properties: {
            question: { type: "string" },
            answer: { type: "string" },
            category: { type: "string", nullable: true },
            position: { type: "integer" },
            isActive: { type: "boolean" },
          },
        },

        // ─── Wishlist ──────────────────────────────────────────────────────────
        WishlistItem: {
          type: "object",
          properties: {
            id: { type: "integer" },
            wishlistId: { type: "integer" },
            productId: { type: "integer" },
            variantId: { type: "integer", nullable: true },
            addedAt: { type: "string", format: "date-time" },
          },
        },
        Wishlist: {
          type: "object",
          properties: {
            id: { type: "integer" },
            userId: { type: "integer" },
            name: { type: "string" },
            isDefault: { type: "boolean" },
            items: {
              type: "array",
              items: { $ref: "#/components/schemas/WishlistItem" },
            },
          },
        },
        CreateWishlistRequest: {
          type: "object",
          required: ["name"],
          properties: {
            name: { type: "string", example: "Birthday Wishlist" },
            isDefault: { type: "boolean", default: false },
          },
        },
        AddWishlistItemRequest: {
          type: "object",
          required: ["productId"],
          properties: {
            productId: { type: "integer", example: 1 },
            variantId: { type: "integer", example: 2 },
          },
        },
        ToggleWishlistItemRequest: {
          type: "object",
          required: ["productId"],
          properties: {
            productId: { type: "integer", example: 1 },
            variantId: { type: "integer" },
          },
        },

        // ─── Review ────────────────────────────────────────────────────────────
        ReviewReply: {
          type: "object",
          properties: {
            id: { type: "integer" },
            reviewId: { type: "integer" },
            userId: { type: "integer" },
            reply: { type: "string" },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        Review: {
          type: "object",
          properties: {
            id: { type: "integer" },
            productId: { type: "integer" },
            userId: { type: "integer" },
            orderItemId: { type: "integer", nullable: true },
            rating: { type: "integer", example: 5 },
            title: { type: "string", nullable: true },
            comment: { type: "string", nullable: true },
            images: { type: "array", items: { type: "string" } },
            status: { type: "string" },
            isVerifiedPurchase: { type: "boolean" },
            helpfulCount: { type: "integer" },
            createdAt: { type: "string", format: "date-time" },
            replies: {
              type: "array",
              items: { $ref: "#/components/schemas/ReviewReply" },
            },
          },
        },
        CreateReviewRequest: {
          type: "object",
          required: ["productId", "rating"],
          properties: {
            productId: { type: "integer", example: 1 },
            orderItemId: { type: "integer", example: 5 },
            rating: { type: "integer", minimum: 1, maximum: 5, example: 5 },
            title: { type: "string", example: "Great product!" },
            comment: {
              type: "string",
              example: "Loved the quality and battery life.",
            },
            images: { type: "array", items: { type: "string" } },
          },
        },
        UpdateReviewRequest: {
          type: "object",
          properties: {
            rating: { type: "integer", minimum: 1, maximum: 5 },
            title: { type: "string" },
            comment: { type: "string" },
            images: { type: "array", items: { type: "string" } },
          },
        },
        UpdateReviewStatusRequest: {
          type: "object",
          required: ["status"],
          properties: {
            status: {
              type: "string",
              enum: ["PENDING", "APPROVED", "REJECTED", "FLAGGED"],
            },
          },
        },
        AddReviewReplyRequest: {
          type: "object",
          required: ["reply"],
          properties: {
            reply: {
              type: "string",
              example: "Thank you for the review, we are glad you liked it!",
            },
          },
        },
      },
    },
    security: [{ BearerAuth: [] }],
    tags: [
      { name: "Auth", description: "Authentication & authorization endpoints" },
      { name: "Users", description: "User management endpoints" },
      { name: "Images", description: "Image upload & management endpoints" },
      { name: "Categories", description: "Product category endpoints" },
      { name: "Products", description: "Product management endpoints" },
      { name: "Brands", description: "Brand management endpoints" },
      {
        name: "Attributes",
        description:
          "Attribute, AttributeValue, ProductAttribute & VariantAttribute endpoints",
      },
      {
        name: "ProductVariants",
        description: "Product variant & variant image endpoints",
      },
      { name: "Coupons", description: "Coupon management endpoints" },
      {
        name: "Orders",
        description: "Order placement and processing endpoints",
      },
      { name: "Payments", description: "Payment management endpoints" },
      {
        name: "AbandonedCheckouts",
        description: "Abandoned checkout tracking and recovery endpoints",
      },
      { name: "Banners", description: "Homepage banner management endpoints" },
      { name: "FAQs", description: "Frequently asked questions endpoints" },
      { name: "Wishlists", description: "Customer wishlist endpoints" },
      {
        name: "Reviews",
        description: "Product reviews and merchant reply endpoints",
      },
      {
        name: "Settings",
        description:
          "Site settings, delivery charges, social links & contact info",
      },
    ],
  },
  apis: ["./src/app/modules/**/*.routes.ts"],
};

export const swaggerSpec = swaggerJsdoc(options);

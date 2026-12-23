/* eslint-disable no-useless-assignment */
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable preserve-caught-error */
/* eslint-disable @typescript-eslint/no-explicit-any */
// import  logger  from "../../utils/logger";
import axios, { AxiosInstance } from "axios";
import { randomUUID } from "crypto";
import fs from "fs";
import path from "path";
import logger from "../../utils/logger";

const imageLogger = logger;

export interface ImageUploadOptions {
  folder?: string;
  public_id?: string;
  format?: string;
  tags?: string[];
  // Legacy fields kept for compatibility but not used in Cloudreve
  transformation?: any;
  resource_type?: "image" | "video" | "raw" | "auto";
  quality?: string | number;
  width?: number;
  height?: number;
  crop?: string;
}

export interface ImageUploadResult {
  public_id: string;
  version: number;
  signature: string;
  width: number;
  height: number;
  format: string;
  resource_type: string;
  created_at: string;
  tags: string[];
  bytes: number;
  type: string;
  etag: string;
  placeholder: boolean;
  url: string;
  secure_url: string;
  folder: string;
  access_mode: string;
  original_filename: string;
}

export interface ImageDeleteResult {
  result: string;
}

interface TokenCache {
  accessToken: string;
  expiresAt: Date;
}

interface PolicyCache {
  policyId: string;
  timestamp: number;
}

class CloudreveClient {
  private tokenCache: TokenCache | null = null;
  private folderPolicyCache = new Map<string, PolicyCache>();
  private linkCache = new Map<string, string>();
  private apiClient: AxiosInstance;

  constructor() {
    this.apiClient = axios.create({
      timeout: 60000, // 60s timeout for api calls
    });
  }

  private getBaseUrl(): string {
    let url = process.env.CLOUDREVE_URL || "";
    if (url.endsWith("/")) url = url.slice(0, -1);
    if (!url.endsWith("/api/v4")) url = `${url}/api/v4`;
    return url;
  }

  private async getAuthToken(): Promise<string> {
    if (this.tokenCache && new Date() < this.tokenCache.expiresAt) {
      return this.tokenCache.accessToken;
    }

    const baseUrl = this.getBaseUrl();
    const email = process.env.CLOUDREVE_EMAIL;
    const password = process.env.CLOUDREVE_PASSWORD;

    if (!baseUrl || !email || !password) {
      throw new Error(
        "Cloudreve configuration missing (URL, email, or password).",
      );
    }

    try {
      const response = await this.apiClient.post(`${baseUrl}/session/token`, {
        email,
        password,
      });

      if (response.data.code !== 0) {
        throw new Error(response.data.msg || "Unknown auth error");
      }

      const { access_token, access_expires } = response.data.data.token;

      // Buffer of 5 minutes before actual expiration
      const expiresAt = new Date(
        new Date(access_expires).getTime() - 5 * 60 * 1000,
      );

      this.tokenCache = { accessToken: access_token, expiresAt };
      return access_token;
    } catch (error: any) {
      imageLogger.error(`Cloudreve authentication failed: ${error.message}`);
      throw new Error(`Cloudreve login failed: ${error.message}`);
    }
  }

  private async ensureFolderAndGetPolicy(
    token: string,
    folderUri: string,
  ): Promise<string> {
    // 1. Check Cache (valid for 1 hour)
    // const cached = this.folderPolicyCache.get(folderUri);
    // if (cached && Date.now() - cached.timestamp < 3600000) {
    //   return cached.policyId;
    // }

    const baseUrl = this.getBaseUrl();
    const headers = { Authorization: `Bearer ${token}` };

    // 2. Ensure Folder Exists
    try {
      await this.apiClient.post(
        `${baseUrl}/file/create`,
        {
          type: "folder",
          uri: folderUri,
          err_on_conflict: false,
        },
        { headers },
      );
    } catch (err: any) {
      if (err.response?.data?.code !== 40004) {
        logger.warn(`Folder creation non-fatal error: ${err.message}`);
      }
    }

    // 3. Fetch Directory Metadata to get Policy ID
    try {
      const dirResponse = await this.apiClient.get(`${baseUrl}/file`, {
        params: { uri: folderUri },
        headers,
      });

      if (dirResponse.data.code !== 0) {
        throw new Error(
          dirResponse.data.msg || "Failed to fetch directory metadata",
        );
      }

      const policyId = dirResponse.data.data?.storage_policy?.id;
      if (!policyId) {
        throw new Error("Directory does not have an assigned storage policy");
      }

      // 4. Cache and Return
      this.folderPolicyCache.set(folderUri, {
        policyId,
        timestamp: Date.now(),
      });
      return policyId;
    } catch (error: any) {
      throw new Error(
        `Failed to resolve policy ID for folder ${folderUri}: ${error.message}`,
      );
    }
  }

  async uploadBuffer(
    buffer: Buffer,
    options: ImageUploadOptions = {},
  ): Promise<ImageUploadResult> {
    const token = await this.getAuthToken();
    const baseUrl = this.getBaseUrl();

    const folder = options.folder || "uploads";
    const folderUri = `cloudreve://my/${folder}`;
    const format = options.format || "jpg";
    const shortId = randomUUID().split("-")[0]; // 8-char unique suffix
    const filename = options.public_id
      ? `${options.public_id}-${shortId}.${format}`
      : `${randomUUID()}.${format}`;

    const filePath = `${folder}/${filename}`;
    const fileUri = `cloudreve://my/${folder}/${filename}`;

    // 1. Resolve Policy ID
    const policyId = await this.ensureFolderAndGetPolicy(token, folderUri);
    // const policyId = String(process.env.CLOUDREVE_POLICY_ID || "").trim();
    // logger.debug(`Using policy_id: ${policyId}`);

    // 2. Create Upload Session
    let session_id, chunk_size, upload_urls;
    try {
      const sessionBody = {
        uri: fileUri, // Full file URI (folder + filename) — Cloudreve v4 requires complete path
        size: buffer.length,
        policy_id: policyId, // Must be a string, not a number
        last_modified: Date.now(),
      };

      const sessionResponse = await this.apiClient.put(
        `${baseUrl}/file/upload`,
        sessionBody,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      if (sessionResponse.data.code !== 0) {
        throw new Error(
          sessionResponse.data.msg || "Unknown session creation error",
        );
      }

      ({ session_id, chunk_size, upload_urls } = sessionResponse.data.data);
    } catch (error: any) {
      throw new Error(
        `Failed to create Cloudreve upload session: ${error.response?.data?.msg || error.message}`,
      );
    }

    // 3. Upload Chunks
    const chunkSize = chunk_size || 26214400; // default 25MB fallback
    const chunks: Buffer[] = [];
    for (let offset = 0; offset < buffer.length; offset += chunkSize) {
      chunks.push(buffer.subarray(offset, offset + chunkSize));
    }

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      let uploadUrl =
        upload_urls && upload_urls.length > i
          ? upload_urls[i]
          : `${baseUrl}/file/upload/${session_id}/${i}`;

      if (!uploadUrl.startsWith("http")) {
        uploadUrl = `${baseUrl.split("/api/v4")[0]}${uploadUrl}`;
      }

      try {
        const chunkResponse = await this.apiClient.post(uploadUrl, chunk, {
          headers: {
            "Content-Type": "application/octet-stream",
            "Content-Length": chunk.length,
            Authorization: `Bearer ${token}`,
          },
          maxContentLength: Infinity,
          maxBodyLength: Infinity,
        });

        if (chunkResponse.data && chunkResponse.data.code !== 0) {
          throw new Error(chunkResponse.data.msg);
        }
      } catch (error: any) {
        throw new Error(
          `Failed to upload chunk ${i}: ${error.response?.data?.msg || error.message}`,
        );
      }
    }

    // 4. Generate Direct Link
    let secureUrl = "";
    try {
      const linkResponse = await this.apiClient.put(
        `${baseUrl}/file/source`,
        { uris: [fileUri] },
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );

      if (linkResponse.data.code === 0 && linkResponse.data.data?.length > 0) {
        secureUrl = linkResponse.data.data[0].link;
        this.linkCache.set(filePath, secureUrl);
      } else {
        logger.warn(
          `Direct link generation failed, using fallback URL for ${fileUri}`,
        );
        secureUrl = fileUri; // Fallback
      }
    } catch (error: any) {
      logger.warn(`Failed to generate direct link: ${error.message}`);
      secureUrl = fileUri;
    }

    return {
      public_id: fileUri,
      version: 1,
      signature: "",
      width: options.width || 0,
      height: options.height || 0,
      format,
      resource_type: "image",
      created_at: new Date().toISOString(),
      tags: options.tags || [],
      bytes: buffer.length,
      type: "upload",
      etag: "",
      placeholder: false,
      url: secureUrl,
      secure_url: secureUrl,
      folder: folder,
      access_mode: "public",
      original_filename: filename,
    };
  }

  async deleteFile(uri: string): Promise<void> {
    const token = await this.getAuthToken();
    const baseUrl = this.getBaseUrl();

    const response = await this.apiClient.delete(`${baseUrl}/file`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { uris: [uri], unlink: false, skip_soft_delete: true },
    });

    if (response.data.code !== 0) {
      throw new Error(`Failed to delete file: ${response.data.msg}`);
    }
    this.linkCache.delete(uri);
  }

  async deleteMultipleFiles(uris: string[]): Promise<void> {
    if (!uris.length) return;
    const token = await this.getAuthToken();
    const baseUrl = this.getBaseUrl();

    const response = await this.apiClient.delete(`${baseUrl}/file`, {
      headers: { Authorization: `Bearer ${token}` },
      data: { uris, unlink: false, skip_soft_delete: true },
    });

    if (response.data.code !== 0) {
      throw new Error(`Failed to delete files: ${response.data.msg}`);
    }
    uris.forEach((uri) => this.linkCache.delete(uri));
  }

  getCachedLink(uri: string): string | undefined {
    const cached = this.linkCache.get(uri);
    if (!cached) {
      this.getAuthToken()
        .then((token) => {
          this.apiClient
            .put(
              `${this.getBaseUrl()}/file/source`,
              { uris: [uri] },
              {
                headers: { Authorization: `Bearer ${token}` },
              },
            )
            .then((res) => {
              if (res.data.code === 0 && res.data.data?.length > 0) {
                this.linkCache.set(uri, res.data.data[0].link);
              }
            })
            .catch(() => {});
        })
        .catch(() => {});
    }
    return cached;
  }
}

export class ImageService {
  private cloudreveClient = new CloudreveClient();

  isCloudreveEnabled(): boolean {
    return !!(
      process.env.CLOUDREVE_URL &&
      process.env.CLOUDREVE_EMAIL &&
      process.env.CLOUDREVE_PASSWORD
    );
  }

  async uploadFromBuffer(
    buffer: Buffer,
    options: ImageUploadOptions = {},
  ): Promise<ImageUploadResult> {
    if (this.isCloudreveEnabled()) {
      return this.cloudreveClient.uploadBuffer(buffer, options);
    }
    throw new Error("Cloudreve configuration is missing. Upload is disabled.");
  }

  async uploadFromUrl(
    url: string,
    options: ImageUploadOptions = {},
  ): Promise<ImageUploadResult> {
    try {
      const response = await axios.get(url, {
        responseType: "arraybuffer",
        timeout: 30000,
      });
      const buffer = Buffer.from(response.data);
      if (!options.format) {
        const contentType = response.headers["content-type"];
        if (contentType && String(contentType).startsWith("image/")) {
          options.format = String(contentType).split("/")[1];
        }
      }
      return this.uploadFromBuffer(buffer, options);
    } catch (error: any) {
      throw new Error(`Failed to upload image from URL: ${error.message}`);
    }
  }

  async uploadFromPath(
    filePath: string,
    options: ImageUploadOptions = {},
  ): Promise<ImageUploadResult> {
    try {
      const buffer = fs.readFileSync(filePath);
      if (!options.format) {
        options.format = path.extname(filePath).slice(1);
      }
      return this.uploadFromBuffer(buffer, options);
    } catch (error: any) {
      throw new Error(`Failed to upload image from path: ${error.message}`);
    }
  }

  async deleteImage(publicId: string): Promise<ImageDeleteResult> {
    if (publicId && publicId.startsWith("cloudreve://")) {
      try {
        await this.cloudreveClient.deleteFile(publicId);
        return { result: "ok" };
      } catch (error: any) {
        throw new Error(
          `Failed to delete image from Cloudreve: ${error.message}`,
        );
      }
    }
    return { result: "ok" };
  }

  async deleteImages(publicIds: string[]): Promise<any> {
    const cloudreveUris = publicIds.filter(
      (id) => id && id.startsWith("cloudreve://"),
    );
    const results: any = {};

    if (cloudreveUris.length > 0) {
      try {
        await this.cloudreveClient.deleteMultipleFiles(cloudreveUris);
        results.cloudreve = "ok";
      } catch (error: any) {
        throw new Error(
          `Failed to delete files from Cloudreve: ${error.message}`,
        );
      }
    }
    return results;
  }

  async getImageDetails(publicId: string): Promise<any> {
    return { public_id: publicId, resource_type: "image", type: "upload" };
  }

  generateOptimizedUrl(publicId: string, options: any = {}): string {
    if (
      publicId &&
      (publicId.startsWith("cloudreve://") || publicId.startsWith("http"))
    ) {
      if (publicId.startsWith("http")) return publicId;
      return this.cloudreveClient.getCachedLink(publicId) || publicId;
    }
    return publicId;
  }

  async uploadUserAvatar(
    buffer: Buffer,
    userId: number,
    originalFilename?: string,
  ): Promise<{ url: string; public_id: string }> {
    const result = await this.uploadFromBuffer(buffer, {
      folder: "avatars",
      public_id: `user_${userId}_${Date.now()}`,
      tags: ["avatar", `user_${userId}`],
    });
    return { url: result.secure_url, public_id: result.public_id };
  }

  async uploadProductImage(
    buffer: Buffer,
    productId: number,
    originalFilename?: string,
  ): Promise<{ url: string; public_id: string }> {
    const result = await this.uploadFromBuffer(buffer, {
      folder: "products",
      public_id: `product_${productId}_${Date.now()}`,
      tags: ["product", `product_${productId}`],
    });
    return { url: result.secure_url, public_id: result.public_id };
  }

  async uploadApplicationImage(
    buffer: Buffer,
    imageType: "banner" | "hero" | "logo",
    originalFilename?: string,
  ): Promise<{ url: string; public_id: string }> {
    const result = await this.uploadFromBuffer(buffer, {
      folder: `application/${imageType}`,
      public_id: `${imageType}_${Date.now()}`,
      tags: ["application", imageType],
    });
    return { url: result.secure_url, public_id: result.public_id };
  }

  async uploadCustomerProfileImage(
    buffer: Buffer,
    customerId: number,
    originalFilename?: string,
  ): Promise<{ url: string; public_id: string }> {
    const result = await this.uploadFromBuffer(buffer, {
      folder: "blog-posts", // Keep backward compatible path mapping
      public_id: `blog_${customerId}_${Date.now()}`,
      tags: ["blog-post", `blog_${customerId}`],
    });
    return { url: result.secure_url, public_id: result.public_id };
  }

  extractPublicIdFromUrl(url: string): string | null {
    return null;
  }

  validateConfiguration(): boolean {
    return this.isCloudreveEnabled();
  }

  async getFolderContents(folderPath: string): Promise<any> {
    return { resources: [] };
  }

  generateSignedUploadUrl(options: ImageUploadOptions = {}): any {
    return {
      url: "",
      signature: "",
      timestamp: Math.round(new Date().getTime() / 1000),
      api_key: "",
    };
  }

  async listImages(
    paginationParams: any,
    folder?: string,
    resourceType: string = "image",
    searchTerm?: string,
  ): Promise<any> {
    return {
      images: [],
      pagination: {
        page: 1,
        limit: 20,
        total: 0,
        totalPages: 0,
        hasNext: false,
        hasPrev: false,
      },
    };
  }

  async getUploadStats(): Promise<any> {
    return { usage: {}, storage: {}, recent_uploads: {}, transformations: {} };
  }
}

export default new ImageService();

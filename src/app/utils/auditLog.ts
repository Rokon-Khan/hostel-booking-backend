import { Prisma } from "../../../generated/prisma/client";
import { prisma } from "../../lib/prisma";

interface AuditLogEntry {
  actorId: string;
  action: string;
  targetType: string;
  targetId: string;
  deviceIp?: string | null;
  metadata?: Prisma.InputJsonValue;
}

export async function writeAuditLog(
  entry: AuditLogEntry,
  tx?: Prisma.TransactionClient,
) {
  const client = tx ?? prisma;
  return client.auditLog.create({
    data: {
      actorId: entry.actorId,
      action: entry.action,
      targetType: entry.targetType,
      targetId: entry.targetId,
      deviceIp: entry.deviceIp ?? null,
      metadata: entry.metadata,
    },
  });
}

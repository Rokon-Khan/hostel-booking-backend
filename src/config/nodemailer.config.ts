import nodemailer from "nodemailer";
import config from "./index";

let cachedTransporter: nodemailer.Transporter | null = null;

export function createTransport(): nodemailer.Transporter {
  if (!cachedTransporter) {
    if (config.smtp.host) {
      cachedTransporter = nodemailer.createTransport({
        host: config.smtp.host,
        port: config.smtp.port,
        secure: config.smtp.secure,
        auth: config.smtp.user
          ? {
              user: config.smtp.user,
              pass: config.smtp.pass,
            }
          : undefined,
      });
    } else {
      cachedTransporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: config.emailSender.email,
          pass: config.emailSender.app_pass,
        },
      });
    }
  }
  return cachedTransporter;
}

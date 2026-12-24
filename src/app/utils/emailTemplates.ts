import config from "../../config";
import { createTransport } from "../../config/nodemailer.config";
import { formatPoishaAsTakaSymbol } from "./moduleHelpers";

const BRAND_NAME = "Thikana";
const FRONTEND_URL = config.frontend_url.replace(/\/$/, "");
const SENDER_EMAIL = config.emailSender.from;

// Thikana theme colors converted from hostel-booking-frontend/src/app/globals.css
const THEME = {
  bg: "#F8F6F0", // warm cream --background
  card: "#FFFFFF", // --card
  primary: "#1A6352", // deep forest teal --primary
  primaryDark: "#134B3E",
  primaryFg: "#F2F9F6", // --primary-foreground
  heading: "#132621", // --foreground
  body: "#3A4E48",
  muted: "#526862", // --muted-foreground
  surface: "#EEF3F1", // --secondary
  border: "#D5E0DC", // --border
  saffron: "#EBB344", // --saffron
  saffronFg: "#4A3512", // --saffron-foreground
  danger: "#C44233", // --destructive
  dangerBg: "#FBECE9",
  successBg: "#E6F4EF",
  footerBg: "#F1EFE8",
};

const getBaseEmailHtml = (contentHtml: string) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${BRAND_NAME} Hostel Management</title>
</head>
<body style="margin: 0; padding: 0; background-color: ${THEME.bg}; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: ${THEME.heading}; -webkit-font-smoothing: antialiased;">
  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: ${THEME.bg}; padding: 36px 14px;">
    <tr>
      <td align="center">
        <table width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width: 600px; background: ${THEME.card}; border: 1px solid ${THEME.border}; border-radius: 18px; box-shadow: 0 10px 30px rgba(19, 38, 33, 0.08); overflow: hidden;">
          <!-- Top Brand Accent Bar -->
          <tr>
            <td height="5" style="background: linear-gradient(90deg, ${THEME.primary} 0%, #2B826C 60%, ${THEME.saffron} 100%);"></td>
          </tr>

          <!-- Header -->
          <tr>
            <td style="padding: 28px 34px 16px 34px; text-align: left; border-bottom: 1px solid ${THEME.border};">
              <table width="100%" border="0" cellspacing="0" cellpadding="0">
                <tr>
                  <td>
                    <span style="display: inline-block; width: 32px; height: 32px; line-height: 32px; text-align: center; border-radius: 9px; background-color: ${THEME.primary}; color: ${THEME.primaryFg}; font-size: 16px; font-weight: 800; vertical-align: middle; margin-right: 10px;">T</span>
                    <span style="font-size: 22px; font-weight: 800; letter-spacing: -0.4px; color: ${THEME.heading}; vertical-align: middle;">${BRAND_NAME}</span>
                    <div style="font-size: 12px; color: ${THEME.muted}; margin-top: 6px; font-weight: 500;">
                      Verified Student Hostels &amp; Seat Booking
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding: 28px 34px 32px 34px;">
              ${contentHtml}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 20px 34px; background-color: ${THEME.footerBg}; border-top: 1px solid ${THEME.border}; text-align: center;">
              <p style="margin: 0 0 6px 0; font-size: 12px; color: ${THEME.muted};">
                Need help? Visit
                <a href="${FRONTEND_URL}/hostels" style="color: ${THEME.primary}; text-decoration: none; font-weight: 600;">Browse Hostels</a>
                &nbsp;•&nbsp;
                <a href="${FRONTEND_URL}/login" style="color: ${THEME.primary}; text-decoration: none; font-weight: 600;">Sign In</a>
              </p>
              <p style="margin: 0; font-size: 11px; color: #6E827C;">
                © ${new Date().getFullYear()} ${BRAND_NAME} Hostel Management. All rights reserved.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;

const otpCard = (otp: string, accentColor: string, badgeLabel: string) => `
  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: ${THEME.surface}; border: 1.5px dashed ${accentColor}; border-radius: 14px; margin: 20px 0;">
    <tr>
      <td style="padding: 22px 20px; text-align: center;">
        <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: ${THEME.muted}; margin-bottom: 10px;">
          ${badgeLabel} — Tap or click code to select &amp; copy
        </div>
        <div style="display: inline-block; background-color: ${THEME.card}; border: 1px solid ${THEME.border}; border-radius: 10px; padding: 12px 24px; font-size: 34px; font-weight: 800; letter-spacing: 10px; color: ${accentColor}; font-family: 'Courier New', Courier, monospace; user-select: all; -webkit-user-select: all;">
          ${otp}
        </div>
        <div style="font-size: 12px; color: ${THEME.muted}; margin-top: 12px;">
          Expires in <strong style="color: ${THEME.heading};">5 minutes</strong>. Never share this code with anyone.
        </div>
      </td>
    </tr>
  </table>
`;

const ctaButton = (href: string, label: string) => `
  <table border="0" cellspacing="0" cellpadding="0" style="margin: 22px 0 18px 0;">
    <tr>
      <td align="center" style="border-radius: 10px; background-color: ${THEME.primary};">
        <a href="${href}" target="_blank" rel="noopener noreferrer" style="font-size: 14px; font-weight: 700; color: ${THEME.primaryFg}; text-decoration: none; padding: 13px 26px; display: inline-block; border-radius: 10px;">
          ${label}
        </a>
      </td>
    </tr>
  </table>
`;

export async function sendEmailVerification(
  email: string,
  otp: string,
  fullName?: string,
) {
  const transporter = createTransport();
  const verifyUrl = `${FRONTEND_URL}/verify-email?email=${encodeURIComponent(email)}`;
  const greeting = fullName ? `Hi ${fullName.split(" ")[0]},` : "Welcome,";

  const content = `
    <div style="display: inline-block; background: ${THEME.successBg}; border: 1px solid ${THEME.border}; border-radius: 999px; padding: 5px 14px; margin-bottom: 16px;">
      <span style="color: ${THEME.primary}; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px;">Email Verification</span>
    </div>

    <h1 style="font-size: 24px; font-weight: 800; color: ${THEME.heading}; margin: 0 0 10px 0;">Verify your email address</h1>
    <p style="font-size: 15px; line-height: 1.6; color: ${THEME.body}; margin: 0;">
      ${greeting} thanks for creating your ${BRAND_NAME} student account. Use the 6-digit code below to confirm your email and unlock seat bookings.
    </p>

    ${otpCard(otp, THEME.primary, "Your verification OTP")}

    <div style="text-align: center;">
      ${ctaButton(verifyUrl, "Copy Code & Verify Email →")}
    </div>

    <p style="font-size: 12px; line-height: 1.5; color: ${THEME.muted}; margin: 8px 0 0 0;">
      If you did not create a ${BRAND_NAME} account, you can safely ignore this email.
    </p>
  `;

  await transporter.sendMail({
    to: email,
    from: SENDER_EMAIL,
    subject: `Verify your email — ${BRAND_NAME}`,
    text: `Your ${BRAND_NAME} verification OTP is ${otp}. It expires in 5 minutes. Verify at: ${verifyUrl}`,
    html: getBaseEmailHtml(content),
  });
}

export async function sendPasswordResetOTP(
  email: string,
  otp: string,
  fullName?: string,
) {
  const transporter = createTransport();
  const resetUrl = `${FRONTEND_URL}/reset-password?email=${encodeURIComponent(email)}`;
  const greeting = fullName ? `Hi ${fullName.split(" ")[0]},` : "Hello,";

  const content = `
    <div style="display: inline-block; background: ${THEME.dangerBg}; border: 1px solid #F1C9C3; border-radius: 999px; padding: 5px 14px; margin-bottom: 16px;">
      <span style="color: ${THEME.danger}; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px;">Security Alert</span>
    </div>

    <h1 style="font-size: 24px; font-weight: 800; color: ${THEME.heading}; margin: 0 0 10px 0;">Password reset request</h1>
    <p style="font-size: 15px; line-height: 1.6; color: ${THEME.body}; margin: 0;">
      ${greeting} we received a request to reset your ${BRAND_NAME} password. Copy the code below and enter it on the reset page.
    </p>

    ${otpCard(otp, THEME.danger, "Password reset OTP")}

    <div style="text-align: center;">
      ${ctaButton(resetUrl, "Reset Password →")}
    </div>

    <p style="font-size: 12px; line-height: 1.5; color: ${THEME.muted}; margin: 8px 0 0 0;">
      Did not request this reset? Your account is safe — simply ignore this email or change your password from your profile.
    </p>
  `;

  await transporter.sendMail({
    to: email,
    from: SENDER_EMAIL,
    subject: `Password reset OTP — ${BRAND_NAME}`,
    text: `Your ${BRAND_NAME} password reset OTP is ${otp}. It expires in 5 minutes. Reset at: ${resetUrl}`,
    html: getBaseEmailHtml(content),
  });
}

export async function sendBookingApprovedEmail(
  email: string,
  details: {
    studentName: string;
    hostelName: string;
    roomNumber: string;
    seatLabel: string;
    totalAmount: number;
    paymentDueAt: Date;
  },
) {
  const transporter = createTransport();
  const dueStr = details.paymentDueAt.toLocaleString("en-GB", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
    timeStyle: "short",
  });

  const content = `
    <div style="display: inline-block; background: #FDF3DA; border: 1px solid ${THEME.saffron}; border-radius: 999px; padding: 5px 14px; margin-bottom: 16px;">
      <span style="color: ${THEME.saffronFg}; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px;">Application Approved</span>
    </div>

    <h1 style="font-size: 24px; font-weight: 800; color: ${THEME.heading}; margin: 0 0 10px 0;">Your seat is waiting, ${details.studentName.split(" ")[0]}!</h1>
    <p style="font-size: 15px; line-height: 1.6; color: ${THEME.body}; margin: 0 0 18px 0;">
      Great news! The manager approved your application at <strong>${details.hostelName}</strong>. Complete payment within 48 hours to lock your seat.
    </p>

    <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background: ${THEME.surface}; border: 1px solid ${THEME.border}; border-radius: 12px; padding: 16px 18px; margin-bottom: 18px;">
      <tr><td style="padding: 4px 0; font-size: 14px; color: ${THEME.muted};">Seat</td><td align="right" style="padding: 4px 0; font-size: 14px; font-weight: 700; color: ${THEME.heading};">Room ${details.roomNumber} · Seat ${details.seatLabel}</td></tr>
      <tr><td style="padding: 4px 0; font-size: 14px; color: ${THEME.muted};">Amount Due</td><td align="right" style="padding: 4px 0; font-size: 16px; font-weight: 800; color: ${THEME.primary};">${formatPoishaAsTakaSymbol(details.totalAmount)}</td></tr>
      <tr><td style="padding: 4px 0; font-size: 14px; color: ${THEME.muted};">Pay Before</td><td align="right" style="padding: 4px 0; font-size: 14px; font-weight: 600; color: ${THEME.danger};">${dueStr} (BST)</td></tr>
    </table>

    ${ctaButton(`${FRONTEND_URL}/dashboard/student/bookings`, "Pay Now & Confirm Seat →")}
  `;

  await transporter.sendMail({
    to: email,
    from: SENDER_EMAIL,
    subject: `Approved: ${details.hostelName} — Complete Payment | ${BRAND_NAME}`,
    html: getBaseEmailHtml(content),
  });
}

export async function sendBookingRejectedEmail(
  email: string,
  details: {
    studentName: string;
    hostelName: string;
    roomNumber: string;
    seatLabel: string;
    reason: string;
  },
) {
  const transporter = createTransport();
  const content = `
    <div style="display: inline-block; background: ${THEME.dangerBg}; border: 1px solid #F1C9C3; border-radius: 999px; padding: 5px 14px; margin-bottom: 16px;">
      <span style="color: ${THEME.danger}; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px;">Application Update</span>
    </div>

    <h1 style="font-size: 22px; font-weight: 800; color: ${THEME.heading}; margin: 0 0 10px 0;">Application not approved</h1>
    <p style="font-size: 15px; line-height: 1.6; color: ${THEME.body}; margin: 0 0 16px 0;">
      Hi ${details.studentName.split(" ")[0]}, your request for <strong>${details.hostelName}</strong> (Room ${details.roomNumber} · Seat ${details.seatLabel}) was not approved.
    </p>

    <div style="background: ${THEME.surface}; border-left: 4px solid ${THEME.danger}; border-radius: 0 10px 10px 0; padding: 14px 16px; margin-bottom: 18px;">
      <div style="font-size: 11px; font-weight: 700; text-transform: uppercase; color: ${THEME.muted}; margin-bottom: 4px;">Manager&apos;s reason</div>
      <div style="font-size: 14px; color: ${THEME.heading}; line-height: 1.5;">${details.reason}</div>
    </div>

    ${ctaButton(`${FRONTEND_URL}/hostels`, "Browse Other Open Seats →")}
  `;

  await transporter.sendMail({
    to: email,
    from: SENDER_EMAIL,
    subject: `Application Update — ${details.hostelName} | ${BRAND_NAME}`,
    html: getBaseEmailHtml(content),
  });
}

export async function sendInvoiceEmail(
  email: string,
  invoice: {
    invoiceNumber: string;
    studentName: string;
    hostelName: string;
    roomNumber: string;
    seatLabel: string;
    months: number;
    startDate: string;
    totalAmount: number;
    paidAt: Date;
  },
  pdfBuffer: Buffer,
) {
  const transporter = createTransport();
  const paidStr = invoice.paidAt.toLocaleString("en-GB", {
    timeZone: "Asia/Dhaka",
    dateStyle: "medium",
    timeStyle: "short",
  });

  const content = `
    <div style="display: inline-block; background: ${THEME.successBg}; border: 1px solid ${THEME.border}; border-radius: 999px; padding: 5px 14px; margin-bottom: 16px;">
      <span style="color: ${THEME.primary}; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px;">Payment Confirmed</span>
    </div>

    <h1 style="font-size: 24px; font-weight: 800; color: ${THEME.heading}; margin: 0 0 10px 0;">Your seat is booked!</h1>
    <p style="font-size: 15px; line-height: 1.6; color: ${THEME.body}; margin: 0 0 18px 0;">
      Hi ${invoice.studentName.split(" ")[0]}, thank you for your payment. Your official PDF invoice <strong>${invoice.invoiceNumber}</strong> is attached to this email.
    </p>

    <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background: ${THEME.surface}; border: 1px solid ${THEME.border}; border-radius: 12px; padding: 16px 18px; margin-bottom: 18px;">
      <tr><td style="padding: 4px 0; font-size: 14px; color: ${THEME.muted};">Invoice #</td><td align="right" style="padding: 4px 0; font-size: 14px; font-weight: 700; color: ${THEME.heading}; font-family: monospace;">${invoice.invoiceNumber}</td></tr>
      <tr><td style="padding: 4px 0; font-size: 14px; color: ${THEME.muted};">Hostel</td><td align="right" style="padding: 4px 0; font-size: 14px; font-weight: 600; color: ${THEME.heading};">${invoice.hostelName}</td></tr>
      <tr><td style="padding: 4px 0; font-size: 14px; color: ${THEME.muted};">Seat</td><td align="right" style="padding: 4px 0; font-size: 14px; font-weight: 600; color: ${THEME.heading};">Room ${invoice.roomNumber} · Seat ${invoice.seatLabel}</td></tr>
      <tr><td style="padding: 4px 0; font-size: 14px; color: ${THEME.muted};">Stay</td><td align="right" style="padding: 4px 0; font-size: 14px; color: ${THEME.heading};">${invoice.months} month(s) from ${invoice.startDate}</td></tr>
      <tr><td style="padding: 4px 0; font-size: 14px; color: ${THEME.muted};">Paid On</td><td align="right" style="padding: 4px 0; font-size: 13px; color: ${THEME.heading};">${paidStr} (BST)</td></tr>
      <tr><td style="padding: 10px 0 4px 0; border-top: 1px solid ${THEME.border}; font-size: 15px; font-weight: 700; color: ${THEME.heading};">Total Paid</td><td align="right" style="padding: 10px 0 4px 0; border-top: 1px solid ${THEME.border}; font-size: 18px; font-weight: 800; color: ${THEME.primary};">${formatPoishaAsTakaSymbol(invoice.totalAmount)}</td></tr>
    </table>

    ${ctaButton(`${FRONTEND_URL}/dashboard/student/payments`, "View Payments & Receipts →")}

    <p style="font-size: 12px; color: ${THEME.muted}; margin: 8px 0 0 0;">
      Show this invoice at check-in. The PDF is attached below for your records.
    </p>
  `;

  await transporter.sendMail({
    to: email,
    from: SENDER_EMAIL,
    subject: `Invoice ${invoice.invoiceNumber} — ${invoice.hostelName} | ${BRAND_NAME}`,
    text: `Payment confirmed for ${invoice.hostelName} (Room ${invoice.roomNumber}, Seat ${invoice.seatLabel}). Invoice ${invoice.invoiceNumber} is attached.`,
    html: getBaseEmailHtml(content),
    attachments: [
      {
        filename: `${invoice.invoiceNumber}.pdf`,
        content: pdfBuffer,
        contentType: "application/pdf",
      },
    ],
  });
}

export async function sendRefundEmail(
  email: string,
  details: {
    studentName: string;
    hostelName: string;
    amount: number;
    reason: string;
  },
) {
  const transporter = createTransport();
  const content = `
    <div style="display: inline-block; background: ${THEME.surface}; border: 1px solid ${THEME.border}; border-radius: 999px; padding: 5px 14px; margin-bottom: 16px;">
      <span style="color: ${THEME.primary}; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px;">Refund Issued</span>
    </div>

    <h1 style="font-size: 22px; font-weight: 800; color: ${THEME.heading}; margin: 0 0 10px 0;">Your payment has been refunded</h1>
    <p style="font-size: 15px; line-height: 1.6; color: ${THEME.body}; margin: 0 0 16px 0;">
      Hi ${details.studentName.split(" ")[0]}, a refund of <strong>${formatPoishaAsTakaSymbol(details.amount)}</strong> for <strong>${details.hostelName}</strong> has been initiated via Stripe. It usually appears within 5–10 business days.
    </p>
    <p style="font-size: 13px; color: ${THEME.muted}; margin: 0;">
      <strong>Reason:</strong> ${details.reason}
    </p>
  `;

  await transporter.sendMail({
    to: email,
    from: SENDER_EMAIL,
    subject: `Refund Issued — ${details.hostelName} | ${BRAND_NAME}`,
    html: getBaseEmailHtml(content),
  });
}

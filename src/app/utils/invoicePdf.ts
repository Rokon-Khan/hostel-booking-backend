import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { formatPoishaAsBdt } from "./moduleHelpers";

export interface InvoicePdfInput {
  invoiceNumber: string;
  status: string;
  issuedAt: Date;
  currency: string;
  subtotal: number;
  totalAmount: number;
  snapshot: {
    studentName: string;
    studentEmail: string;
    studentPhone?: string | null;
    hostelName: string;
    hostelAddress: string;
    roomNumber: string;
    floor?: number;
    isAc?: boolean;
    seatLabel: string;
    startDate: string;
    months: number;
    monthlyRent: number;
    totalAmount: number;
    stripeSessionId?: string;
    stripePaymentIntentId?: string | null;
  };
}

// Thikana Theme RGB (0..1)
const PRIMARY = rgb(0.102, 0.388, 0.322); // #1A6352
const HEADING = rgb(0.075, 0.149, 0.129); // #132621
const MUTED = rgb(0.322, 0.408, 0.384); // #526862
const CREAM = rgb(0.973, 0.965, 0.941); // #F8F6F0
const SURFACE = rgb(0.933, 0.953, 0.945); // #EEF3F1
const BORDER = rgb(0.835, 0.878, 0.863); // #D5E0DC
const SAFFRON = rgb(0.922, 0.702, 0.267); // #EBB344
const WHITE = rgb(1, 1, 1);

const sanitizeWinAnsi = (text: string) =>
  // Replace non-WinAnsi characters safely so pdf-lib StandardFonts never throws
  String(text ?? "").replace(/[^\x20-\x7E\xA0-\xFF]/g, "");

export async function generateInvoicePdf(
  input: InvoicePdfInput,
): Promise<Buffer> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595.28, 841.89]); // A4
  const { width, height } = page.getSize();

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // Page background subtle cream top band
  page.drawRectangle({
    x: 0,
    y: height - 130,
    width,
    height: 130,
    color: PRIMARY,
  });

  // Saffron accent stripe
  page.drawRectangle({
    x: 0,
    y: height - 135,
    width,
    height: 5,
    color: SAFFRON,
  });

  // Brand title
  page.drawText("THIKANA", {
    x: 48,
    y: height - 62,
    size: 28,
    font: fontBold,
    color: WHITE,
  });
  page.drawText("Verified Student Hostels & Seat Booking", {
    x: 48,
    y: height - 84,
    size: 11,
    font: fontRegular,
    color: rgb(0.87, 0.94, 0.92),
  });

  // Invoice header right
  page.drawText("PAYMENT INVOICE", {
    x: width - 190,
    y: height - 58,
    size: 13,
    font: fontBold,
    color: SAFFRON,
  });
  page.drawText(sanitizeWinAnsi(input.invoiceNumber), {
    x: width - 190,
    y: height - 78,
    size: 11,
    font: fontBold,
    color: WHITE,
  });
  const issuedStr = input.issuedAt.toISOString().slice(0, 10);
  page.drawText(`Issued: ${issuedStr}`, {
    x: width - 190,
    y: height - 96,
    size: 10,
    font: fontRegular,
    color: rgb(0.87, 0.94, 0.92),
  });

  // Status badge pill
  page.drawRectangle({
    x: width - 190,
    y: height - 120,
    width: 78,
    height: 18,
    color: WHITE,
  });
  page.drawText(sanitizeWinAnsi(input.status), {
    x: width - 180,
    y: height - 115,
    size: 9,
    font: fontBold,
    color: PRIMARY,
  });

  let y = height - 180;

  // Billed To & Property Details two columns
  page.drawText("BILLED TO", {
    x: 48,
    y,
    size: 9,
    font: fontBold,
    color: MUTED,
  });
  page.drawText("HOSTEL & SEAT", {
    x: 310,
    y,
    size: 9,
    font: fontBold,
    color: MUTED,
  });

  y -= 18;
  page.drawText(sanitizeWinAnsi(input.snapshot.studentName), {
    x: 48,
    y,
    size: 13,
    font: fontBold,
    color: HEADING,
  });
  page.drawText(sanitizeWinAnsi(input.snapshot.hostelName), {
    x: 310,
    y,
    size: 13,
    font: fontBold,
    color: HEADING,
  });

  y -= 16;
  page.drawText(sanitizeWinAnsi(input.snapshot.studentEmail), {
    x: 48,
    y,
    size: 10,
    font: fontRegular,
    color: MUTED,
  });
  page.drawText(sanitizeWinAnsi(input.snapshot.hostelAddress.slice(0, 48)), {
    x: 310,
    y,
    size: 10,
    font: fontRegular,
    color: MUTED,
  });

  y -= 15;
  if (input.snapshot.studentPhone) {
    page.drawText(sanitizeWinAnsi(input.snapshot.studentPhone), {
      x: 48,
      y,
      size: 10,
      font: fontRegular,
      color: MUTED,
    });
  }
  const roomMeta = `Room ${input.snapshot.roomNumber} · Seat ${input.snapshot.seatLabel}${
    input.snapshot.isAc ? " (AC)" : " (Fan)"
  }`;
  page.drawText(sanitizeWinAnsi(roomMeta.replace("·", "-")), {
    x: 310,
    y,
    size: 10,
    font: fontBold,
    color: PRIMARY,
  });

  y -= 42;

  // Table header
  const tableX = 48;
  const tableW = width - 96;
  page.drawRectangle({
    x: tableX,
    y: y - 8,
    width: tableW,
    height: 28,
    color: SURFACE,
    borderColor: BORDER,
    borderWidth: 1,
  });
  page.drawText("DESCRIPTION", {
    x: tableX + 14,
    y: y + 2,
    size: 9,
    font: fontBold,
    color: MUTED,
  });
  page.drawText("RATE / MO", {
    x: tableX + 290,
    y: y + 2,
    size: 9,
    font: fontBold,
    color: MUTED,
  });
  page.drawText("MONTHS", {
    x: tableX + 370,
    y: y + 2,
    size: 9,
    font: fontBold,
    color: MUTED,
  });
  page.drawText("AMOUNT", {
    x: tableX + 430,
    y: y + 2,
    size: 9,
    font: fontBold,
    color: MUTED,
  });

  y -= 40;
  page.drawText(
    sanitizeWinAnsi(
      `${input.snapshot.hostelName} - Room ${input.snapshot.roomNumber}, Seat ${input.snapshot.seatLabel}`,
    ).slice(0, 50),
    {
      x: tableX + 14,
      y,
      size: 10,
      font: fontBold,
      color: HEADING,
    },
  );
  page.drawText(formatPoishaAsBdt(input.snapshot.monthlyRent), {
    x: tableX + 290,
    y,
    size: 10,
    font: fontRegular,
    color: HEADING,
  });
  page.drawText(String(input.snapshot.months), {
    x: tableX + 385,
    y,
    size: 10,
    font: fontRegular,
    color: HEADING,
  });
  page.drawText(formatPoishaAsBdt(input.subtotal), {
    x: tableX + 422,
    y,
    size: 10,
    font: fontBold,
    color: HEADING,
  });

  y -= 16;
  page.drawText(`Move-in date: ${sanitizeWinAnsi(input.snapshot.startDate)}`, {
    x: tableX + 14,
    y,
    size: 9,
    font: fontRegular,
    color: MUTED,
  });

  y -= 24;
  page.drawLine({
    start: { x: tableX, y },
    end: { x: tableX + tableW, y },
    thickness: 1,
    color: BORDER,
  });

  // Totals box
  y -= 34;
  page.drawRectangle({
    x: tableX + 290,
    y: y - 16,
    width: tableW - 290,
    height: 46,
    color: CREAM,
    borderColor: PRIMARY,
    borderWidth: 1,
  });
  page.drawText("TOTAL PAID", {
    x: tableX + 306,
    y: y + 4,
    size: 10,
    font: fontBold,
    color: HEADING,
  });
  page.drawText(formatPoishaAsBdt(input.totalAmount), {
    x: tableX + 405,
    y: y + 2,
    size: 14,
    font: fontBold,
    color: PRIMARY,
  });

  // Payment reference section
  y -= 70;
  page.drawText("PAYMENT REFERENCE", {
    x: 48,
    y,
    size: 9,
    font: fontBold,
    color: MUTED,
  });
  y -= 16;
  if (input.snapshot.stripeSessionId) {
    page.drawText(
      `Stripe Session: ${sanitizeWinAnsi(input.snapshot.stripeSessionId)}`,
      { x: 48, y, size: 9, font: fontRegular, color: MUTED },
    );
    y -= 14;
  }
  if (input.snapshot.stripePaymentIntentId) {
    page.drawText(
      `Payment Intent: ${sanitizeWinAnsi(input.snapshot.stripePaymentIntentId)}`,
      { x: 48, y, size: 9, font: fontRegular, color: MUTED },
    );
    y -= 14;
  }
  page.drawText(`Currency: ${input.currency.toUpperCase()}`, {
    x: 48,
    y,
    size: 9,
    font: fontRegular,
    color: MUTED,
  });

  // Footer
  page.drawLine({
    start: { x: 48, y: 76 },
    end: { x: width - 48, y: 76 },
    thickness: 1,
    color: BORDER,
  });
  page.drawText(
    "This is a computer-generated invoice issued by Thikana Hostel Management. Please present this invoice during check-in.",
    { x: 48, y: 54, size: 8.5, font: fontRegular, color: MUTED },
  );
  page.drawText(`support@thikana.app  |  Generated ${new Date().toISOString().slice(0, 10)}`, {
    x: 48,
    y: 38,
    size: 8.5,
    font: fontRegular,
    color: MUTED,
  });

  const pdfBytes = await pdfDoc.save();
  return Buffer.from(pdfBytes);
}

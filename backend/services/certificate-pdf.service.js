import PDFDocument from "pdfkit";
import { PassThrough } from "node:stream";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ASSETS_DIR = path.resolve(__dirname, "../assets");

function assetOrNull(name) {
  const fullPath = path.join(ASSETS_DIR, name);
  return fs.existsSync(fullPath) ? fullPath : null;
}

export function generateCertificatePdf({
  studentName,
  programName,
  issuedDate,
  certificateNumber,
  verificationCode,
  organizationName = "EBMS Bootcamp",
  verificationBaseUrl = "https://ebms.example/verify",
  signerName = "Dejen Meto",
  signerTitle = "Founder & CEO",
}) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      layout: "landscape",
      margins: { top: 40, left: 60, right: 60, bottom: 40 },
    });

    const chunks = [];
    const stream = new PassThrough();
    stream.on("data", (chunk) => chunks.push(chunk));
    stream.on("end", () => resolve(Buffer.concat(chunks)));
    stream.on("error", reject);

    doc.pipe(stream);

    const pageWidth = 842;
    const pageHeight = 595;

    // ============ BACKGROUND ============
    // Off-white / cream background
    doc.rect(0, 0, pageWidth, pageHeight).fill("#faf7f0");

    // Outer gold border
    doc
      .lineWidth(3)
      .strokeColor("#b8935c")
      .rect(24, 24, pageWidth - 48, pageHeight - 48)
      .stroke();

    // Inner thin gold line
    doc
      .lineWidth(0.8)
      .strokeColor("#c9a86a")
      .rect(34, 34, pageWidth - 68, pageHeight - 68)
      .stroke();

    // Innermost decorative border
    doc
      .lineWidth(1.2)
      .strokeColor("#b8935c")
      .rect(44, 44, pageWidth - 88, pageHeight - 88)
      .stroke();

    // ============ LOGO ============
    const logoPath = assetOrNull("logo.png");
    if (logoPath) {
      // Logo at top center — adjust width to fit
      doc.image(logoPath, pageWidth / 2 - 80, 70, {
        width: 160,
        fit: [160, 60],
      });
    } else {
      // Fallback — text logo
      doc
        .fontSize(22)
        .fillColor("#0f172a")
        .font("Helvetica-Bold")
        .text(organizationName.toUpperCase(), 0, 75, {
          align: "center",
          width: pageWidth,
          characterSpacing: 4,
        });
    }

    // ============ TITLE ============
    doc
      .fontSize(38)
      .fillColor("#0f172a")
      .font("Times-Bold")
      .text("Certificate of Completion", 0, 145, {
        align: "center",
        width: pageWidth,
      });

    // ============ "This is to certify that" ============
    doc
      .fontSize(13)
      .fillColor("#64748b")
      .font("Helvetica")
      .text("This is to certify that", 0, 215, {
        align: "center",
        width: pageWidth,
      });

    // ============ STUDENT NAME (signature-style) ============
    doc
      .fontSize(36)
      .fillColor("#b8935c")
      .font("Times-Italic")
      .text(studentName, 0, 240, {
        align: "center",
        width: pageWidth,
      });

    // Underline under student name
    const nameWidth = doc.widthOfString(studentName);
    const nameX = (pageWidth - nameWidth) / 2;
    doc
      .moveTo(nameX - 40, 290)
      .lineTo(nameX + nameWidth + 40, 290)
      .lineWidth(0.8)
      .strokeColor("#b8935c")
      .stroke();

    // ============ "has successfully completed the" ============
    doc
      .fontSize(13)
      .fillColor("#64748b")
      .font("Helvetica")
      .text("has successfully completed the", 0, 312, {
        align: "center",
        width: pageWidth,
      });

    // ============ PROGRAM NAME ============
    doc
      .fontSize(22)
      .fillColor("#0f172a")
      .font("Times-Bold")
      .text(`"${programName}" Program`, 0, 340, {
        align: "center",
        width: pageWidth,
      });

    // ============ "offered by" ============
    doc
      .fontSize(13)
      .fillColor("#64748b")
      .font("Helvetica")
      .text(`offered by ${organizationName}`, 0, 378, {
        align: "center",
        width: pageWidth,
      });

    // ============ SEAL (center) ============
    const sealPath = assetOrNull("seal.png");
    if (sealPath) {
      doc.image(sealPath, pageWidth / 2 - 45, 425, {
        width: 90,
        fit: [90, 90],
      });
    } else {
      // Fallback — draw a simple gold seal circle
      const sealCx = pageWidth / 2;
      const sealCy = 470;
      const sealRadius = 42;

      // Outer ring
      doc
        .circle(sealCx, sealCy, sealRadius)
        .lineWidth(3)
        .strokeColor("#b8935c")
        .stroke();

      // Inner circle
      doc
        .circle(sealCx, sealCy, sealRadius - 8)
        .lineWidth(1)
        .strokeColor("#b8935c")
        .stroke();

      // Star in center
      doc
        .fontSize(24)
        .fillColor("#b8935c")
        .font("Helvetica-Bold")
        .text("★", sealCx - 12, sealCy - 14, { width: 24, align: "center" });
    }

    // ============ DATE (bottom-left) ============
    const issueDateFormatted = new Date(issuedDate)
      .toLocaleDateString("en-US", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      })
      .replace(/\//g, ".");

    doc
      .fontSize(16)
      .fillColor("#0f172a")
      .font("Times-Italic")
      .text(issueDateFormatted, 110, 495, {
        width: 180,
        align: "center",
      });

    // Date line
    doc
      .moveTo(110, 520)
      .lineTo(290, 520)
      .lineWidth(0.8)
      .strokeColor("#0f172a")
      .stroke();

    // Date label
    doc
      .fontSize(12)
      .fillColor("#0f172a")
      .font("Helvetica")
      .text("Date", 110, 527, { width: 180, align: "center" });

    // ============ SIGNATURE (bottom-right) ============
    const signaturePath = assetOrNull("signature.png");
    if (signaturePath) {
      doc.image(signaturePath, pageWidth - 300, 470, {
        width: 180,
        fit: [180, 60],
      });
    } else {
      // Fallback — italic name
      doc
        .fontSize(20)
        .fillColor("#0f172a")
        .font("Times-Italic")
        .text(signerName, pageWidth - 300, 475, {
          width: 180,
          align: "center",
        });
    }

    // Signature line
    doc
      .moveTo(pageWidth - 300, 520)
      .lineTo(pageWidth - 120, 520)
      .lineWidth(0.8)
      .strokeColor("#0f172a")
      .stroke();

    // Signer name (under signature line)
    doc
      .fontSize(12)
      .fillColor("#0f172a")
      .font("Helvetica-Bold")
      .text(signerName.toUpperCase(), pageWidth - 300, 527, {
        width: 180,
        align: "center",
      });

    // Signer title
    doc
      .fontSize(10)
      .fillColor("#0f172a")
      .font("Helvetica")
      .text(signerTitle, pageWidth - 300, 542, {
        width: 180,
        align: "center",
      });

    // ============ HIDDEN FOOTER (for backend tracking only) ============
    // Do NOT display verify URL or code on the certificate — kept for backend only
    // If you need them for auditing, they're already in the database

    doc.end();
  });
}

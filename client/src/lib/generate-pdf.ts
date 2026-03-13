import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { Proposal, LineItem } from "@shared/schema";

interface Totals {
  subtotal: number;
  marginAmount: number;
  afterMargin: number;
  discountAmount: number;
  afterDiscount: number;
  vat: number;
  total: number;
}

const fmtAED = (n: number) =>
  n.toLocaleString("en-AE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export async function generatePdf(
  proposal: Proposal,
  items: LineItem[],
  totals: Totals
) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 20;
  let y = 20;

  // Title / Logo area
  doc.setFontSize(18);
  doc.setTextColor(155, 255, 51); // VRS green
  doc.text("Virus ", margin, y);
  const virusWidth = doc.getTextWidth("Virus ");
  doc.setTextColor(0, 0, 0);
  doc.text("Rescuers", margin + virusWidth, y);

  doc.setFontSize(8);
  doc.setTextColor(120, 120, 120);
  doc.text("IT Solutions & Cybersecurity", margin, y + 5);

  // Proposal details on right
  doc.setFontSize(10);
  doc.setTextColor(0, 0, 0);
  doc.text(`Proposal No.: ${proposal.proposalNo}`, pageWidth - margin, y, { align: "right" });
  doc.text(`Date: ${proposal.proposalDate}`, pageWidth - margin, y + 5, { align: "right" });
  doc.text(`Validity: ${proposal.proposalValidity}`, pageWidth - margin, y + 10, { align: "right" });

  y += 20;
  doc.setDrawColor(200, 200, 200);
  doc.line(margin, y, pageWidth - margin, y);
  y += 8;

  // Client info
  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.text(`"${proposal.clientCompany}"`, margin, y);
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.text(`"${proposal.clientLocation}"`, margin, y);
  y += 8;

  doc.setFont("helvetica", "bold");
  doc.text(`Dear ${proposal.clientName || proposal.contactPerson}`, margin, y);
  y += 7;

  doc.setFont("helvetica", "bold");
  doc.text(`Subject: ${proposal.subject}`, margin, y);
  y += 7;

  // Body paragraphs
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  const bodyText = `This is in response to your requirement for the Commercial Proposal for ${proposal.subject}. We are herewith submitting our proposal for the same.`;
  const lines = doc.splitTextToSize(bodyText, pageWidth - 2 * margin);
  doc.text(lines, margin, y);
  y += lines.length * 4 + 3;

  const body2 = "Experienced business professionals like you appreciate the value of responsiveness and customer satisfaction. We realize companies and decision-makers like you are aware that it's not just the first-time initial setup, but it's more about ongoing support and services and Virus Rescuers is a choice for accountability, dependability & customer ownership.";
  const lines2 = doc.splitTextToSize(body2, pageWidth - 2 * margin);
  doc.text(lines2, margin, y);
  y += lines2.length * 4 + 3;

  const body3 = "Any suggestions or requests to help us serve you better will be given top priority and will be delivered without compromising our standards. We look forward to hearing from you soon.";
  const lines3 = doc.splitTextToSize(body3, pageWidth - 2 * margin);
  doc.text(lines3, margin, y);
  y += lines3.length * 4 + 6;

  // Signature
  doc.setFontSize(10);
  doc.text("Thank you & Regards,", margin, y); y += 5;
  doc.text("For Virus Rescuers", margin, y); y += 5;
  doc.text("Mr. Kiran Prasad K", margin, y); y += 5;
  doc.text("050-8546988 | kiran@vrs.ae", margin, y);

  // Page 2 - BOQ
  doc.addPage();
  y = 20;

  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("Quote – Product Description & Professional Service", margin, y);
  y += 10;

  // BOQ Table
  const tableBody: any[][] = [];

  items.forEach((item) => {
    tableBody.push([
      item.isAdditional ? "+" : String(item.slNo),
      item.details ? `${item.description}\n${item.details}` : item.description,
      String(item.quantity),
      fmtAED(item.unitPriceAED),
      fmtAED(item.totalCostAED),
    ]);
  });

  // Discount row
  if (proposal.applyDiscount && proposal.discountPercent > 0) {
    tableBody.push([
      "",
      `Discount Applied (${proposal.discountPercent}%)`,
      "",
      "",
      `- ${fmtAED(totals.discountAmount)}`,
    ]);
  }

  // Summary rows
  tableBody.push(["", "Sub TOTAL", "", "", fmtAED(totals.afterDiscount)]);
  tableBody.push(["", "VAT 5%", "", "", fmtAED(totals.vat)]);
  tableBody.push(["", "TOTAL", "", "", fmtAED(totals.total)]);

  autoTable(doc, {
    startY: y,
    head: [["Sl.#", "Product Description", "Units", "Unit Price (AED)", "Total Cost (AED)"]],
    body: tableBody,
    theme: "grid",
    headStyles: {
      fillColor: [34, 85, 34],
      textColor: 255,
      fontStyle: "bold",
      fontSize: 9,
    },
    bodyStyles: { fontSize: 8.5 },
    columnStyles: {
      0: { cellWidth: 12, halign: "center" },
      1: { cellWidth: 80 },
      2: { cellWidth: 18, halign: "center" },
      3: { cellWidth: 30, halign: "right" },
      4: { cellWidth: 30, halign: "right" },
    },
    margin: { left: margin, right: margin },
    didParseCell: (data: any) => {
      const rowIdx = data.row.index;
      const totalRows = tableBody.length;
      // Style summary rows (last 3 or 4)
      const summaryStart = totalRows - 3;
      if (rowIdx >= summaryStart) {
        data.cell.styles.fontStyle = "bold";
      }
      if (rowIdx === totalRows - 1) {
        data.cell.styles.fillColor = [240, 255, 240];
        data.cell.styles.fontStyle = "bold";
      }
    },
  });

  y = (doc as any).lastAutoTable.finalY + 8;

  // Margin note
  if (proposal.marginPercent > 0) {
    doc.setFontSize(8);
    doc.setFont("helvetica", "italic");
    doc.text(`Note: Margin of ${proposal.marginPercent}% (AED ${fmtAED(totals.marginAmount)}) has been included in the pricing.`, margin, y);
    y += 8;
  }

  // Payment Terms
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("PAYMENT TERMS CONDITIONS (Default)", margin, y);
  y += 2;
  doc.setDrawColor(0);
  doc.line(margin, y, margin + doc.getTextWidth("PAYMENT TERMS CONDITIONS (Default)"), y);
  y += 7;

  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.text("Payment Term:", margin, y);
  doc.setFont("helvetica", "normal");
  doc.text(proposal.paymentTerm, margin + 40, y);
  y += 5;

  doc.setFont("helvetica", "bold");
  doc.text("Delivery - SLA:", margin, y);
  doc.setFont("helvetica", "normal");
  doc.text(proposal.deliverySLA, margin + 40, y);
  y += 5;

  doc.setFont("helvetica", "bold");
  doc.text("Proposal Validity:", margin, y);
  doc.setFont("helvetica", "normal");
  doc.text(proposal.proposalValidity, margin + 40, y);
  y += 12;

  // Contact Info
  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(105, 155, 0);
  doc.text("Our Contact Information", margin, y);
  y += 7;

  doc.setTextColor(0);
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.text("Virus Rescuers", margin, y); y += 5;
  doc.setFont("helvetica", "normal");
  doc.text("Al Nasr Plaza Building, Office # 315", margin, y); y += 4;
  doc.text("P.O. Box 119645", margin, y); y += 4;
  doc.text("Dubai, United Arab Emirates. Tel: +971-4-3348486", margin, y); y += 4;
  doc.text("Fax: +971-4-331176", margin, y); y += 4;
  doc.text("Email: info@virusrescuers.com", margin, y); y += 4;
  doc.text("Web: www.virusrescuers.com", margin, y); y += 10;

  // Final signature
  doc.setFontSize(10);
  doc.text("Thank you & Regards,", margin, y); y += 5;
  doc.setFont("helvetica", "bold");
  doc.text("For Virus Rescuers", margin, y); y += 5;
  doc.setFont("helvetica", "normal");
  doc.text("Mr. Kiran Prasad K", margin, y); y += 5;
  doc.text("050-8546988 | kiran@vrs.ae", margin, y);

  // Download
  doc.save(
    `${proposal.proposalNo.replace(/\//g, "-")}_${proposal.clientCompany.replace(/\s+/g, "_")}.pdf`
  );
}

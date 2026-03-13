import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  WidthType,
  AlignmentType,
  BorderStyle,
  HeadingLevel,
  UnderlineType,
  ShadingType,
  TableLayoutType,
} from "docx";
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

function headerCell(text: string): TableCell {
  return new TableCell({
    children: [
      new Paragraph({
        children: [new TextRun({ text, bold: true, size: 20, font: "Calibri" })],
        alignment: AlignmentType.CENTER,
      }),
    ],
    shading: { type: ShadingType.SOLID, color: "D9E2F3", fill: "D9E2F3" },
  });
}

function cell(text: string, opts?: { bold?: boolean; align?: (typeof AlignmentType)[keyof typeof AlignmentType]; color?: string }): TableCell {
  return new TableCell({
    children: [
      new Paragraph({
        children: [
          new TextRun({
            text,
            bold: opts?.bold,
            size: 20,
            font: "Calibri",
            color: opts?.color,
          }),
        ],
        alignment: opts?.align || AlignmentType.LEFT,
      }),
    ],
  });
}

export async function generateDocx(
  proposal: Proposal,
  items: LineItem[],
  totals: Totals
) {
  const rows: TableRow[] = [];

  // Header row
  rows.push(
    new TableRow({
      children: [
        headerCell("Sl.#"),
        headerCell("Product Description"),
        headerCell("No of Units"),
        headerCell("Unit Price (AED)"),
        headerCell("Total Cost (AED)"),
      ],
    })
  );

  // Line items
  items.forEach((item) => {
    const desc = item.details
      ? `${item.description}\n${item.details}`
      : item.description;
    rows.push(
      new TableRow({
        children: [
          cell(item.isAdditional ? "+" : String(item.slNo), { align: AlignmentType.CENTER }),
          cell(desc),
          cell(String(item.quantity), { align: AlignmentType.CENTER }),
          cell(fmtAED(item.unitPriceAED), { align: AlignmentType.RIGHT }),
          cell(fmtAED(item.totalCostAED), { align: AlignmentType.RIGHT }),
        ],
      })
    );
  });

  // Discount row
  if (proposal.applyDiscount && proposal.discountPercent > 0) {
    rows.push(
      new TableRow({
        children: [
          cell(""),
          cell(`Discount Applied (${proposal.discountPercent}%)`, { bold: true, color: "2E7D32" }),
          cell(""),
          cell(""),
          cell(`- ${fmtAED(totals.discountAmount)}`, { align: AlignmentType.RIGHT, color: "2E7D32" }),
        ],
      })
    );
  }

  // Subtotal
  rows.push(
    new TableRow({
      children: [
        cell(""),
        cell("Sub TOTAL", { bold: true }),
        cell("Sub TOTAL", { bold: true }),
        cell("Sub TOTAL", { bold: true }),
        cell(fmtAED(totals.afterDiscount), { bold: true, align: AlignmentType.RIGHT }),
      ],
    })
  );

  // VAT
  rows.push(
    new TableRow({
      children: [
        cell(""),
        cell("VAT 5%", { bold: true }),
        cell("VAT 5%", { bold: true }),
        cell("VAT 5%", { bold: true }),
        cell(fmtAED(totals.vat), { bold: true, align: AlignmentType.RIGHT }),
      ],
    })
  );

  // Total
  rows.push(
    new TableRow({
      children: [
        cell(""),
        cell("TOTAL", { bold: true }),
        cell("TOTAL", { bold: true }),
        cell("TOTAL", { bold: true }),
        cell(fmtAED(totals.total), { bold: true, align: AlignmentType.RIGHT }),
      ],
    })
  );

  const boqTable = new Table({
    rows,
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
  });

  const doc = new Document({
    sections: [
      {
        children: [
          // Proposal header
          new Paragraph({
            children: [
              new TextRun({ text: `Proposal No.: ${proposal.proposalNo}`, bold: true, size: 24, font: "Calibri" }),
            ],
          }),
          new Paragraph({
            children: [
              new TextRun({ text: `Proposal Date: ${proposal.proposalDate}`, bold: true, size: 24, font: "Calibri" }),
            ],
          }),
          new Paragraph({
            children: [
              new TextRun({ text: `Proposal Validity: ${proposal.proposalValidity}`, bold: true, size: 24, font: "Calibri" }),
            ],
          }),
          new Paragraph({ children: [] }),

          // Client
          new Paragraph({
            children: [
              new TextRun({ text: `"${proposal.clientCompany}"`, bold: true, size: 24, font: "Calibri" }),
            ],
          }),
          new Paragraph({
            children: [
              new TextRun({ text: `"${proposal.clientLocation}"`, size: 24, font: "Calibri" }),
            ],
          }),
          new Paragraph({ children: [] }),

          // Salutation
          new Paragraph({
            children: [
              new TextRun({ text: `Dear ${proposal.clientName || proposal.contactPerson}`, bold: true, size: 24, font: "Calibri" }),
            ],
          }),
          new Paragraph({ children: [] }),

          // Subject
          new Paragraph({
            children: [
              new TextRun({ text: `Subject: ${proposal.subject}`, bold: true, size: 24, font: "Calibri" }),
            ],
          }),
          new Paragraph({ children: [] }),

          // Body text
          new Paragraph({
            children: [
              new TextRun({
                text: `This is in response to your requirement for the Commercial Proposal for ${proposal.subject}. We are herewith submitting our proposal for the same.`,
                size: 24,
                font: "Calibri",
              }),
            ],
          }),
          new Paragraph({ children: [] }),
          new Paragraph({
            children: [
              new TextRun({
                text: "Experienced business professionals like you appreciate the value of responsiveness and customer satisfaction. We realize companies and decision-makers like you are aware that it's not just the first-time initial setup, but it's more about ongoing support and services and Virus Rescuers is a choice for accountability, dependability & customer ownership. Companies like you want to have peace of mind and would like to give priority to other business-related things.",
                size: 24,
                font: "Calibri",
              }),
            ],
          }),
          new Paragraph({ children: [] }),
          new Paragraph({
            children: [
              new TextRun({
                text: "Keeping these issues in mind we understand the responsibilities. Virus Rescuers would fulfill the criteria of exceptional service along with other long-term operational advantages.",
                size: 24,
                font: "Calibri",
              }),
            ],
          }),
          new Paragraph({ children: [] }),
          new Paragraph({
            children: [
              new TextRun({
                text: "Any suggestions or requests to help us serve you better will be given top priority and will be delivered without compromising our standards. We look forward to hearing from you soon.",
                size: 24,
                font: "Calibri",
              }),
            ],
          }),
          new Paragraph({ children: [] }),

          // Signature
          new Paragraph({
            children: [new TextRun({ text: "Thank you & Regards,", size: 24, font: "Calibri" })],
          }),
          new Paragraph({
            children: [
              new TextRun({ text: "For ", size: 24, font: "Calibri" }),
              new TextRun({ text: "Virus ", bold: true, size: 24, font: "Calibri", color: "9BFF33" }),
              new TextRun({ text: "Rescuers", bold: true, size: 24, font: "Calibri" }),
            ],
          }),
          new Paragraph({
            children: [new TextRun({ text: "Mr. Kiran Prasad K", size: 24, font: "Calibri" })],
          }),
          new Paragraph({
            children: [new TextRun({ text: "050-8546988", size: 24, font: "Calibri" })],
          }),
          new Paragraph({
            children: [new TextRun({ text: "kiran@vrs.ae", size: 24, font: "Calibri" })],
          }),

          // Page break before BOQ
          new Paragraph({ children: [], pageBreakBefore: true }),

          // BOQ section title
          new Paragraph({
            children: [
              new TextRun({ text: "Quote – Product Description & Professional Service", bold: true, size: 24, font: "Calibri" }),
            ],
          }),
          new Paragraph({ children: [] }),

          boqTable,

          new Paragraph({ children: [] }),

          // Margin note
          ...(proposal.marginPercent > 0
            ? [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: `Note: Margin of ${proposal.marginPercent}% (AED ${fmtAED(totals.marginAmount)}) has been included in the pricing.`,
                      size: 18,
                      font: "Calibri",
                      italics: true,
                    }),
                  ],
                }),
                new Paragraph({ children: [] }),
              ]
            : []),

          // Payment Terms
          new Paragraph({
            children: [
              new TextRun({
                text: "PAYMENT TERMS CONDITIONS (Default)",
                bold: true,
                underline: { type: UnderlineType.SINGLE },
                size: 24,
                font: "Calibri",
              }),
            ],
          }),
          new Paragraph({ children: [] }),
          new Paragraph({
            children: [
              new TextRun({ text: "Payment Term\t\t", bold: true, size: 24, font: "Calibri" }),
              new TextRun({ text: proposal.paymentTerm, size: 24, font: "Calibri" }),
            ],
          }),
          new Paragraph({
            children: [
              new TextRun({ text: "Delivery - SLA\t\t", bold: true, size: 24, font: "Calibri" }),
              new TextRun({ text: proposal.deliverySLA, size: 24, font: "Calibri" }),
            ],
          }),
          new Paragraph({
            children: [
              new TextRun({ text: "Proposal Validity\t", bold: true, size: 24, font: "Calibri" }),
              new TextRun({ text: proposal.proposalValidity, size: 24, font: "Calibri" }),
            ],
          }),

          new Paragraph({ children: [] }),
          new Paragraph({ children: [] }),

          // Contact Info
          new Paragraph({
            children: [
              new TextRun({ text: "Our Contact Information", size: 24, font: "Calibri", color: "699B00" }),
            ],
          }),
          new Paragraph({ children: [] }),
          new Paragraph({
            children: [
              new TextRun({ text: "Virus ", bold: true, size: 24, font: "Calibri", color: "9BFF33" }),
              new TextRun({ text: "Rescuers", bold: true, size: 24, font: "Calibri" }),
            ],
          }),
          new Paragraph({
            children: [new TextRun({ text: "Al Nasr Plaza Building, Office # 315", size: 24, font: "Calibri" })],
          }),
          new Paragraph({
            children: [new TextRun({ text: "P.O. Box 119645", size: 24, font: "Calibri" })],
          }),
          new Paragraph({
            children: [new TextRun({ text: "Dubai, United Arab Emirates. Tel: +971-4-3348486", size: 24, font: "Calibri" })],
          }),
          new Paragraph({
            children: [new TextRun({ text: "Fax: +971-4-331176", size: 24, font: "Calibri" })],
          }),
          new Paragraph({
            children: [new TextRun({ text: "Email: info@virusrescuers.com", size: 24, font: "Calibri" })],
          }),
          new Paragraph({
            children: [new TextRun({ text: "Web: www.virusrescuers.com", size: 24, font: "Calibri" })],
          }),

          new Paragraph({ children: [] }),
          new Paragraph({ children: [] }),

          // Final signature
          new Paragraph({
            children: [new TextRun({ text: "Thank you & Regards,", size: 24, font: "Calibri" })],
          }),
          new Paragraph({
            children: [
              new TextRun({ text: "For ", size: 24, font: "Calibri" }),
              new TextRun({ text: "Virus ", bold: true, size: 24, font: "Calibri", color: "9BFF33" }),
              new TextRun({ text: "Rescuers", bold: true, size: 24, font: "Calibri" }),
            ],
          }),
          new Paragraph({
            children: [new TextRun({ text: "Mr. Kiran Prasad K", size: 24, font: "Calibri" })],
          }),
          new Paragraph({
            children: [new TextRun({ text: "050-8546988", size: 24, font: "Calibri" })],
          }),
          new Paragraph({
            children: [new TextRun({ text: "kiran@vrs.ae", size: 24, font: "Calibri" })],
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${proposal.proposalNo.replace(/\//g, "-")}_${proposal.clientCompany.replace(/\s+/g, "_")}.docx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

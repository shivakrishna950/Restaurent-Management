import PDFDocument from "pdfkit";
import { notFound } from "../../lib/errors.js";
import { prisma } from "../../lib/prisma.js";

export async function loadInvoice(invoiceId: number) {
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { order: { include: { restaurant: true, items: { orderBy: { id: "asc" } } } } },
  });
  if (!invoice) throw notFound("Invoice");
  return invoice;
}

export const invoiceNumber = (id: number) => `INV-${String(id).padStart(6, "0")}`;

// The PDF is built from the database whenever needed, so no files are stored.
export function renderInvoicePdf(invoice: Awaited<ReturnType<typeof loadInvoice>>): Promise<Buffer> {
  const doc = new PDFDocument({ size: "A4", margin: 50 });
  const chunks: Buffer[] = [];
  doc.on("data", (chunk: Buffer) => chunks.push(chunk));
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  const { order } = invoice;
  // PDFKit's built-in fonts have no rupee sign.
  const money = (value: { toString(): string }) => `Rs. ${Number(value.toString()).toFixed(2)}`;

  doc.fontSize(20).text(order.restaurant.name);
  doc.fontSize(10).text(order.restaurant.address).moveDown();
  doc.fontSize(14).text(`Invoice ${invoiceNumber(invoice.id)}`);
  doc
    .fontSize(10)
    .text(`Date: ${invoice.createdAt.toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`)
    .text(`Table: ${order.tableNumber}`)
    .text(`Customer: ${invoice.customerName ?? invoice.customerEmail}`)
    .moveDown();

  const row = (name: string, qty: string, price: string, amount: string) => {
    if (doc.y > 740) doc.addPage();
    const y = doc.y;
    // Long item names wrap; blank cells must still take up one line.
    const height = Math.max(doc.heightOfString(name, { width: 240 }), doc.currentLineHeight());
    doc.text(name, 50, y, { width: 240 });
    doc.text(qty, 300, y, { width: 40, align: "right" });
    doc.text(price, 350, y, { width: 90, align: "right" });
    doc.text(amount, 450, y, { width: 95, align: "right" });
    doc.x = 50;
    doc.y = y + height + 4;
  };

  doc.font("Helvetica-Bold");
  row("Item", "Qty", "Price", "Amount");
  doc.font("Helvetica");
  for (const item of order.items.filter((i) => i.status !== "CANCELLED")) {
    row(item.name, String(item.quantity), money(item.unitPrice), money(item.unitPrice.mul(item.quantity)));
  }
  doc.moveDown();
  row("", "", "Subtotal", money(invoice.subtotal));
  row("", "", `GST ${Number(invoice.taxRate)}%`, money(invoice.tax));
  doc.font("Helvetica-Bold");
  row("", "", "Total", money(invoice.total));
  doc.font("Helvetica").moveDown(2).text("Thank you for dining with us.", 50, doc.y, { align: "center" });

  doc.end();
  return done;
}

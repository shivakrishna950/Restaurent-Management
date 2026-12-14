import nodemailer from "nodemailer";
import { env } from "../config/env.js";
import { prisma } from "../lib/prisma.js";
import { invoiceNumber, loadInvoice, renderInvoicePdf } from "../modules/billing/invoice.pdf.js";

const transport = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: env.SMTP_PORT === 465,
  ...(env.SMTP_USER && { auth: { user: env.SMTP_USER, pass: env.SMTP_PASS ?? "" } }),
});

export async function sendInvoiceEmail(invoiceId: number) {
  const invoice = await loadInvoice(invoiceId);
  if (invoice.emailStatus === "SENT") return; // a retried job must not email twice

  const number = invoiceNumber(invoice.id);
  const restaurant = invoice.order.restaurant.name;
  await transport.sendMail({
    from: env.MAIL_FROM,
    to: invoice.customerEmail,
    subject: `Your invoice ${number} from ${restaurant}`,
    text: `Thank you for visiting ${restaurant}. Your invoice is attached.`,
    attachments: [{ filename: `${number}.pdf`, content: await renderInvoicePdf(invoice) }],
  });

  await prisma.invoice.update({
    where: { id: invoiceId },
    data: { emailStatus: "SENT", sentAt: new Date(), lastError: null },
  });
}

import { SEND_INVOICE } from "../../jobs/events.js";
import { conflict, notFound } from "../../lib/errors.js";
import { calculateBill } from "../../lib/money.js";
import { prisma } from "../../lib/prisma.js";
import { changeOrder, getOrder } from "../orders/order.service.js";
import type { BillInput } from "./billing.schema.js";
import { invoiceNumber, loadInvoice, renderInvoicePdf } from "./invoice.pdf.js";

export async function billOrder(restaurantId: number, orderId: number, customer: BillInput) {
  const { order } = await changeOrder(restaurantId, orderId, async (tx, current) => {
    const billable = current.items.filter((i) => i.status !== "CANCELLED");
    if (!billable.length) throw conflict("There is nothing to bill");
    if (billable.some((i) => i.status !== "SERVED")) throw conflict("Serve every item before billing");

    const restaurant = await tx.restaurant.findUniqueOrThrow({ where: { id: restaurantId } });
    const taxRate = Number(restaurant.taxRatePercent);
    const invoice = await tx.invoice.create({
      data: {
        orderId,
        customerEmail: customer.customerEmail,
        customerName: customer.customerName || null,
        taxRate,
        ...calculateBill(billable, taxRate),
      },
    });
    await tx.order.update({ where: { id: orderId }, data: { status: "BILLED" } });
    // Saved in the same transaction: a billed order can never lose its email job.
    await tx.outboxEvent.create({ data: { type: SEND_INVOICE, payload: { invoiceId: invoice.id } } });
  });
  return order;
}

async function invoiceFor(restaurantId: number, orderId: number) {
  const { invoice } = await getOrder(restaurantId, orderId);
  if (!invoice) throw notFound("Invoice");
  return invoice;
}

export async function invoicePdf(restaurantId: number, orderId: number) {
  const { id } = await invoiceFor(restaurantId, orderId);
  return {
    filename: `${invoiceNumber(id)}.pdf`,
    content: await renderInvoicePdf(await loadInvoice(id)),
  };
}

export async function resendInvoice(restaurantId: number, orderId: number) {
  const { id } = await invoiceFor(restaurantId, orderId);
  await prisma.$transaction(async (tx) => {
    // Only one request can flip the status back, so double clicks send once.
    const { count } = await tx.invoice.updateMany({
      where: { id, emailStatus: { not: "PENDING" } },
      data: { emailStatus: "PENDING", lastError: null },
    });
    if (!count) throw conflict("This invoice is already waiting to be sent");
    await tx.outboxEvent.create({ data: { type: SEND_INVOICE, payload: { invoiceId: id } } });
  });
}

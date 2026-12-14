import { Router } from "express";
import { z } from "zod";
import { conflict, notFound } from "../../lib/errors.js";
import { param } from "../../lib/http.js";
import { calculateBill } from "../../lib/money.js";
import { prisma } from "../../lib/prisma.js";
import { requireRole } from "../../middleware/auth.js";
import { changeOrder, getOrder } from "../orders/order.service.js";
import { emailSchema } from "../auth/auth.routes.js";
import { invoiceNumber, loadInvoice, renderInvoicePdf } from "./invoice.pdf.js";

export const SEND_INVOICE = "invoice.send";

// Mounted at /restaurants/:restaurantId/orders/:orderId
export const billingRouter = Router({ mergeParams: true });
billingRouter.use(requireRole("WAITER", "MANAGER"));

billingRouter.post("/bill", requireRole("WAITER"), async (req, res) => {
  const restaurantId = param(req, "restaurantId");
  const orderId = param(req, "orderId");
  const body = z
    .object({ customerEmail: emailSchema, customerName: z.string().trim().max(100).optional() })
    .parse(req.body);

  const { order } = await changeOrder(restaurantId, orderId, async (tx, current) => {
    const billable = current.items.filter((i) => i.status !== "CANCELLED");
    if (!billable.length) throw conflict("There is nothing to bill");
    if (billable.some((i) => i.status !== "SERVED")) throw conflict("Serve every item before billing");

    const restaurant = await tx.restaurant.findUniqueOrThrow({ where: { id: restaurantId } });
    const taxRate = Number(restaurant.taxRatePercent);
    const invoice = await tx.invoice.create({
      data: {
        orderId,
        customerEmail: body.customerEmail,
        customerName: body.customerName || null,
        taxRate,
        ...calculateBill(billable, taxRate),
      },
    });
    await tx.order.update({ where: { id: orderId }, data: { status: "BILLED" } });
    // Saved in the same transaction: a billed order can never lose its email job.
    await tx.outboxEvent.create({ data: { type: SEND_INVOICE, payload: { invoiceId: invoice.id } } });
  });
  res.status(201).json(order);
});

async function invoiceFor(restaurantId: number, orderId: number) {
  const { invoice } = await getOrder(restaurantId, orderId);
  if (!invoice) throw notFound("Invoice");
  return invoice;
}

billingRouter.get("/invoice.pdf", async (req, res) => {
  const { id } = await invoiceFor(param(req, "restaurantId"), param(req, "orderId"));
  const pdf = await renderInvoicePdf(await loadInvoice(id));
  res.type("application/pdf").attachment(`${invoiceNumber(id)}.pdf`).send(pdf);
});

billingRouter.post("/invoice/resend", async (req, res) => {
  const { id } = await invoiceFor(param(req, "restaurantId"), param(req, "orderId"));
  await prisma.$transaction(async (tx) => {
    // Only one request can flip the status back, so double clicks send once.
    const { count } = await tx.invoice.updateMany({
      where: { id, emailStatus: { not: "PENDING" } },
      data: { emailStatus: "PENDING", lastError: null },
    });
    if (!count) throw conflict("This invoice is already waiting to be sent");
    await tx.outboxEvent.create({ data: { type: SEND_INVOICE, payload: { invoiceId: id } } });
  });
  res.status(202).json({ message: "Invoice queued" });
});

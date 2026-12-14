import type { Request, Response } from "express";
import { param } from "../../lib/http.js";
import { billSchema } from "./billing.schema.js";
import * as billing from "./billing.service.js";

const ids = (req: Request) => [param(req, "restaurantId"), param(req, "orderId")] as const;

export async function bill(req: Request, res: Response) {
  res.status(201).json(await billing.billOrder(...ids(req), billSchema.parse(req.body)));
}

export async function downloadPdf(req: Request, res: Response) {
  const { filename, content } = await billing.invoicePdf(...ids(req));
  res.type("application/pdf").attachment(filename).send(content);
}

export async function resend(req: Request, res: Response) {
  await billing.resendInvoice(...ids(req));
  res.status(202).json({ message: "Invoice queued" });
}

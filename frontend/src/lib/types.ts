export type Role = "MANAGER" | "WAITER" | "CHEF";
export type ItemStatus = "PENDING" | "PREPARING" | "READY" | "SERVED" | "CANCELLED";
export type OrderStatus = "OPEN" | "BILLED" | "CANCELLED";

export type User = { id: number; name: string; email: string; role: Role; restaurantId: number | null };
export type Restaurant = { id: number; name: string; address: string; taxRatePercent: string };
export type Category = { id: number; name: string };
export type MenuItem = {
  id: number;
  categoryId: number | null;
  name: string;
  description: string | null;
  price: string;
  available: boolean;
};
export type Menu = { categories: Category[]; items: MenuItem[] };
export type OrderItem = {
  id: number;
  name: string;
  unitPrice: string;
  quantity: number;
  note: string | null;
  status: ItemStatus;
};
export type Invoice = {
  total: string;
  customerEmail: string;
  emailStatus: "PENDING" | "SENT" | "FAILED";
};
export type Order = {
  id: number;
  tableNumber: number;
  status: OrderStatus;
  createdAt: string;
  waiter: { name: string };
  items: OrderItem[];
  invoice: Invoice | null;
};
export type Staff = { id: number; name: string; email: string; role: Role; active: boolean };

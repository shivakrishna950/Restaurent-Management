const colors: Record<string, string> = {
  PENDING: "bg-stone-200 text-stone-700",
  PREPARING: "bg-amber-100 text-amber-800",
  READY: "bg-green-100 text-green-800",
  SERVED: "bg-sky-100 text-sky-800",
  SENT: "bg-green-100 text-green-800",
  FAILED: "bg-red-100 text-red-800",
  CANCELLED: "bg-red-100 text-red-800",
};

export function StatusBadge({ status }: { status: string }) {
  return <span className={`badge ${colors[status] ?? "bg-stone-200"}`}>{status.toLowerCase()}</span>;
}

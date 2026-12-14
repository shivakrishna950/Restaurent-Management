
import { menuQueue } from "./menu.queue";

async function main() {
  const jobId = "duplicate-test-001";

  const first = await menuQueue.add(
    "duplicate-test",
    { message: "Testing duplicate protection" },
    { jobId }
  );

  const second = await menuQueue.add(
    "duplicate-test",
    { message: "Testing duplicate protection" },
    { jobId }
  );

  console.log("First job ID:", first.id);
  console.log("Second job ID:", second.id);
  console.log("Same job ID:", first.id === second.id);
}

main()
  .catch(console.error)
  .finally(async () => {
    await menuQueue.close();
  });

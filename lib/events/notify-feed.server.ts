import { revalidatePath, revalidateTag } from "next/cache";
import { getImageJobsAdmin } from "@/lib/ai/image-jobs";

export async function notifyEventFeed() {
  revalidateTag("events", {expire:0});
  revalidatePath("/[locale]", "page");
  revalidatePath("/[locale]/this-weekend","page");
  revalidatePath("/[locale]/events/[slug]","page");
  const db = getImageJobsAdmin();
  const channel = db.channel("public-event-covers");
  try {
    const signal = await channel.httpSend("changed", {});
    if (!signal.success) console.warn("[events] refresh signal failed",signal.status);
  } finally { await db.removeChannel(channel); }
}

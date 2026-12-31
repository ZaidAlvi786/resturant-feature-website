import { BillView } from "@/components/site/BillView";
import { currentTable } from "@/lib/table-session";
import { pageTenant } from "@/lib/page";

export const metadata = { title: "Your bill", robots: { index: false } };

export default async function BillPage() {
  const table = await currentTable((await pageTenant()).id);
  return <BillView tableNumber={table?.number ?? null} />;
}

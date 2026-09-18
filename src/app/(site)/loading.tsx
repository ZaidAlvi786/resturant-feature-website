import { pageTenant } from "@/lib/page";
import { getSettings } from "@/modules/settings";
import { Loader } from "@/components/site/Loader";

/** Shown while a page's data is still on its way. */
export default async function Loading() {
  const { name } = await getSettings((await pageTenant()).id);
  return <Loader name={name} className="min-h-[60dvh]" />;
}

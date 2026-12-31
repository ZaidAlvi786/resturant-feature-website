import { cachedSettings } from "@/lib/cached";
import { pageTenant } from "@/lib/page";
import { Loader } from "@/components/site/Loader";

/** Shown while a page's data is still on its way. */
export default async function Loading() {
  const { name } = await cachedSettings((await pageTenant()).id);
  return <Loader name={name} className="min-h-[60dvh]" />;
}

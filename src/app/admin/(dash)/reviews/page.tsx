"use client";
import { Empty, Loading, Title, useAction, useAdminData } from "@/components/admin/Shell";
import { Button } from "@/components/ui/Button";
import type { ReviewRow } from "@/modules/extras";

export default function ReviewsPage() {
  const { data, reload } = useAdminData<ReviewRow[]>("/api/admin/reviews");
  const { run, busy } = useAction(reload);
  if (!data) return <Loading />;
  return (
    <>
      <Title>Reviews</Title>
      {!data.length ? <Empty>No reviews yet. Guests can leave one from their order page once it is served.</Empty> : (
        <ul className="card divide-y divide-line">
          {data.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
              <div className="min-w-48 flex-1">
                <p><span className="text-amber-500">{"★".repeat(r.rating)}</span> <b>{r.author}</b>{r.orderNumber && <span className="text-muted"> · order #{r.orderNumber}</span>}</p>
                <p className="mt-1">{r.body}</p>
              </div>
              <Button variant={r.published ? "ghost" : "primary"} size="sm" disabled={busy}
                onClick={() => run("/api/admin/reviews", "PATCH", { id: r.id, published: !r.published })}>{r.published ? "Hide" : "Publish"}</Button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

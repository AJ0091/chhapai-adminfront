import { Suspense } from "react";
import { PageLoader } from "@/components/ui";
import PrDetail from "./PrDetail";

export default function PrPage({ params }) {
  return (
    <Suspense fallback={<PageLoader />}>
      {params.then(({ id }) => (
        <PrDetail id={id} />
      ))}
    </Suspense>
  );
}

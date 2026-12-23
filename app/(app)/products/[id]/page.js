import { Suspense } from "react";
import { PageLoader } from "@/components/ui";
import ProductDetail from "./ProductDetail";

export default function ProductPage({ params }) {
  return (
    <Suspense fallback={<PageLoader />}>
      {params.then(({ id }) => (
        <ProductDetail id={id} />
      ))}
    </Suspense>
  );
}

// app/products/[id]/page.tsx
import { notFound } from "next/navigation";
import { ProductsService } from "@/middleware";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { PackageOpen } from "lucide-react";

export default async function ProductViewPage({
  params,
}: {
  params: { id: string };
}) {
  const productId = Number(params.id);
  if (isNaN(productId)) return notFound();

  const product = await ProductsService.getProductGet(productId);
  if (!product) return notFound();

  return (
    <div className="container mx-auto py-10">
      <div className="mb-8 flex items-center gap-3">
        <PackageOpen className="h-7 w-7 text-primary" />
        <h1 className="text-3xl font-bold">{product.name}</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Image */}
        <Card>
          <CardContent className="p-6">
            <img
              src={product.image_url || "/placeholder.svg"}
              alt={product.name}
              className="rounded-xl w-full h-72 object-cover border"
            />
          </CardContent>
        </Card>

        {/* Product Details */}
        <Card>
          <CardHeader>
            <CardTitle>Product Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>
              <span className="font-medium text-foreground">SKU:</span>{" "}
              {product.sku}
            </p>
            <p>
              <span className="font-medium text-foreground">Barcode:</span>{" "}
              {product.barcode}
            </p>
            <p>
              <span className="font-medium text-foreground">Color:</span>{" "}
              {product.color}
            </p>
            <p>
              <span className="font-medium text-foreground">Material:</span>{" "}
              {product.material}
            </p>
            <p>
              <span className="font-medium text-foreground">MRP:</span> ₹
              {product.mrp}
            </p>
            <p>
              <span className="font-medium text-foreground">Weight:</span>{" "}
              {product.weight ?? "-"} kg
            </p>

            <p>
              <span className="font-medium text-foreground">Dimensions:</span>{" "}
              {`${product.height_dimension ?? "-"} x ${
                product.width_dimension ?? "-"
              } x ${product.length_dimesnion ?? "-"}`}
            </p>

            <p>
              <span className="font-medium text-foreground">Unit:</span>{" "}
              {product.unit_of_measure}
            </p>
            <Separator />
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary">Brand ID: {product.brand}</Badge>
              <Badge variant="secondary">Category ID: {product.category}</Badge>
              <Badge variant="secondary">
                Sub-category ID: {product.sub_category}
              </Badge>
              <Badge variant="secondary">HSN ID: {product.hsn}</Badge>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

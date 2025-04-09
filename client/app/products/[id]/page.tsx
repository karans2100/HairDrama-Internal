import { notFound } from "next/navigation";
import Image from "next/image";
import { ProductsService } from "@/middleware/";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface ProductDetailPageProps {
  params: {
    id: string;
  };
}

export default async function ProductDetailPage({
  params,
}: ProductDetailPageProps) {
  const productId: any = Number(params.id);

  const product = await ProductsService.getProductGet(productId);

  if (!product) return notFound();

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 space-y-6">
      <h1 className="text-3xl font-bold">{product.name}</h1>
      <Badge variant="outline">{product.category?.description}</Badge>
      {product.sub_category?.description && (
        <Badge variant="secondary">{product.sub_category.description}</Badge>
      )}

      {/* Image Carousel */}
      <div className="grid grid-cols-2 gap-4 mt-4">
        {product.images?.map((img: string, idx: number) => (
          <Card key={idx} className="overflow-hidden">
            <CardContent className="p-0">
              <Image
                src={img}
                alt={`Product image ${idx + 1}`}
                width={400}
                height={400}
                className="w-full h-64 object-cover"
              />
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Product Details */}
      <div className="grid grid-cols-2 gap-4 mt-6 text-base">
        <div>
          <p>
            <span className="font-medium">MRP:</span> ₹{product.mrp}
          </p>
          <p>
            <span className="font-medium">HSN:</span> {product.hsn}
          </p>
          <p>
            <span className="font-medium">SKU:</span> {product.sku}
          </p>
        </div>
        <div>
          <p>
            <span className="font-medium">Dimensions:</span>{" "}
            {product.length_dimesnion}cm x {product.width_dimension}cm x{" "}
            {product.height_dimension}cm
          </p>
          <p>
            <span className="font-medium">Weight:</span> {product.weight}kg
          </p>
        </div>
      </div>

      {product.description && (
        <div className="mt-6">
          <h2 className="text-xl font-semibold mb-2">Description</h2>
          <p className="text-muted-foreground">{product.description}</p>
        </div>
      )}
    </div>
  );
}

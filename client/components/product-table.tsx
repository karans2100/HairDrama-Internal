import { useRef, useEffect } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import useStore from "@/stores/authStore";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type Product = {
  id: number;
  name: string;
  sku: string;
  category?: number;
  brand?: number;
  mrp: number;
};

type Category = {
  id: number;
  code: string;
};

type Brand = {
  id: number;
  name: string;
};

interface ProductTableProps {
  products: Product[];
  categories: Category[];
  brands: Brand[];
  selectedProductIds: number[];
  onViewProduct: (productId: number) => void;
  onToggleProductSelection: (productId: number, checked: boolean) => void;
  hasMore: boolean;
  onLoadMore: () => void;
  isLoading: boolean;
}

export const ProductTable = ({
  products,
  categories,
  brands,
  selectedProductIds,
  onViewProduct,
  onToggleProductSelection,
  hasMore,
  onLoadMore,
  isLoading,
}: ProductTableProps) => {
  const tableEndRef = useRef<HTMLDivElement>(null);
  const role = useStore((state) => state.user?.role);
  const getCategoryName = (categoryId: number | undefined) => {
    if (!categoryId) return "N/A";
    const category = categories.find((c) => c.id === categoryId);
    return category?.code || "N/A";
  };

  const getBrandName = (brandId: number | undefined) => {
    if (!brandId) return "N/A";
    const brand = brands.find((b) => b.id === brandId);
    return brand?.name || "N/A";
  };

  // Intersection Observer to detect when user scrolls to bottom of table
  useEffect(() => {
    if (!tableEndRef.current) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !isLoading) {
          onLoadMore();
        }
      },
      { threshold: 0.5 }
    );

    observer.observe(tableEndRef.current);

    return () => {
      if (tableEndRef.current) {
        observer.unobserve(tableEndRef.current);
      }
    };
  }, [hasMore, onLoadMore, isLoading]);

  return (
    <div className="rounded-md border overflow-hidden">
      <Table>
        <TableHeader className="sticky top-0 bg-background z-10">
          <TableRow>

            {role !== undefined && [1, 4].includes(role) && (
              <TableHead>Select</TableHead>)
            }
            <TableHead>SKU</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Category</TableHead>
            <TableHead>Brand</TableHead>
            <TableHead className="text-right">MRP</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {products.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={6}
                className="text-center py-4 text-muted-foreground"
              >
                No products match your search.
              </TableCell>
            </TableRow>
          ) : (
            products.map((product, index) => (
              <TableRow
                key={`${product.id}-${index}`}
                className="cursor-pointer hover:bg-muted/50"
                onClick={() => onViewProduct(product.id)}
              >
                {role !== undefined && [1, 4].includes(role) && (
                  <TableCell>
                    <Checkbox
                      checked={selectedProductIds.includes(product.id)}
                      onCheckedChange={(checked) =>
                        onToggleProductSelection(product.id, Boolean(checked))
                      }
                      onClick={(e) => e.stopPropagation()}
                    />
                  </TableCell>
                )}
                <TableCell className="text-base font-semibold">{product.sku}</TableCell>
                <TableCell >{product.name}</TableCell>
                <TableCell>{getCategoryName(product.category)}</TableCell>
                <TableCell>{getBrandName(product.brand)}</TableCell>
                <TableCell className="text-right">
                  ₹{product.mrp}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {/* Loading indicator and end marker for intersection observer */}
      {products.length > 0 && (
        <div ref={tableEndRef} className="py-2">
          {isLoading && (
            <div className="flex justify-center p-4">
              <div className="w-8 h-8 rounded-full border-4 border-neutral-200 border-t-neutral-600 animate-spin"></div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  HsnCodesService,
  ProductBrandsService,
  ProductCategoriesService,
  ProductSizesService,
  ProductSubCategoriesService,
  ProductsService,
} from "@/middleware";
import { ChevronLeft, Trash2 } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export default function ProductViewPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;

  const [product, setProduct] = useState<any | null>(null);
  const [formState, setFormState] = useState<any | null>(null);
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [sizes, setSizes] = useState([]);
  const [hsnCodes, setHsnCodes] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [productImages, setProductImages] = useState<string[]>([]);

  const selectedCategory: any = categories.find(
    (cat: any) => cat.id === product.category,
  );
  const selectedSubcategory: any = subCategories.find(
    (sub: any) => sub.id === product.sub_category,
  );
  const selectedBrand: any = brands.find((b: any) => b.id === product.brand);
  const selectedSize: any = sizes.find((s: any) => s.id === product.size);
  const selectedHsn: any = hsnCodes.find((h: any) => h.id === product.hsn);

  const loadDropdowns = async () => {
    const [cats, brs, szs, hsn] = await Promise.all([
      ProductCategoriesService.getProductCategories(),
      ProductBrandsService.getBrands(),
      ProductSizesService.getSizes(),
      HsnCodesService.getCodes(),
    ]);
    setCategories(cats || []);
    setBrands(brs || []);
    setSizes(szs || []);
    setHsnCodes(hsn || []);
  };

  useEffect(() => {
    if (!id) return;

    ProductsService.getProductGet(Number(id))
      .then(async (data) => {
        if (!data) return router.replace("/404");
        setProduct(data);
        setFormState(data);
        await loadDropdowns();

        if (data.category) {
          const subs =
            await ProductSubCategoriesService.postProductSubCategories(
              data.category,
            );
          setSubCategories(subs || []);
        }
      })
      .finally(() => setLoading(false));
  }, [id]);

  // Fetch subcategories when category changes
  useEffect(() => {
    if (!formState?.category) return;
    ProductSubCategoriesService.postProductSubCategories(
      formState.category,
    ).then((subs: any) => setSubCategories(subs || []));
  }, [formState?.category]);

  const handleChange = (field: string, value: any) => {
    setFormState((prev: any) => ({ ...prev, [field]: value }));
  };

  const handleEditToggle = () => setIsEditing(true);
  const handleCancel = () => {
    setFormState(product);
    setIsEditing(false);
  };

  const handleSave = async () => {
    try {
      const updated = await ProductsService.patchProductEdit(formState);
      setProduct(updated);
      setFormState(updated);
      setIsEditing(false);
    } catch (err) {
      console.error("Failed to save product:", err);
    }
  };

  const handleDelete = async () => {
    try {
      await ProductsService.deleteProductDelete(Number(id));
      router.push("/products");
    } catch (error: any) {
      toast.error("Failed to delete product:", error);
    }
  };

  if (loading) return <div className="p-6">Loading...</div>;
  if (!product || !formState) return null;

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-start">
        <h1 className="text-2xl font-bold">
          <Button variant="outline" size="icon" onClick={() => router.back()}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          {isEditing ? (
            <Input
              value={formState.name}
              onChange={(e) => handleChange("name", e.target.value)}
              className="w-full max-w-md"
            />
          ) : (
            product.name
          )}
        </h1>

        <div className="flex gap-2">
          {isEditing ? (
            <>
              <Button onClick={handleSave}>Save Changes</Button>
              <Button variant="outline" onClick={handleCancel}>
                Cancel
              </Button>
            </>
          ) : (
            <Button variant="outline" onClick={handleEditToggle}>
              Edit
            </Button>
          )}
          <Button
            variant="destructive"
            onClick={() => setDeleteDialogOpen(true)}
          >
            Delete
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Product Details</CardTitle>
          {product.images && product.images.length > 0 && (
            <img
              src={product.images[0]} // or use a preview image
              alt="Product"
              className="w-24 h-24 object-cover rounded-md"
            />
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="font-semibold">SKU:</Label>{" "}
            {isEditing ? (
              <Input
                value={formState.sku}
                onChange={(e) => handleChange("sku", e.target.value)}
              />
            ) : (
              product.sku
            )}
          </div>

          <div className="space-y-2">
            <Label className="font-semibold">Category:</Label>
            {isEditing ? (
              <Select
                value={
                  formState.category ? String(formState.category) : undefined
                }
                onValueChange={(value) =>
                  handleChange("category", Number(value))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat: any) => (
                    <SelectItem key={cat.id} value={String(cat.id)}>
                      {cat.code}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              selectedCategory?.code ?? "N/A"
            )}
          </div>

          <div className="space-y-2">
            <Label className="font-semibold">Subcategory:</Label>
            {isEditing ? (
              <Select
                value={
                  formState.sub_category
                    ? String(formState.sub_category)
                    : undefined
                }
                onValueChange={(value) =>
                  handleChange("sub_category", Number(value))
                }
                disabled={!formState.category || subCategories.length === 0}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select sub category" />
                </SelectTrigger>
                <SelectContent>
                  {subCategories.map((sub: any) => (
                    <SelectItem key={sub.id} value={String(sub.id)}>
                      {sub.code}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              selectedSubcategory?.code ?? "N/A"
            )}
          </div>

          <div className="space-y-2">
            <Label className="font-semibold">Brand:</Label>
            {isEditing ? (
              <Select
                value={formState.brand ? String(formState.brand) : undefined}
                onValueChange={(value) => handleChange("brand", Number(value))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select brand" />
                </SelectTrigger>
                <SelectContent>
                  {brands.map((brand: any) => (
                    <SelectItem key={brand.id} value={String(brand.id)}>
                      {brand.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              selectedBrand?.name ?? "N/A"
            )}
          </div>

          <div className="space-y-2">
            <Label className="font-semibold">Size:</Label>
            {isEditing ? (
              <Select
                value={formState.size ? String(formState.size) : undefined}
                onValueChange={(value) => handleChange("size", Number(value))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select size" />
                </SelectTrigger>
                <SelectContent>
                  {sizes.map((size: any) => (
                    <SelectItem key={size.id} value={String(size.id)}>
                      {size.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              selectedSize?.name ?? "N/A"
            )}
          </div>

          <div className="space-y-2">
            <Label className="font-semibold">HSN:</Label>
            {isEditing ? (
              <Select
                value={formState.hsn ? String(formState.hsn) : undefined}
                onValueChange={(value) => handleChange("hsn", Number(value))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select HSN code" />
                </SelectTrigger>
                <SelectContent>
                  {hsnCodes.map((hsn: any) => (
                    <SelectItem key={hsn.id} value={String(hsn.id)}>
                      {hsn.code} - {hsn.tax}%
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              selectedHsn?.code ?? "N/A"
            )}
          </div>

          <div>
            <Label className="font-semibold">MRP:</Label>{" "}
            {isEditing ? (
              <Input
                type="number"
                value={formState.mrp}
                onChange={(e) => handleChange("mrp", Number(e.target.value))}
              />
            ) : (
              `₹${product.mrp}`
            )}
          </div>

          <div>
            <Label className="font-semibold">Images:</Label>{" "}
            <div className="flex flex-wrap gap-2">
              {product.images?.map((img: string, idx: number) => (
                <img
                  key={idx}
                  src={img}
                  alt={`Product ${idx}`}
                  className="w-20 h-20 object-cover rounded-md"
                />
              )) ?? <em>No images available</em>}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Delete Comfirm dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the
              product.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                setDeleteDialogOpen(false);
                handleDelete();
              }}
            >
              <Trash2 size={16} className="mr-2" />
              Delete
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

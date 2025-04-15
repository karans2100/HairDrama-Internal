"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  HsnCodesService,
  OpenAPI,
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
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";

import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { z } from "zod";

// Zod schema for product form
const productSchema = z.object({
  sku: z.string().min(1, "SKU is required"),
  name: z.string().min(1, "Name is required"),
  brand: z.number().min(1, "Brand is required"),
  category: z.number().min(1, "Category is required"),
  sub_category: z
    .number()
    .min(1, "Sub-category is required")
    .nullable()
    .refine((val) => val !== null, { message: "Sub-category is required" }),
  barcode: z.string().min(1, "Barcode is required"),
  color: z.string().min(1, "Color is required"),
  size: z.number().min(1, "Size is required"),
  hsnCode: z.number().min(1, "HSN code is required"),
  mrp: z.number().min(0, "MRP is required"),
  unit_of_measure: z.string().optional(),
  material: z.string().optional(),
  weight: z.number().optional(),
  height_dimension: z.number().optional(),
  width_dimension: z.number().optional(),
  length_dimesnion: z.number().optional(),
});

type ProductForm = z.infer<typeof productSchema>;

export default function ProductViewPage() {
  const router = useRouter();
  const params = useParams();
  const productParamsid = params?.id as string;
  const id = Number(productParamsid);

  const [product, setProduct] = useState<any | null>(null);
  const [formState, setFormState] = useState<ProductForm | null>(null);
  const [categories, setCategories] = useState([]);
  const [subCategories, setSubCategories] = useState([]);
  const [brands, setBrands] = useState([]);
  const [sizes, setSizes] = useState([]);
  const [hsnCodes, setHsnCodes] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const formFieldConfigs = [
    { name: "sku", label: "SKU", type: "text" },
    { name: "name", label: "Name", type: "text" },
    { name: "barcode", label: "Barcode", type: "text" },
    { name: "color", label: "Color", type: "text" },
    { name: "mrp", label: "MRP", type: "number" },
    { name: "unit_of_measure", label: "Unit of Measure", type: "text" },
    { name: "material", label: "Material", type: "text" },
    { name: "weight", label: "Weight", type: "number" },
    { name: "height_dimension", label: "Height", type: "number" },
    { name: "width_dimension", label: "Width", type: "number" },
    { name: "length_dimesnion", label: "Length", type: "number" },
  ];

  const selectedCategory: any = categories.find(
    (cat: any) => cat.id === product?.category,
  );
  const selectedSubcategory: any = subCategories.find(
    (sub: any) => sub.id === product?.sub_category,
  );
  const selectedBrand: any = brands.find((b: any) => b.id === product?.brand);
  const selectedSize: any = sizes.find((s: any) => s.id === product?.size);
  const selectedHsn: any = hsnCodes.find((h: any) => h.id === product?.hsn);
  const getFullImageUrl = (path: string) => `${OpenAPI.BASE}${path}`;
  const imageUrls =
    product?.image_url
      ?.split(",")
      .map((path: string) => getFullImageUrl(path.trim())) || [];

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

  const handleChange = (field: keyof ProductForm, value: any) => {
    setFormState((prev: any) => ({ ...prev, [field]: value }));
  };

  const handleEditToggle = () => setIsEditing(true);
  const handleCancel = () => {
    setFormState(product);
    setIsEditing(false);
  };

  const handleSave = async () => {
    try {
      // Validate form state before saving
      productSchema.parse(formState); // This will throw if invalid

      const updated = await ProductsService.patchProductEdit(formState);
      setProduct(updated);
      setFormState(updated);
      setIsEditing(false);
    } catch (err: any) {
      console.error("Failed to save product:", err);
      toast.error(err.message || "Failed to save product");
    }
  };

  const handleDelete = async () => {
    try {
      await ProductsService.deleteProductDelete({ id: id });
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
        <div className="flex items-center gap-2">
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
            <h1 className="text-2xl font-bold">{product.name}</h1>
          )}
        </div>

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
        </CardHeader>

        <div className="flex flex-col lg:flex-row gap-6 px-6 pb-6">
          {/* Left Side: Product Details */}
          <div className="flex-1 space-y-4">
            {formFieldConfigs.map((field) => (
              <div key={field.name} className="space-y-2">
                <Label className="font-semibold">{field.label}:</Label>
                {isEditing ? (
                  <Input
                    type={field.type}
                    value={formState?.[field.name] ?? ""}
                    onChange={(e) =>
                      handleChange(
                        field.name as keyof ProductForm,
                        field.type === "number"
                          ? Number(e.target.value)
                          : e.target.value,
                      )
                    }
                  />
                ) : (
                  <p className="text-muted-foreground">
                    {product?.[field.name] !== "" && product?.[field.name] !== 0
                      ? product?.[field.name]
                      : "No data found"}
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* Right Side: Dropdowns */}
          <div className="flex-1 space-y-4">
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label className="font-semibold">Category:</Label>
                {isEditing ? (
                  <Select
                    value={
                      formState.category
                        ? String(formState.category)
                        : undefined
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
                    value={
                      formState.brand ? String(formState.brand) : undefined
                    }
                    onValueChange={(value) =>
                      handleChange("brand", Number(value))
                    }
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
                    onValueChange={(value) =>
                      handleChange("size", Number(value))
                    }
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
                    onValueChange={(value) =>
                      handleChange("hsn", Number(value))
                    }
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
            </CardContent>
          </div>

          {/* Right Side: Carousel */}
          <div className="w-full lg:w-[400px] space-y-2">
            {imageUrls.length > 0 && (
              <div className="relative w-full">
                <Carousel>
                  <CarouselContent>
                    {imageUrls.map((url: string) => (
                      <CarouselItem key={url} className="relative">
                        <img src={url} alt="Product image" className="w-full" />
                      </CarouselItem>
                    ))}
                  </CarouselContent>
                  <CarouselPrevious className="absolute top-1/2 left-0 transform -translate-y-1/2">
                    <ChevronLeft className="w-8 h-8 text-white" />
                  </CarouselPrevious>
                  <CarouselNext className="absolute top-1/2 right-0 transform -translate-y-1/2">
                    <ChevronLeft className="w-8 h-8 text-white" />
                  </CarouselNext>
                </Carousel>
              </div>
            )}
          </div>
        </div>
      </Card>

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Product</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this product? This action cannot
              be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              <Trash2 className="w-4 h-4 mr-2" />
              Delete
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

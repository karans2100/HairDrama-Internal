"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import useStore from "@/stores/authStore";
import useSearchStore from "@/stores/searchStore";

import { Navigation } from "@/components/navigation";
import { Footer } from "@/components/footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PackageX, Trash2 } from "lucide-react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
} from "@/components/ui/carousel";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

import {
  ProductsService,
  ProductCategoriesService,
  ProductSubCategoriesService,
  ProductBrandsService,
  ProductSizesService,
  HsnCodesService,
} from "@/middleware";
import { Product } from "@/middleware";
import { ProductBrand } from "@/middleware/models/ProductBrand";
import { ProductSize } from "@/middleware/models/ProductSize";
import { ProductCategory } from "@/middleware";
import { HsnCode } from "@/middleware/models/HsnCode";
import { z } from "zod";
import { toast } from "sonner";

// Schema
const ProductSchema = z.object({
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
  image_url: z.string().optional(),
});

export default function ProductsPage() {
  const router = useRouter();
  const validationToken = useStore((state) => state.validationToken);
  const searchTerm = useSearchStore((state) => state.searchTerm);

  const [products, setProducts] = useState<Product[]>([]);
  const [noProducts, setNoProducts] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [brands, setBrands] = useState<ProductBrand[]>([]);
  const [sizes, setSizes] = useState<ProductSize[]>([]);
  const [hsnCodes, setHsnCodes] = useState<HsnCode[]>([]);
  const [subCategories, setSubCategories] = useState<
    { id: number; code: string }[]
  >([]);
  const [isEditing, setIsEditing] = useState(false);
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [pendingEditProduct, setPendingEditProduct] = useState<Product | null>(
    null
  );
  const [productToDelete, setProductToDelete] = useState<number | null>(null);

  const numericFields = [
    "weight",
    "height_dimension",
    "width_dimension",
    "length_dimesnion",
    "mrp",
  ];
  const dropdownNumericFields = [
    "brand",
    "category",
    "sub_category",
    "size",
    "hsnCode",
  ];
  const otherFields = [
    "barcode",
    "color",
    "height_dimension",
    "image_url",
    "length_dimesnion",
    "material",
    "mrp",
    "name",
    "sku",
    "unit_of_measure",
    "weight",
    "width_dimension",
  ];

  const initialState = Object.fromEntries(
    otherFields.map((field) => [field, numericFields.includes(field) ? 0 : ""])
  );

  const [formState, setFormState] = useState<any>({
    ...initialState,
    brand: 0,
    category: 0,
    sub_category: null,
    size: 0,
    hsnCode: 0,
  });

  const loadData = async () => {
    setIsLoading(true);
    const valid = await validationToken();

    if (!valid) {
      router.push("/");
      return;
    }

    try {
      const res = await ProductsService.getProducts();
      if (Array.isArray(res) && res.length > 0) {
        setProducts(res);
        setNoProducts(false);
      } else {
        setNoProducts(true);
      }
    } catch (error: any) {
      if (error.status === 204) {
        setNoProducts(true);
      } else {
        console.error("Failed to fetch products", error);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveProduct = async () => {
    const result = ProductSchema.safeParse(formState);
    if (!result.success) {
      toast.error(result.error.errors[0].message);
      return;
    }

    try {
      if (isEditing && editingProductId !== null) {
        await ProductsService.patchProductEdit({
          ...formState,
          id: editingProductId,
        });
        toast.success("Product updated successfully");
      } else {
        await ProductsService.postProductCreate(formState);
        toast.success("Product created successfully");
      }

      setDialogOpen(false);
      setIsEditing(false);
      setEditingProductId(null);
      setFormState(initialState);
      await loadData();
    } catch (error: any) {
      toast.error("Failed to save product");
    }
  };

  const handleDeleteProduct = async () => {
    if (productToDelete === null) return;

    try {
      await ProductsService.deleteProductDelete({
        id: productToDelete,
      });
      toast.success("Product deleted successfully");
      setDeleteDialogOpen(false);
      setProductToDelete(null);
      await loadData();
    } catch (error: any) {
      toast.error("Failed to delete product");
    }
  };

  const filteredProducts = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return products;
    return products.filter(
      (product) =>
        (product.name ?? "").toLowerCase().includes(term) ||
        (product.sku ?? "").toLowerCase().includes(term)
    );
  }, [products, searchTerm]);

  useEffect(() => {
    loadData();
  }, []);

  const handleEditProduct = (product: Product) => {
    setPendingEditProduct(product);
    setEditingProductId(product.id || null);
    setIsEditing(true);

    // Map the product data to match form fields
    setFormState({
      ...initialState,
      ...product,
      hsnCode: product.hsn, // Map hsn to hsnCode
    });

    // Load subcategories for the selected category
    if (product.category) {
      ProductSubCategoriesService.postProductSubCategories(
        product.category
      ).then((subs) => {
        setSubCategories(subs || []);
      });
    }

    setDialogOpen(true);
  };

  const confirmDelete = (productId: number) => {
    setProductToDelete(productId);
    setDeleteDialogOpen(true);
  };

  useEffect(() => {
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
    loadDropdowns();
  }, []);

  useEffect(() => {
    if (formState.category) {
      ProductSubCategoriesService.postProductSubCategories(
        formState.category
      ).then((subs) => {
        setSubCategories(subs || []);
        // Only update sub_category if not editing
        if (!isEditing) {
          setFormState((prev: any) => ({
            ...prev,
            sub_category: subs?.length ? undefined : null,
          }));
        }
      });
    } else {
      setSubCategories([]);
      setFormState((prev: any) => ({
        ...prev,
        sub_category: null,
      }));
    }
  }, [formState.category]);

  const handleFormChange = (field: string, value: any) => {
    const isNumeric =
      numericFields.includes(field) || dropdownNumericFields.includes(field);
    const processedValue =
      value === "" ? (isNumeric ? 0 : "") : isNumeric ? Number(value) : value;

    setFormState((prev: any) => ({
      ...prev,
      [field]: processedValue,
    }));
  };

  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-1 container py-8">
        <div className="flex justify-between items-center mb-6 sticky top-0 z-10 py-2">
          <h1 className="text-2xl font-bold">Products</h1>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button
                onClick={() => {
                  setIsEditing(false);
                  setEditingProductId(null);
                  setFormState(initialState);
                  setDialogOpen(true);
                }}
              >
                Create Product
              </Button>
            </DialogTrigger>
            <DialogContent aria-describedby="" className="max-w-5xl p-0">
              <div className="border-b px-6 py-4 flex items-center justify-between">
                <DialogTitle className="text-lg font-semibold">
                  {isEditing ? "Edit Product" : "Create New Product"}
                </DialogTitle>
              </div>
              <div className="grid grid-cols-3 gap-x-6 max-h-[70vh] overflow-y-auto">
                <div className="col-span-2 px-6 py-4 space-y-4">
                  {otherFields.map((field) => (
                    <div className="space-y-2" key={field}>
                      <Label htmlFor={field}>
                        {field
                          .replace(/_/g, " ")
                          .replace(/\b\w/g, (l) => l.toUpperCase())}
                      </Label>
                      <Input
                        id={field}
                        value={formState[field]}
                        onChange={(e) =>
                          handleFormChange(field, e.target.value)
                        }
                        type={numericFields.includes(field) ? "number" : "text"}
                      />
                    </div>
                  ))}
                </div>

                <div className="col-span-1 px-6 py-4 flex flex-col gap-6 border-l">
                  <div className="space-y-4">
                    <Carousel>
                      <CarouselContent>
                        <CarouselItem>
                          <div className="h-40 bg-gray-200 rounded-xl flex items-center justify-center text-gray-500">
                            Image Preview
                          </div>
                        </CarouselItem>
                      </CarouselContent>
                    </Carousel>
                    <Button className="w-full">Upload Image</Button>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>Category</Label>
                      <Select
                        value={
                          formState.category
                            ? String(formState.category)
                            : undefined
                        }
                        onValueChange={(value) =>
                          handleFormChange("category", value)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map((cat) => (
                            <SelectItem key={cat.id} value={String(cat.id)}>
                              {cat.code}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Sub Category</Label>
                      <Select
                        value={
                          formState.sub_category
                            ? String(formState.sub_category)
                            : undefined
                        }
                        onValueChange={(value) =>
                          handleFormChange("sub_category", value)
                        }
                        disabled={
                          !formState.category || subCategories.length === 0
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select sub category" />
                        </SelectTrigger>
                        <SelectContent>
                          {subCategories.map((sub) => (
                            <SelectItem key={sub.id} value={String(sub.id)}>
                              {sub.code}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Brand</Label>
                      <Select
                        value={
                          formState.brand ? String(formState.brand) : undefined
                        }
                        onValueChange={(value) =>
                          handleFormChange("brand", value)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select brand" />
                        </SelectTrigger>
                        <SelectContent>
                          {brands.map((brand) => (
                            <SelectItem key={brand.id} value={String(brand.id)}>
                              {brand.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Size</Label>
                      <Select
                        value={
                          formState.size ? String(formState.size) : undefined
                        }
                        onValueChange={(value) =>
                          handleFormChange("size", value)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select size" />
                        </SelectTrigger>
                        <SelectContent>
                          {sizes.map((size) => (
                            <SelectItem key={size.id} value={String(size.id)}>
                              {size.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>HSN</Label>
                      <Select
                        value={
                          formState.hsnCode
                            ? String(formState.hsnCode)
                            : undefined
                        }
                        onValueChange={(value) =>
                          handleFormChange("hsnCode", value)
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select HSN code" />
                        </SelectTrigger>
                        <SelectContent>
                          {hsnCodes.map((hsn) => (
                            <SelectItem key={hsn.id} value={String(hsn.id)}>
                              {hsn.code} - {hsn.tax}%
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
              </div>
              <div className="px-6 py-4 border-t sticky bottom-0 flex justify-between">
                {isEditing && (
                  <Button
                    variant="destructive"
                    onClick={() =>
                      editingProductId !== null &&
                      confirmDelete(editingProductId)
                    }
                    className="flex items-center gap-2"
                  >
                    <Trash2 size={16} />
                    Delete
                  </Button>
                )}
                <div className="flex justify-end">
                  <Button
                    onClick={(handleSaveProduct) => {
                      handleSaveProduct.stopPropagation();
                    }}
                  >
                    {isEditing ? "Save Changes" : "Create"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
              <Card
                key={i}
                className="flex flex-col overflow-hidden rounded-2xl shadow-sm animate-pulse"
              >
                <div className="p-4">
                  <div className="rounded-xl bg-gray-200 h-48 w-full" />
                </div>
                <CardContent className="flex-1 space-y-2 pt-0">
                  <div className="h-5 bg-gray-200 rounded w-3/4" />
                  <div className="h-4 bg-gray-200 rounded w-1/2" />
                  <div className="h-5 bg-gray-300 rounded w-1/3" />
                </CardContent>
                <CardFooter className="justify-end pt-2">
                  <div className="h-8 w-20 bg-gray-200 rounded" />
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : noProducts ? (
          <div className="text-center py-20 space-y-4">
            <PackageX className="mx-auto h-10 w-10 text-gray-400" />
            <p className="text-muted-foreground text-lg">
              No products in the database.
            </p>
            <Button variant="secondary" onClick={loadData}>
              Reload
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((product) => (
              <Card
                key={product.id}
                className="flex flex-col overflow-hidden rounded-2xl shadow-sm"
              >
                <div className="p-4">
                  <div className="rounded-xl overflow-hidden bg-gray-100 h-48 flex items-center justify-center">
                    {product.image_url ? (
                      <img
                        src={product.image_url}
                        alt={product.name}
                        className="object-contain h-full w-full"
                      />
                    ) : (
                      <div className="text-gray-400 text-sm">No Image</div>
                    )}
                  </div>
                </div>
                <CardContent className="flex-1 space-y-1 pt-0">
                  <h3 className="text-lg font-semibold">{product.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    SKU: {product.sku}
                  </p>
                  <p className="text-base font-bold">₹{product.mrp}</p>
                </CardContent>
                <CardFooter className="justify-end pt-2">
                  <Button size="sm" onClick={() => handleEditProduct(product)}>
                    Edit
                  </Button>
                </CardFooter>
              </Card>
            ))}
            {filteredProducts.length === 0 && (
              <div className="text-center col-span-full py-10 text-muted-foreground">
                No products match your search.
              </div>
            )}
          </div>
        )}
      </main>
      <Footer />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="flex flex-col justify-between min-h-[300px]">
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the
              product.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            // Replace the dialog footer section in DialogContent with this code
            <div className="px-6 py-4 border-t sticky bottom-0 flex justify-between items-center">
              <div>
                {isEditing && (
                  <Button
                    variant="destructive"
                    onClick={() =>
                      editingProductId !== null &&
                      confirmDelete(editingProductId)
                    }
                    className="flex items-center gap-2"
                  >
                    <Trash2 size={16} />
                    Delete
                  </Button>
                )}
              </div>
              <div>
                <Button
                  variant="outline"
                  onClick={() => setDialogOpen(false)}
                  className="mr-2"
                >
                  Cancel
                </Button>
                <Button onClick={handleSaveProduct}>
                  {isEditing ? "Save Changes" : "Create"}
                </Button>
              </div>
            </div>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

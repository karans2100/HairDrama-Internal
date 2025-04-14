"use client";

import { useEffect, useState, useMemo, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import useStore from "@/stores/authStore";
import useSearchStore from "@/stores/searchStore";

import { Footer } from "@/components/footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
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
import {
  PackageX,
  LayoutGrid,
  List,
  ChevronRight,
  ChevronDown,
  ImagePlus,
} from "lucide-react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
} from "@/components/ui/carousel";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";

import {
  ProductsService,
  ProductCategoriesService,
  ProductSubCategoriesService,
  ProductBrandsService,
  ProductSizesService,
  HsnCodesService,
  ProductsImageService, // Import the new service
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
  const [viewMode, setViewMode] = useState<"card" | "tree">("card");
  const [expandedCategories, setExpandedCategories] = useState<
    Record<string, boolean>
  >({});

  // For create product form
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [brands, setBrands] = useState<ProductBrand[]>([]);
  const [sizes, setSizes] = useState<ProductSize[]>([]);
  const [hsnCodes, setHsnCodes] = useState<HsnCode[]>([]);
  const [subCategories, setSubCategories] = useState<
    { id: number; code: string }[]
  >([]);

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
    otherFields.map((field) => [field, numericFields.includes(field) ? 0 : ""]),
  );

  const [formState, setFormState] = useState<any>({
    ...initialState,
    brand: 0,
    category: 0,
    sub_category: null,
    size: 0,
    hsnCode: 0,
  });

  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const productIdRef = useRef<number | null>(null);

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
      // Create the product first to get the ID
      const newProduct = await ProductsService.postProductCreate(formState);
      productIdRef.current = newProduct.id; // Store product ID

      if (productIdRef.current && selectedImages.length > 0) {
        // Upload images
        await ProductsImageService.postProductImageImages(
          String(productIdRef.current),
          selectedImages,
        );
        toast.success("Product and images created successfully");
      } else {
        toast.success("Product created successfully");
      }

      setDialogOpen(false);
      setFormState({
        ...initialState,
        brand: 0,
        category: 0,
        sub_category: null,
        size: 0,
        hsnCode: 0,
      });
      setSelectedImages([]); // Clear selected images
      setImagePreviews([]);
      await loadData();
    } catch (error: any) {
      toast.error("Failed to save product");
      console.error("Error saving product or images:", error);
    }
  };

  const filteredProducts = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return products;
    return products.filter(
      (product) =>
        (product.name ?? "").toLowerCase().includes(term) ||
        (product.sku ?? "").toLowerCase().includes(term),
    );
  }, [products, searchTerm]);

  // Group products by category and subcategory for tree view
  const groupedProducts = useMemo(() => {
    const grouped: Record<string, Record<string, Product[]>> = {};

    filteredProducts.forEach((product) => {
      const categoryId = product.category?.toString() || "uncategorized";
      const subCategoryId = product.sub_category?.toString() || "uncategorized";

      if (!grouped[categoryId]) {
        grouped[categoryId] = {};
      }

      if (!grouped[categoryId][subCategoryId]) {
        grouped[categoryId][subCategoryId] = [];
      }

      grouped[categoryId][subCategoryId].push(product);
    });

    return grouped;
  }, [filteredProducts]);

  const toggleCategory = (categoryId: string) => {
    setExpandedCategories((prev) => ({
      ...prev,
      [categoryId]: !prev[categoryId],
    }));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleViewProduct = (productId: number) => {
    router.push(`/products/${productId}`);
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
        formState.category,
      ).then((subs) => {
        setSubCategories(subs || []);
        setFormState((prev: any) => ({
          ...prev,
          sub_category: subs?.length ? undefined : null,
        }));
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

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      const newImages: File[] = Array.from(files).slice(0, 5); // Limit to 5 files
      setSelectedImages(newImages);

      // Generate previews
      const previews = newImages.map((file) => URL.createObjectURL(file));
      setImagePreviews(previews);
    }
  };

  const renderCardView = () => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
      {filteredProducts.map((product) => (
        <Card
          key={product.id}
          className="flex flex-col overflow-hidden rounded-lg md:rounded-2xl shadow-sm hover:shadow-md transition-shadow cursor-pointer"
          onClick={() => product.id && handleViewProduct(product.id)}
        >
          <div className="p-3 md:p-4">
            <div className="rounded-lg md:rounded-xl overflow-hidden bg-gray-100 h-32 md:h-48 flex items-center justify-center">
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
          <CardContent className="flex-1 space-y-1 pt-0 px-4">
            <h3 className="text-base md:text-lg font-semibold line-clamp-2">
              {product.name}
            </h3>
            <p className="text-xs md:text-sm text-muted-foreground">
              SKU: {product.sku}
            </p>
            <p className="text-sm md:text-base font-bold">₹{product.mrp}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );

  const renderTreeView = () => {
    const getCategoryName = (categoryId: string) => {
      if (categoryId === "uncategorized") return "Uncategorized";
      const category = categories.find((c) => c.id === Number(categoryId));
      return category?.code || categoryId;
    };

    const getSubCategoryName = (subCategoryId: string) => {
      if (subCategoryId === "uncategorized") return "Uncategorized";
      const subCategory = subCategories.find(
        (s) => s.id === Number(subCategoryId),
      );
      return subCategory?.code || subCategoryId;
    };

    return (
      <div className="space-y-2">
        {Object.keys(groupedProducts).length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            No products match your search.
          </div>
        )}

        {Object.entries(groupedProducts).map(([categoryId, subCategories]) => (
          <Collapsible
            key={categoryId}
            open={expandedCategories[categoryId]}
            onOpenChange={() => toggleCategory(categoryId)}
            className="border rounded-lg"
          >
            <CollapsibleTrigger className="flex items-center justify-between w-full p-4 text-left font-medium bg-muted/50">
              <span>{getCategoryName(categoryId)}</span>
              {expandedCategories[categoryId] ? (
                <ChevronDown size={16} />
              ) : (
                <ChevronRight size={16} />
              )}
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="p-2">
                {Object.entries(subCategories).map(
                  ([subCategoryId, products]) => (
                    <div key={subCategoryId} className="mb-2">
                      <div className="px-2 py-1.5 font-medium text-sm text-muted-foreground">
                        {getSubCategoryName(subCategoryId)}
                      </div>
                      <div className="rounded-md border overflow-hidden">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Name</TableHead>
                              <TableHead>SKU</TableHead>
                              <TableHead className="text-right">
                                Price
                              </TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {products.map((product) => (
                              <TableRow
                                key={product.id}
                                className="cursor-pointer hover:bg-muted/50"
                                onClick={() =>
                                  product.id && handleViewProduct(product.id)
                                }
                              >
                                <TableCell className="font-medium">
                                  {product.name}
                                </TableCell>
                                <TableCell>{product.sku}</TableCell>
                                <TableCell className="text-right">
                                  ₹{product.mrp}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </div>
                  ),
                )}
              </div>
            </CollapsibleContent>
          </Collapsible>
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-1 container py-4 md:py-8">
        <div className="flex flex-col md:flex-row md:justify-between md:items-center mb-4 md:mb-6 sticky top-0 z-10 py-2 bg-background gap-3">
          <div className="flex items-center space-x-4">
            <h1 className="text-xl md:text-2xl font-bold">Products</h1>
            <div className="flex items-center space-x-2">
              <LayoutGrid
                size={18}
                className={
                  viewMode === "card" ? "text-primary" : "text-muted-foreground"
                }
              />
              <Switch
                checked={viewMode === "tree"}
                onCheckedChange={(checked) =>
                  setViewMode(checked ? "tree" : "card")
                }
              />
              <List
                size={18}
                className={
                  viewMode === "tree" ? "text-primary" : "text-muted-foreground"
                }
              />
            </div>
          </div>

          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button>Create Product</Button>
            </DialogTrigger>
            <DialogContent
              aria-describedby=""
              className="max-w-full sm:max-w-[90vw] md:max-w-5xl p-0 h-[90vh] md:h-auto"
            >
              <div className="border-b px-4 md:px-6 py-3 md:py-4 flex items-center justify-between">
                <DialogTitle className="text-base md:text-lg font-semibold">
                  Create New Product
                </DialogTitle>
              </div>

              <div className="overflow-y-auto max-h-[calc(90vh-8rem)] md:max-h-[70vh]">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="col-span-1 md:col-span-2 px-4 md:px-6 py-4 space-y-4">
                    {/* Basic fields in a responsive grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {["name", "sku", "barcode", "color"].map((field) => (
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
                          />
                        </div>
                      ))}
                    </div>

                    {/* Measurements in a responsive grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {[
                        "mrp",
                        "weight",
                        "height_dimension",
                        "width_dimension",
                        "length_dimesnion",
                      ].map((field) => (
                        <div className="space-y-2" key={field}>
                          <Label htmlFor={field}>
                            {field
                              .replace(/_/g, " ")
                              .replace(/\b\w/g, (l) => l.toUpperCase())}
                          </Label>
                          <Input
                            id={field}
                            type="number"
                            value={formState[field]}
                            onChange={(e) =>
                              handleFormChange(field, e.target.value)
                            }
                          />
                        </div>
                      ))}
                    </div>

                    {/* Other fields */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {["unit_of_measure", "material"].map((field) => (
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
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="col-span-1 px-4 md:px-6 py-4 md:border-l space-y-4">
                    <div className="space-y-4">
                      <Carousel>
                        <CarouselContent>
                          {imagePreviews.length > 0 ? (
                            imagePreviews.map((preview, index) => (
                              <CarouselItem key={index}>
                                <div className="h-40 rounded-xl flex items-center justify-center">
                                  <img
                                    src={preview}
                                    alt={`Preview ${index + 1}`}
                                    className="object-contain h-full w-full rounded-xl"
                                  />
                                </div>
                              </CarouselItem>
                            ))
                          ) : (
                            <CarouselItem>
                              <div className="h-40 bg-gray-200 rounded-xl flex items-center justify-center text-gray-500">
                                Image Preview
                              </div>
                            </CarouselItem>
                          )}
                        </CarouselContent>
                      </Carousel>
                      <input
                        type="file"
                        id="imageInput"
                        multiple
                        accept="image/*"
                        onChange={handleImageChange}
                        className="hidden"
                      />
                      <label htmlFor="imageInput">
                        <Button className="w-full" asChild>
                          <div className="flex items-center gap-2">
                            <ImagePlus size={16} />
                            <span>Upload Images</span>
                          </div>
                        </Button>
                      </label>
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
                            formState.brand
                              ? String(formState.brand)
                              : undefined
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
                              <SelectItem
                                key={brand.id}
                                value={String(brand.id)}
                              >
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
              </div>

              <DialogFooter className="px-4 md:px-6 py-3 md:py-4 border-t">
                <Button variant="outline" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleSaveProduct}>Create</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {[...Array(6)].map((_, i) => (
              <Card
                key={i}
                className="flex flex-col overflow-hidden rounded-lg md:rounded-2xl shadow-sm animate-pulse"
              >
                <div className="p-3 md:p-4">
                  <div className="rounded-lg md:rounded-xl bg-gray-200 h-32 md:h-48 w-full" />
                </div>
                <CardContent className="flex-1 space-y-2 pt-0">
                  <div className="h-4 md:h-5 bg-gray-200 rounded w-3/4" />
                  <div className="h-3 md:h-4 bg-gray-200 rounded w-1/2" />
                  <div className="h-4 md:h-5 bg-gray-300 rounded w-1/3" />
                </CardContent>
                <CardFooter className="justify-end pt-1 pb-3 md:pt-2 md:pb-4">
                  <div className="h-7 md:h-8 w-20 bg-gray-200 rounded" />
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : noProducts ? (
          <div className="text-center py-12md:py-20 space-y-4">
            <PackageX className="mx-auto h-8 w-8 md:h-10 md:w-10 text-gray-400" />
            <p className="text-muted-foreground text-base md:text-lg">
              No products in the database.
            </p>
            <Button variant="secondary" onClick={loadData}>
              Reload
            </Button>
          </div>
        ) : viewMode === "card" ? (
          renderCardView()
        ) : (
          renderTreeView()
        )}
      </main>
      <Footer />
    </div>
  );
}

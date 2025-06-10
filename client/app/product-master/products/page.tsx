"use client";

import { useEffect, useState, useRef } from "react";
import { notFound, useRouter } from "next/navigation";
import { Footer } from "@/components/footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { PackageX, LayoutGrid, List } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { PrintLabelDialog } from "@/components/print-label-dialog";
import {
  ProductsService,
  ProductCategoriesService,
  ProductSubCategoriesService,
  ProductBrandsService,
  ProductSizesService,
  HsnCodesService,
  ProductsImageService,
  ProductClassificationsService,
  ProductFabricsService,
} from "@/middleware";

import { UploadFileDialog } from "@/components/ui/bulk-upload";
import { Product } from "@/middleware/models/product-master/Product";
import { ProductSubCategory } from "@/middleware/models/product-master/ProductSubCategory";
import { ProductBrand } from "@/middleware/models/product-master/ProductBrand";
import { ProductSize } from "@/middleware/models/product-master/ProductSize";
import { ProductClassification } from "@/middleware/models/product-master/ProductClassification";
import { ProductCategory } from "@/middleware/models/product-master/ProductCategory";
import { ProductFabric } from "@/middleware/models/product-master/ProductFabric";
import { HsnCode } from "@/middleware/models/product-master/HsnCode";

import { z } from "zod";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductCardGrid } from "@/components/product-card-grid";
import { ProductTable } from "@/components/product-table";
import { ProductFormDialog } from "@/components/product-create-dialog";
import InfiniteScroll from "react-infinite-scroll-component";

import { useDropdownStore } from "@/stores/dropdownStore";
import useStore from "@/stores/authStore";
import useSearchStore from "@/stores/searchStore";

// Schema
const ProductSchema = z.object({
  sku: z.string().min(1, "SKU is required"),
  fnsku: z.string().optional(),
  name: z.string().min(1, "Name is required"),
  brand: z.number().min(1, "Brand is required"),
  category: z.number().min(1, "Category is required"),
  sub_category: z
    .number()
    .min(1, "Sub-category is required")
    .nullable()
    .refine((val) => val !== null, { message: "Sub-category is required" }),
  barcode: z.string().min(1, "Barcode is required"),
  asin: z.string().optional(),
  myntra_style_id: z.string().optional(),
  nykaa_style_id: z.string().optional(),
  nykaa_fashion_style_id: z.string().optional(),
  color: z.string().min(1, "Color is required"),
  size: z.number().min(1, "Size is required"),
  hsn: z.number().min(1, "HSN code is required"),
  fabricIds: z.array(z.number()).min(1, "At least one fabric is required"),
  tagIds: z.array(z.number()).min(1, "At least one tag is required"),
  unit_of_measure: z.string().optional(),
  classification: z.number().optional(),
  material: z.string().optional(),
  weight: z.number().optional(),
  height_dimension: z.number().optional(),
  width_dimension: z.number().optional(),
  length_dimesnion: z.number().optional(),
  image_url: z.string().optional(),
  calculated_mrp: z.number().optional(),
  mrp: z.number().min(0, "Mrp is required"),
  cop: z.number().optional(),
  landing_price: z.number().optional(),
  cogs: z.number().optional(),
  description: z.string().optional(),
  remark: z.string().optional(),
});

export default function ProductsPage() {
  const router = useRouter();
  const role = useStore((state) => state.user?.role);
  const validationToken = useStore((state) => state.validationToken);
  const searchTerm = useSearchStore((state) => state.searchTerm);
  const [UploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [noProducts, setNoProducts] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"card" | "table">("table");
  const { hasLoaded, setDropdowns, setHasLoaded } = useDropdownStore();

  // Pagination state
  const [page, setPage] = useState<number>(1);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const [totalItems, setTotalItems] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(0);
  const PER_PAGE = 12; // Number of items per page

  // Show Print label Button
  const [showPrintLabelButton, setShowPrintLabelButton] = useState<number[]>([]);
  const handlePrintLabelCheckboxChange = (id: number, checked: boolean) => {
    if (checked) {
      setShowPrintLabelButton((prev) => [...prev, id]);
    } else {
      setShowPrintLabelButton((prev) =>
        prev.filter((selectedId) => selectedId != id)
      );
    }
  };

  // Show Print label Dialog Box
  const [showPrintLabelDialog, setShowPrintLabelDialog] = useState(false);

  // For create product form
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [brands, setBrands] = useState<ProductBrand[]>([]);
  const [sizes, setSizes] = useState<ProductSize[]>([]);
  const [hsnCodes, setHsnCodes] = useState<HsnCode[]>([]);
  const [classification, setClassification] = useState<ProductClassification[]>([]);
  const [subCategories, setSubCategories] = useState<ProductSubCategory[]>([]);
  const [fabrics, setFabrics] = useState<ProductFabric[]>([]);
  const [tags, setTags] = useState<Array<{ value: string; label: string }>>([]);
  const numericFields = [
    "mrp",
    "cop",
    "weight",
    "height_dimension",
    "width_dimension",
    "length_dimesnion",
    "calculated_mrp",
    "landing_price",
    "cogs",
  ];
  const dropdownNumericFields = [
    "brand",
    "category",
    "sub_category",
    "size",
    "hsn",
    "classification",
  ];
  const otherFields = [
    "barcode",
    "color",
    "material",
    "name",
    "sku",
    "fnsku",
    "unit_of_measure",
    "asin",
    "myntra_style_id",
    "nykaa_style_id",
    "nykaa_fashion_style_id",
  ];
  const textboxFields = ["description", "remark"];

  const initialState = Object.fromEntries(
    otherFields.map((field) => [field, numericFields.includes(field) ? 0 : ""])
  );

  const [formState, setFormState] = useState<any>({
    ...initialState,
    brand: 0,
    category: 0,
    sub_category: 0,
    size: 0,
    hsn: 0,
    classification: 0,
    fabricIds: [],
    tagIds: [],
  });

  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const productIdRef = useRef<number | null | undefined>(null);

  // as we have shopify urls and not local endpoints
  // const getFullImageUrl = (path: string) => `${OpenAPI.BASE}${path}`;
  const getFullImageUrl = (path: string) => `${path}`;

  const loadInitialData = async (term = "") => {
    setIsLoading(true);
    const valid = await validationToken();

    if (!valid) {
      router.push("/auth/login");
      return;
    }

    try {
      setProducts([]);
      setPage(1);

      const res = await ProductsService.getProducts(1, PER_PAGE, term);

      if (res.products && res.products.length > 0) {
        setProducts(res.products);
        setNoProducts(false); // There are products, set noProducts to false
        if (res.pagination) {
          setTotalItems(res.pagination.total_items);
          setTotalPages(res.pagination.total_pages);
          setHasMore(res.pagination.has_next);
        }
      } else {
        setNoProducts(true); // No products found, set noProducts to true
        setHasMore(false);
      }
    } catch (error: any) {
      if (error.status === 204) {
        setNoProducts(true);
        setHasMore(false);
      } else {
        console.log(error);
        toast.error("No products found");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const loadMoreData = async () => {
    if (!hasMore || isLoading) return;

    const nextPage = page + 1;
    setIsLoading(true);

    try {
      const res = await ProductsService.getProducts(nextPage, PER_PAGE, searchTerm);

      if (res.products && res.products.length > 0) {
        setProducts((prev) => [...prev, ...res.products!]);
        setPage(nextPage);
        if (res.pagination) {
          setHasMore(res.pagination.has_next);
        } else {
          setHasMore(false);
        }
      } else {
        setHasMore(false);
      }
    } catch (error) {
      console.error("Failed to fetch more products", error);
      toast.error("Failed to load more products");
      setHasMore(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    try {
      const res = await ProductsService.postProductBulkImport(file);
      console.log(res);
      toast.success("Products were imported successfully");

      await loadInitialData();
    } catch (error) {
      console.error(error);
      toast.error("Failed to import products");
    }
  };

  const handleSaveProduct = async () => {
    const result = ProductSchema.safeParse(formState);
    if (!result.success) {
      toast.error(result.error.errors[0].message);
      return;
    }

    try {
      const newProduct = await ProductsService.postProductCreate(formState);
      productIdRef.current = newProduct.id;

      if (productIdRef.current && selectedImages.length > 0) {
        const imageUploadResponse =
          await ProductsImageService.postProductImageImages(
            productIdRef.current,
            selectedImages
          );

        const uploadedImageUrls = imageUploadResponse.image_urls.join(",");

        await ProductsService.patchProductEdit({
          id: productIdRef.current,
          image_url: uploadedImageUrls,
        });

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
        hsn: 0,
        classification: 0,
        fabricIds: [],
        tagIds: [],
      });
      setSelectedImages([]);
      setImagePreviews([]);
      await loadInitialData();
    } catch (error: any) {
      toast.error("Failed to save product");
      console.error("Error saving product or images:", error);
    }
  };

  const filteredProducts = products;

  // Reset search and reload when search term changes
  useEffect(() => {
    if (searchTerm.trim().length > 0) {
      // When searching, we only filter the already loaded products
      // We could implement server-side search in a future enhancement
    } else if (products.length > 0) {
      // If we clear the search and already have products, we don't need to reload
    } else {
      // If we clear the search and don't have products, load initial data
      loadInitialData();
    }
  }, [searchTerm]);

  // Load all Dropdowns once
  useEffect(() => {
    if (hasLoaded) return;

    const loadDropdownData = async () => {
      const [globalbrands, globalhsnCodes, globalclassifications] =
        await Promise.all([
          ProductBrandsService.getBrands(),
          HsnCodesService.getCodes(),
          ProductClassificationsService.getClassifications(),
        ]);

      setDropdowns({ globalbrands, globalhsnCodes, globalclassifications });
      setHasLoaded(true);
    };

    loadDropdownData();
  }, [hasLoaded]);

  useEffect(() => {
    loadInitialData(searchTerm.trim());
  }, [searchTerm]);

  const handleViewProduct = (productId: number | undefined) => {
    if (productId === undefined) {
      router.push(notFound());
    }
    router.push(`/product-master/products/${productId}`);
  };

  useEffect(() => {
    const loadDropdowns = async () => {
      const [cats, brs, szs, hsn, cls, fabs] = await Promise.all([
        ProductCategoriesService.getProductCategories(),
        ProductBrandsService.getBrands(),
        ProductSizesService.getSizes(),
        HsnCodesService.getCodes(),
        ProductClassificationsService.getClassifications(),
        ProductFabricsService.getProductFabrics(),
      ]);
      setCategories(cats);
      setBrands(brs);
      setSizes(szs);
      setHsnCodes(hsn);
      setClassification(cls);
      setFabrics(fabs);
    };
    loadDropdowns();
  }, []);

  useEffect(() => {
    if (formState.category) {
      ProductSubCategoriesService.postProductSubCategories(formState.category).then(
        (response) => {
          const subs = response || [];
          setSubCategories(subs);
          setFormState((prev: any) => ({
            ...prev,
            sub_category: subs.length ? undefined : null,
          }));
        }
      );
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

    // Update the formState when tags change
    if (field === "tagIds") {
      setFormState((prev: any) => ({
        ...prev,
        tagIds: value,
      }));
    }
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

  // Loading indicator component
  const LoadingIndicator = () => (
    <div className="flex justify-center p-4">
      <div className="w-8 h-8 rounded-full border-4 border-gray-200 border-t-black-500 animate-spin"></div>
    </div>
  );

  // Container for table view with scroll tracking
  const TableContainer = () => (
    <div className="flex flex-col">
      <ProductTable
        products={filteredProducts}
        categories={categories}
        brands={brands}
        sub_category={subCategories}
        sizes={sizes}
        hsn_code={hsnCodes}
        selectedProductIds={showPrintLabelButton}
        onViewProduct={handleViewProduct}
        onToggleProductSelection={handlePrintLabelCheckboxChange}
        hasMore={hasMore}
        onLoadMore={loadMoreData}
        isLoading={isLoading}
      />
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col">
      <main className="flex-1 container py-4 md:py-8">
        <div className="flex flex-col md:flex-row md:justify-between md:items-center mb-4 md:mb-6 sticky top-16 z-40 py-2 bg-background gap-3">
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
                checked={viewMode === "table"}
                onCheckedChange={(checked) =>
                  setViewMode(checked ? "table" : "card")
                }
              />
              <List
                size={18}
                className={
                  viewMode === "table" ? "text-primary" : "text-muted-foreground"
                }
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            {showPrintLabelButton.length > 0 && (
              <Button
                onClick={() => {
                  setShowPrintLabelDialog(true);
                }}
              >
                Print Label
              </Button>
            )}
            {role !== undefined && role === 1 && (
              <Button onClick={() => setUploadDialogOpen(true)}>Bulk Upload</Button>
            )}
            <UploadFileDialog
              onUpload={handleFileUpload}
              open={UploadDialogOpen}
              setOpen={setUploadDialogOpen}
            />
            {/*Dialog to create new products*/}
            <ProductFormDialog
              open={dialogOpen}
              setOpen={setDialogOpen}
              formState={formState}
              handleFormChange={handleFormChange}
              handleImageChange={handleImageChange}
              handleSave={handleSaveProduct}
              imagePreviews={imagePreviews}
              tags={tags}
              setTags={setTags}
              fabrics={fabrics}
              setFabrics={setFabrics}
              categories={categories}
              subCategories={subCategories}
              brands={brands}
              sizes={sizes}
              hsnCodes={hsnCodes}
              classification={classification}
              fields={{
                other: otherFields,
                numeric: numericFields,
                textbox: textboxFields,
              }}
            />
            {/* Dialog of Print Labels */}
            <Dialog
              open={showPrintLabelDialog}
              onOpenChange={setShowPrintLabelDialog}
            >
              <DialogContent
                aria-describedby="print-label-dialog"
                className="max-w-full sm:max-w-[95vw] md:max-w-7xl p-0 h-[90vh] md:h-auto"
              >
                <PrintLabelDialog
                  selectedIds={showPrintLabelButton}
                  setSelectedIds={setShowPrintLabelButton}
                  onclose={() => setShowPrintLabelDialog(false)}
                />
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {isLoading && products.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {[...Array(6)].map((_, i) => (
              <Card
                key={i}
                className="flex flex-col overflow-hidden rounded-lg md:rounded-2xl shadow-sm"
              >
                <div className="p-3 md:p-4">
                  <Skeleton className="rounded-lg md:rounded-xl h-32 md:h-48 w-full" />
                </div>
                <CardContent className="flex-1 space-y-2 pt-0">
                  <Skeleton className="h-4 md:h-5 w-3/4" />
                  <Skeleton className="h-3 md:h-4 w-1/2" />
                  <Skeleton className="h-4 md:h-5 w-1/3" />
                </CardContent>
                <CardFooter className="justify-end pt-1 pb-3 md:pt-2 md:pb-4">
                  <Skeleton className="h-7 md:h-8 w-20" />
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : noProducts ? (
          <div className="text-center py-12 md:py-20 space-y-4">
            <PackageX className="mx-auto h-8 w-8 md:h-10 md:w-10 text-gray-400" />
            <p className="text-muted-foreground text-base md:text-lg">
              No products in the database.
            </p>
            <Button variant="secondary" onClick={() => loadInitialData()}>
              Reload
            </Button>
          </div>
        ) : viewMode === "card" ? (
          <InfiniteScroll
            dataLength={filteredProducts.length}
            next={loadMoreData}
            hasMore={hasMore}
            loader={
              <p className="text-center text-muted-foreground py-4">
                Loading more products...
              </p>
            }
            endMessage={
              <p className="text-center text-muted-foreground py-4">
                {filteredProducts.length > 0
                  ? "That's all the products!"
                  : "No products match your search."}
              </p>
            }
            scrollThreshold={0.9}
          >
            <ProductCardGrid
              products={filteredProducts}
              isLoading={isLoading}
              onViewProduct={handleViewProduct}
              getImageUrl={getFullImageUrl}
            />
          </InfiniteScroll>
        ) : (
          // Table view without using InfiniteScroll component
          <TableContainer />
        )}
      </main>
      <Footer />
    </div>
  );
}

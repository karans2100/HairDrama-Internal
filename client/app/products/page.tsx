"use client";
import { useEffect, useState, useMemo, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import useStore from "@/stores/authStore";
import useSearchStore from "@/stores/searchStore";
import { MultiSelectTag } from "@/components/ui/tags";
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
import { PackageX, LayoutGrid, List, ImagePlus } from "lucide-react";
import {
    Carousel,
    CarouselContent,
    CarouselItem,
    CarouselNext,
    CarouselPrevious,
} from "@/components/ui/carousel";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { PrintLabelDialog } from "@/components/print-label-dialog";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { MultiSelect } from "@/components/ui/multi-select";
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
import { Product } from "@/middleware";
import { ProductBrand } from "@/middleware/models/ProductBrand";
import { ProductSize } from "@/middleware/models/ProductSize";
import { ProductClassificationResponse } from "@/middleware/models/ProductClassification";
import { ProductCategory } from "@/middleware";
import { HsnCode } from "@/middleware/models/HsnCode";
import { ProductTag } from "@/middleware/models/ProductTag";
import { z } from "zod";
import { toast } from "sonner";
import { OpenAPI } from "@/middleware";
import { Combobox } from "@/components/ui/combobox";
import { Textarea } from "@/components/ui/textarea";
import { ProductFabric } from "@/middleware/models/ProductFabric";
import { Toaster } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";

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
    landing_price: z.number().optional(),
    cogs: z.number().optional(),
    base_cost: z.number().optional(),
    description: z.string().optional(),
    remark: z.string().optional(),
});

export default function ProductsPage() {
    const router = useRouter();
    const validationToken = useStore((state) => state.validationToken);
    const searchTerm = useSearchStore((state) => state.searchTerm);

    const [products, setProducts] = useState<Product[]>([]);
    const [noProducts, setNoProducts] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [viewMode, setViewMode] = useState<"card" | "table">("table");
    const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});

    // Show Print label Button
    const [showPrintLabelButton, setShowPrintLabelButton] = useState<number[]>([]);
    const handlePrintLabelCheckboxChange = (id: number, checked: boolean) => {
        if (checked) {
            setShowPrintLabelButton((prev) => [...prev, id]);
        } else {
            setShowPrintLabelButton((prev) => prev.filter((selectedId) => selectedId != id));
        }
    };

    // Show Print label Dialog Box
    const [showPrintLabelDialog, setShowPrintLabelDialog] = useState(false);

    // For create product form
    const [categories, setCategories] = useState<ProductCategory[]>([]);
    const [brands, setBrands] = useState<ProductBrand[]>([]);
    const [sizes, setSizes] = useState<ProductSize[]>([]);
    const [hsnCodes, setHsnCodes] = useState<HsnCode[]>([]);
    const [classification, setClassification] = useState<ProductClassificationResponse[]>([]);
    const [subCategories, setSubCategories] = useState<{ id: number; code: string }[]>([]);
    const [fabrics, setFabrics] = useState<ProductFabric[]>([]);
    const [tags, setTags] = useState<ProductTag[]>([]);
    const numericFields = [
        "weight",
        "height_dimension",
        "width_dimension",
        "length_dimesnion",
        "calculated_mrp",
        "landing_price",
        "cogs",
        "cost_price",
        "base_cost",
    ];
    const dropdownNumericFields = [
        "brand",
        "category",
        "sub_category",
        "size",
        "hsnCode",
        "classification",
    ];
    const otherFields = ["barcode", "color", "material", "name", "sku", "unit_of_measure"];
    const textboxFields = ["description", "remark"];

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
        classification: 0,
        fabricIds: [],
        tagIds: [],
    });

    const [selectedImages, setSelectedImages] = useState<File[]>([]);
    const [imagePreviews, setImagePreviews] = useState<string[]>([]);
    const productIdRef = useRef<number | null | undefined>(null);
    const getFullImageUrl = (path: string) => `${OpenAPI.BASE}${path}`;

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
            const newProduct = await ProductsService.postProductCreate(formState);
            productIdRef.current = newProduct.id;

            if (productIdRef.current && selectedImages.length > 0) {
                const imageUploadResponse = await ProductsImageService.postProductImageImages(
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
                hsnCode: 0,
                classification: 0,
                fabricIds: [],
                tagIds: [],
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
                (product.sku ?? "").toLowerCase().includes(term)
        );
    }, [products, searchTerm]);

    useEffect(() => {
        loadData();
    }, []);

    const handleViewProduct = (productId: number) => {
        router.push(`/products/${productId}`);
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
                (subs) => {
                    setSubCategories(subs || []);
                    setFormState((prev: any) => ({
                        ...prev,
                        sub_category: subs?.length ? undefined : null,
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
        const isNumeric = numericFields.includes(field) || dropdownNumericFields.includes(field);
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
    const renderCardView = () => (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
            {filteredProducts.map((product) => (
                <Card
                    key={product.id}
                    className="flex flex-col overflow-hidden rounded-lg md:rounded-2xl shadow-sm hover:shadow-md transition-shadow cursor-pointer"
                    onClick={() => product.id && handleViewProduct(product.id)}
                >
                    <div className="p-3 md:p-4">
                        <div className="relative w-full aspect-[4/3] rounded-lg md:rounded-xl overflow-hidden bg-gray-100 flex items-center justify-center">
                            {product.image_url ? (
                                <img
                                    src={getFullImageUrl(product.image_url.split(",")[0])}
                                    alt={product.name}
                                    className="absolute inset-0 w-full h-full object-cover"
                                />
                            ) : (
                                <div className="text-gray-400 text-sm z-10">No Image</div>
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
                        <p className="text-sm md:text-base font-bold">₹{product.calculated_mrp}</p>
                    </CardContent>
                </Card>
            ))}
        </div>
    );

    const renderTableView = () => {
        // Get category and brand names for the table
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

        return (
            <div className="rounded-md border overflow-hidden">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Select</TableHead>
                            <TableHead>Name</TableHead>
                            <TableHead>SKU</TableHead>
                            <TableHead>Category</TableHead>
                            <TableHead>Brand</TableHead>
                            <TableHead className="text-right">Price</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredProducts.length === 0 ? (
                            <TableRow>
                                <TableCell
                                    colSpan={5}
                                    className="text-center py-4 text-muted-foreground"
                                >
                                    No products match your search.
                                </TableCell>
                            </TableRow>
                        ) : (
                            filteredProducts.map((product) => (
                                <TableRow
                                    key={product.id}
                                    className="cursor-pointer hover:bg-muted/50"
                                    onClick={() => product.id && handleViewProduct(product.id)}
                                >
                                    <TableCell>
                                        <Checkbox
                                            checked={showPrintLabelButton.includes(product.id)}
                                            onCheckedChange={(checked) =>
                                                handlePrintLabelCheckboxChange(
                                                    product.id,
                                                    Boolean(checked)
                                                )
                                            }
                                            onClick={(e) => {
                                                e.stopPropagation();
                                            }}
                                        />
                                    </TableCell>
                                    <TableCell className="font-medium">{product.name}</TableCell>
                                    <TableCell>{product.sku}</TableCell>
                                    <TableCell>{getCategoryName(product.category)}</TableCell>
                                    <TableCell>{getBrandName(product.brand)}</TableCell>
                                    <TableCell className="text-right">
                                        ₹{product.calculated_mrp}
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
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
                        {showPrintLabelButton.length > 0 && (
                            <Button
                                onClick={() => {
                                    setShowPrintLabelDialog(true);
                                }}
                            >
                                Print Label
                            </Button>
                        )}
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
                                            {otherFields.map((field) => (
                                                <div className="space-y-2" key={field}>
                                                    <Label htmlFor={field}>
                                                        {field
                                                            .replace(/_/g, " ")
                                                            .replace(/\b\w/g, (l) =>
                                                                l.toUpperCase()
                                                            )}
                                                    </Label>
                                                    <Input
                                                        id={field}
                                                        value={formState[field] ?? ""}
                                                        onChange={(e) =>
                                                            handleFormChange(field, e.target.value)
                                                        }
                                                    />
                                                </div>
                                            ))}
                                        </div>
                                        {/* numericFields in a responsive grid */}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            {numericFields.map((field) => (
                                                <div className="space-y-2" key={field}>
                                                    <Label htmlFor={field}>
                                                        {field
                                                            .replace(/_/g, " ")
                                                            .replace(/\b\w/g, (l) =>
                                                                l.toUpperCase()
                                                            )}
                                                    </Label>
                                                    <Input
                                                        id={field}
                                                        type="number"
                                                        value={formState[field] ?? 0}
                                                        onChange={(e) =>
                                                            handleFormChange(field, e.target.value)
                                                        }
                                                    />
                                                </div>
                                            ))}
                                        </div>
                                        {/* textbox fields */}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            {textboxFields.map((field) => (
                                                <div className="space-y-2" key={field}>
                                                    <Label htmlFor={field}>
                                                        {field
                                                            .replace(/_/g, " ")
                                                            .replace(/\b\w/g, (l) =>
                                                                l.toUpperCase()
                                                            )}
                                                    </Label>
                                                    <Textarea
                                                        id={field}
                                                        value={formState[field] ?? ""}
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
                                            {imagePreviews.length > 0 ? (
                                                <div className="relative w-full">
                                                    <Carousel>
                                                        <CarouselContent>
                                                            {imagePreviews.map((preview, index) => (
                                                                <CarouselItem
                                                                    key={index}
                                                                    className="relative"
                                                                >
                                                                    <div className="h-40 rounded-xl flex items-center justify-center">
                                                                        <img
                                                                            src={preview}
                                                                            alt={`Preview ${
                                                                                index + 1
                                                                            }`}
                                                                            className="object-contain h-full w-full rounded-xl"
                                                                        />
                                                                    </div>
                                                                </CarouselItem>
                                                            ))}
                                                        </CarouselContent>
                                                        {imagePreviews.length > 1 && (
                                                            <>
                                                                <CarouselPrevious className="absolute top-1/2 left-0 transform -translate-y-1/2" />
                                                                <CarouselNext className="absolute top-1/2 right-0 transform -translate-y-1/2" />
                                                            </>
                                                        )}
                                                    </Carousel>
                                                </div>
                                            ) : (
                                                <div className="flex items-center justify-center h-48 bg-muted rounded-md">
                                                    <p className="text-muted-foreground">
                                                        No images available
                                                    </p>
                                                </div>
                                            )}
                                        </div>

                                        {/* Add a bit of spacing using pt-2 */}
                                        <div className="pt-2">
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
                                            <label>Tags</label>
                                            <MultiSelectTag
                                                selected={tags}
                                                onChange={(newTags) => {
                                                    const values = newTags.map((item) =>
                                                        Number(item.value)
                                                    );

                                                    setTags(newTags);
                                                    handleFormChange("tagIds", values); // Update the form state with selected tags
                                                }}
                                                options={tags.map((tag) => ({
                                                    value: tag.id,
                                                    label: tag.name,
                                                }))}
                                            />
                                        </div>
                                        <div className="space-y-4">
                                            <Label>Fabrics</Label>
                                            <MultiSelect
                                                options={fabrics.map((f) => ({
                                                    label: f.name,
                                                    value: f.id.toString(),
                                                }))}
                                                selected={formState.fabricIds.map((id) => ({
                                                    label:
                                                        fabrics.find((f) => f.id === id)?.name ||
                                                        "",
                                                    value: id.toString(),
                                                }))}
                                                onChange={(selectedOptions) =>
                                                    setFormState((prev) => ({
                                                        ...prev,
                                                        fabricIds: selectedOptions.map((option) =>
                                                            Number(option.value)
                                                        ),
                                                    }))
                                                }
                                                placeholder="Select fabrics..."
                                            />
                                            <div className="space-y-2">
                                                <Label>Category</Label>
                                                <Combobox
                                                    options={categories.map((cat) => ({
                                                        value: String(cat.id),
                                                        label: cat.code,
                                                    }))}
                                                    value={
                                                        formState.category
                                                            ? String(formState.category)
                                                            : ""
                                                    }
                                                    onChange={(value) =>
                                                        handleFormChange("category", value)
                                                    }
                                                    placeholder="Select category"
                                                    searchPlaceholder="Search categories..."
                                                    widthClass="w-full"
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <Label>Sub Category</Label>
                                                <Combobox
                                                    options={subCategories.map((sub) => ({
                                                        value: String(sub.id),
                                                        label: sub.code,
                                                    }))}
                                                    value={
                                                        formState.sub_category
                                                            ? String(formState.sub_category)
                                                            : ""
                                                    }
                                                    onChange={(value) =>
                                                        handleFormChange("sub_category", value)
                                                    }
                                                    placeholder="Select sub category"
                                                    searchPlaceholder="Search subcategories..."
                                                    disabled={
                                                        !formState.category ||
                                                        subCategories.length === 0
                                                    }
                                                    widthClass="w-full"
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <Label>Brand</Label>
                                                <Combobox
                                                    options={brands.map((brand) => ({
                                                        value: String(brand.id),
                                                        label: brand.name,
                                                    }))}
                                                    value={
                                                        formState.brand
                                                            ? String(formState.brand)
                                                            : ""
                                                    }
                                                    onChange={(value) =>
                                                        handleFormChange("brand", value)
                                                    }
                                                    placeholder="Select brand"
                                                    searchPlaceholder="Search brands..."
                                                    widthClass="w-full"
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <Label>Size</Label>
                                                <Combobox
                                                    options={sizes.map((size) => ({
                                                        value: String(size.id),
                                                        label: size.name,
                                                    }))}
                                                    value={
                                                        formState.size ? String(formState.size) : ""
                                                    }
                                                    onChange={(value) =>
                                                        handleFormChange("size", value)
                                                    }
                                                    placeholder="Select size"
                                                    searchPlaceholder="Search sizes..."
                                                    widthClass="w-full"
                                                />
                                            </div>

                                            <div className="space-y-2">
                                                <Label>HSN</Label>
                                                <Combobox
                                                    options={hsnCodes.map((hsn) => ({
                                                        value: String(hsn.id),
                                                        label: `${hsn.code} - ${hsn.tax}%`,
                                                    }))}
                                                    value={
                                                        formState.hsnCode
                                                            ? String(formState.hsnCode)
                                                            : ""
                                                    }
                                                    onChange={(value) =>
                                                        handleFormChange("hsnCode", value)
                                                    }
                                                    placeholder="Select HSN code"
                                                    searchPlaceholder="Search HSN codes..."
                                                    widthClass="w-full"
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label>Classification</Label>
                                                <Combobox
                                                    options={classification.map((cls) => ({
                                                        value: String(cls.id),
                                                        label: cls.name,
                                                    }))}
                                                    value={
                                                        formState.classification
                                                            ? String(formState.classification)
                                                            : ""
                                                    }
                                                    onChange={(value) =>
                                                        handleFormChange("classification", value)
                                                    }
                                                    placeholder="Select Classification"
                                                    searchPlaceholder="Search Classification..."
                                                    widthClass="w-full"
                                                />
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

                    {/* Dialog of Print Labels */}
                    <Dialog open={showPrintLabelDialog} onOpenChange={setShowPrintLabelDialog}>
                        <DialogContent
                            aria-describedby="print-label-dialog"
                            className="max-w-full sm:max-w-[90vw] md:max-w-5xl p-0 h-[90vh] md:h-auto"
                        >
                            <PrintLabelDialog
                                selectedIds={showPrintLabelButton}
                                setSelectedIds={setShowPrintLabelButton}
                                onclose={() => setShowPrintLabelDialog(false)}
                            />
                        </DialogContent>
                    </Dialog>
                </div>

                {isLoading ? (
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
                        <Button variant="secondary" onClick={loadData}>
                            Reload
                        </Button>
                    </div>
                ) : viewMode === "card" ? (
                    renderCardView()
                ) : (
                    renderTableView()
                )}
            </main>
            <Footer />
        </div>
    );
}

import { ChangeEvent, FC } from "react";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import useStore from "@/stores/authStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MultiSelect } from "@/components/ui/multi-select";
import { MultiSelectTag } from "@/components/ui/tags";
import { Combobox } from "@/components/ui/combobox";

import { ProductFabric } from "@/middleware/models/product-master/ProductFabric";
import { ProductCategory } from "@/middleware/models/product-master/ProductCategory";
import { ProductSubCategory } from "@/middleware/models/product-master/ProductSubCategory";
import { ProductSize } from "@/middleware/models/product-master/ProductSize";
import { ProductBrand } from "@/middleware/models/product-master/ProductBrand";
import { HsnCode } from "@/middleware/models/product-master/HsnCode";
import { ProductClassification } from "@/middleware/models/product-master/ProductClassification";

type Option = { value: string; label: string };

interface ProductFormState {
  [key: string]: any;
  tagIds?: number[];
  fabricIds?: number[];
  category?: number;
  sub_category?: number;
  brand?: number;
  size?: number;
  hsn?: number;
  classification?: number;
}

interface ProductFormDialogProps {
  open: boolean;
  setOpen: (open: boolean) => void;
  formState: ProductFormState;
  handleFormChange: (key: string, value: any) => void;
  handleImageChange: (e: ChangeEvent<HTMLInputElement>) => void;
  handleSave: () => void;
  imagePreviews: string[];

  tags: Option[];
  setTags: (tags: Option[]) => void;
  fabrics: ProductFabric[];
  setFabrics: (fabrics: ProductFabric[]) => void;
  categories: ProductCategory[];
  subCategories: ProductSubCategory[];
  brands: ProductBrand[];
  sizes: ProductSize[];
  hsnCodes: HsnCode[];
  classification: ProductClassification[];

  fields: {
    other: string[];
    numeric: string[];
    textbox: string[];
  };
}

const REQUIRED_FIELDS = ["name", "sku", "mrp", "cop"];

export const ProductFormDialog: FC<ProductFormDialogProps> = ({
  open,
  setOpen,
  formState,
  handleFormChange,
  handleImageChange,
  handleSave,
  fabrics,
  categories,
  subCategories,
  brands,
  sizes,
  hsnCodes,
  classification,
  fields,
}) => {
  const role = useStore((state) => state.user?.role);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {role === 1 && <Button>Create Product</Button>}
      </DialogTrigger>

      <DialogContent className="max-w-full sm:max-w-[90vw] md:max-w-5xl p-0 h-[90vh] md:h-auto">
        <div className="border-b px-4 md:px-6 py-3 md:py-4 flex items-center justify-between">
          <DialogTitle className="text-base md:text-lg font-semibold">
            Create New Product
          </DialogTitle>
        </div>

        <div className="overflow-y-auto max-h-[calc(90vh-8rem)] md:max-h-[70vh]">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Left Panel */}
            <div className="col-span-1 md:col-span-2 px-4 md:px-6 py-4 space-y-4">
              {/* Top two-column layout for required fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Left column: SKU, MRP */}
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="sku" className="required">
                      SKU
                    </Label>
                    <Input
                      id="sku"
                      type="text"
                      value={formState["sku"] ?? ""}
                      onChange={(e) => handleFormChange("sku", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="mrp" className="required">
                      MRP
                    </Label>
                    <Input
                      id="mrp"
                      type="number"
                      value={formState["mrp"] ?? ""}
                      onChange={(e) => handleFormChange("mrp", e.target.value)}
                    />
                  </div>
                </div>

                {/* Middle column: Name, COP */}
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name" className="required">
                      Name
                    </Label>
                    <Input
                      id="name"
                      type="text"
                      value={formState["name"] ?? ""}
                      onChange={(e) => handleFormChange("name", e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="cop" className="required">
                      COP
                    </Label>
                    <Input
                      id="cop"
                      type="number"
                      value={formState["cop"] ?? ""}
                      onChange={(e) => handleFormChange("cop", e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* Other dynamic fields from config */}
              {["other", "numeric", "textbox"].map((group) =>
                fields[group as keyof typeof fields]?.length ? (
                  <div
                    className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                    key={group}
                  >
                    {fields[group as keyof typeof fields]
                      .filter(
                        (field) => !["sku", "mrp", "name", "cop"].includes(field)
                      )
                      .map((field) => (
                        <div className="space-y-2" key={field}>
                          <Label
                            htmlFor={field}
                            className={
                              ["sku", "mrp", "name", "cop"].includes(field)
                                ? "required"
                                : ""
                            }
                          >
                            {field
                              .replace(/_/g, " ")
                              .replace(/\b\w/g, (l) => l.toUpperCase())}
                          </Label>
                          {group === "textbox" ? (
                            <Textarea
                              id={field}
                              value={formState[field] ?? ""}
                              onChange={(e) =>
                                handleFormChange(field, e.target.value)
                              }
                            />
                          ) : (
                            <Input
                              id={field}
                              type={group === "numeric" ? "number" : "text"}
                              value={formState[field] ?? ""}
                              onChange={(e) =>
                                handleFormChange(field, e.target.value)
                              }
                            />
                          )}
                        </div>
                      ))}
                  </div>
                ) : null
              )}
            </div>
            {/* Right Panel */}
            <div className="col-span-1 px-4 md:px-6 py-4 md:border-l space-y-4">
              {/* Tags */}
              <div className="space-y-2">
                <Label>Tags</Label>
                <MultiSelectTag
                  selectedIds={formState.tagIds ?? []}
                  onChange={(selectedIds) =>
                    handleFormChange("tagIds", selectedIds)
                  }
                  placeholder="Select tags..."
                />
              </div>

              {/* Fabrics */}
              <div className="space-y-2">
                <Label>Fabrics</Label>
                <MultiSelect
                  options={fabrics.map((item) => ({
                    value: String(item.id),
                    label: `${item.code} - ${item.name}`,
                  }))}
                  selected={
                    formState.fabricIds?.map((id: number) => {
                      const fabric = fabrics.find((f) => f.id === id);
                      return {
                        value: String(id),
                        label: fabric ? `${fabric.code} - ${fabric.name}` : "",
                      };
                    }) ?? []
                  }
                  onChange={(selected) =>
                    handleFormChange(
                      "fabricIds",
                      selected.map((s) => Number(s.value))
                    )
                  }
                  placeholder="Select fabrics..."
                />
              </div>

              {/* Combobox Dropdowns */}
              {[
                { label: "Category", name: "category", options: categories },
                {
                  label: "Sub Category",
                  name: "sub_category",
                  options: subCategories,
                },
                { label: "Brand", name: "brand", options: brands },
                { label: "Size", name: "size", options: sizes },
                {
                  label: "HSN",
                  name: "hsn",
                  options: hsnCodes.map((h) => ({
                    id: h.id,
                    name: `${h.code} - ${h.tax}%`,
                  })),
                },
                {
                  label: "Classification",
                  name: "classification",
                  options: classification,
                },
              ].map(({ label, name, options }) => (
                <div className="space-y-2" key={name}>
                  <Label>{label}</Label>
                  <Combobox
                    options={options.map((opt) => ({
                      value: String(opt.id),
                      label: (opt as any).name ?? (opt as any).code ?? "Unnamed",
                    }))}
                    value={formState[name] ? String(formState[name]) : ""}
                    onChange={(value) => handleFormChange(name, value)}
                    placeholder={`Select ${label}`}
                    searchPlaceholder={`Search ${label}`}
                    disabled={
                      name === "sub_category" &&
                      (!formState.category || formState.category === 0)
                    }
                    widthClass="w-full"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter className="px-4 md:px-6 py-3 md:py-4 border-t">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave}>Create</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

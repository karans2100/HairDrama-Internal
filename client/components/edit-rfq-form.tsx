"use client";

import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Inventory } from "@/middleware/models/procurement/Inventory";
import { Sku } from "@/middleware/models/procurement/Sku";
import { User } from "@/middleware/models/User";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Check, Eye, Minus, Pencil, Plus, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { convertDBDateFormat } from "@/middleware/functions/dataUpdate";
import { differenceInDays } from "date-fns";
import { RFQService } from "@/middleware/services/procurement/RFQService";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "./ui/form";
import { DatePicker } from "./ui/date-picker";
import { MultiSelect } from "./ui/multi-select";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { InventoryInfo } from "./ui/inventory-info";
import { OptimizedCombobox } from "./ui/optimized-combobox";
import { SkuVendorRFQBifurcation } from "@/middleware/models/procurement/SkuVendorRFQBifurcation.ts";

const rfqFormSchema = z.object({
  due_date: z.date({
    required_error: "RFQ Due Date is required",
    invalid_type_error: "Please select a valid date",
  }),
  vendor_code: z.string().min(1, "Vendor Code is required"),
  sku_bifurcation: z
    .array(
      z.object({
        sku_suggested: z.string().min(1, "SKU is required"),
        uom_suggested: z.string().min(1, "UOM is required"),
        rate_suggested: z.coerce
          .number()
          .min(0.01, "Rate is required and must be positive"),
        qty_suggested: z.coerce
          .number()
          .min(1, "Quantity is required and must be positive"),
        delivery_date_suggested: z
          .date({
            required_error: "Delivery Date is required",
            invalid_type_error: "Please select a valid date",
          })
          .optional(),
        payment_terms_suggested: z.string().min(1, "Payment Terms is required"),
      })
    )
    .min(1, "At least one row is required"),
});

interface EditRFQProps {
  rfqData: any;
  allVendors: Array<User>;
  allSkus: Array<Sku>;
  allInventory: Array<Inventory>;
  userRole: number | undefined;
  skuRfqBifurcation: Array<any>;
  skuVendorRfqBifurcation: Array<SkuVendorRFQBifurcation>;
}

type rfqForm = z.infer<typeof rfqFormSchema>;

export default function EditRFQForm({
  rfqData,
  allVendors,
  allSkus,
  allInventory,
  userRole,
  skuRfqBifurcation,
  skuVendorRfqBifurcation,
}: EditRFQProps) {
  const [openDialogIndex, setOpenDialogIndex] = useState<number | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isEditable, setIsEditable] = useState(false);
  const [updatedRfqData, setUpdatedRfqData] = useState(rfqData);
  const [updatedSkuRfqBifurcation, setUpdatedSkuRfqBifurfation] =
    useState(skuRfqBifurcation);
  const [updatedSkuVendorRfqBifurcation, setUpdatedSkuVendorRfqBifurcation] =
    useState(skuVendorRfqBifurcation);

  // Helper for default form state
  const defaultSkuItem = {
    sku_suggested: "",
    uom_suggested: "",
    rate_suggested: 0,
    qty_suggested: 0,
    delivery_date_suggested: undefined,
    payment_terms_suggested: "",
  };

  // Default Form State
  const initialDefaultFormState = useMemo(
    () => ({
      due_date: new Date(rfqData.due_date),
      vendor_code: rfqData.vendor_code,
      sku_bifurcation: skuRfqBifurcation.length
        ? skuRfqBifurcation.map((item) => ({
            ...defaultSkuItem,
            ...item,
          }))
        : [{ ...defaultSkuItem }],
    }),
    [rfqData, skuRfqBifurcation]
  );

  // Form Definition
  const form = useForm<rfqForm>({
    resolver: zodResolver(rfqFormSchema),
    defaultValues: initialDefaultFormState,
  });

  // Use Effect to update form data when changes are saved
  useEffect(() => {
    form.reset(initialDefaultFormState);
  }, [initialDefaultFormState, form.reset]);

  // Field Array for SKU Bifurcation
  const { fields: fieldsSku, insert: insertSku } = useFieldArray({
    control: form.control,
    name: "sku_bifurcation",
  });

  // Submit Handler
  const router = useRouter();
  async function onSubmit(values: rfqForm) {
    // Set Submitting True
    setIsSubmitting(true);

    const dataToSend = {
      ...values,
      due_date: convertDBDateFormat(values.due_date),
      sku_bifurcation: values.sku_bifurcation.map((sku) => ({
        ...sku,
        rate: Number(sku.rate_suggested.toFixed(2)),
        delivery_date: sku.delivery_date_suggested
          ? convertDBDateFormat(sku.delivery_date_suggested)
          : undefined,
      })),
    };
    console.log(dataToSend);

    // RFQService.postCreateRFQ(dataToSend).then((response) => {
    //   console.log(response);
    //   router.push("/procurement/rfqs");
    //   toast.success("RFQ Form submitted successfully!");
    //   setIsSubmitting(false);
    // });
  }

  // Handle form errors and show toasts
  const onError = (errors: any) => {
    // Show toast only for the first error
    const firstError = Object.entries(errors)[0];
    if (firstError) {
      const [field, error] = firstError as [string, any];
      toast.error(error.message || `${field} is required`);
    }
  };

  // Handle Smooth SKU Removal
  const handleRemoveSku = async (index: number) => {
    setIsRemoving(true);

    // Small delay to show submitting state
    await new Promise((resolve) => setTimeout(resolve, 150));

    const currentValues = form.getValues("sku_bifurcation");
    const newValues = currentValues.filter((_, i) => i !== index);

    // Use a more efficient update approach
    form.setValue("sku_bifurcation", newValues, {
      shouldValidate: false,
      shouldDirty: false,
    });

    // Minimal delay for re-registration
    requestAnimationFrame(() => {
      newValues.forEach((_, idx) => {
        form.register(`sku_bifurcation.${idx}.rate_suggested`);
        form.register(`sku_bifurcation.${idx}.qty_suggested`);
      });
      setIsRemoving(false);
    });
  };

  // Vendor Options
  const vendorOptions = useMemo(
    () =>
      allVendors.map((vendor: any) => ({
        label: vendor.name,
        value: vendor.id,
      })),
    [allVendors]
  );

  // Sku Options
  const skuOptions = useMemo(
    () =>
      allSkus.map((sku: any) => ({
        label: sku.code,
        value: sku.code,
      })),
    [allSkus]
  );

  // Sku Lookup for fast access
  const skuLookup = useMemo(
    () =>
      allSkus.reduce((acc: Record<string, any>, sku: any) => {
        acc[sku.code] = sku;
        return acc;
      }, {}),
    [allSkus]
  );

  // Vendor Lookup for fast access
  const vendorLookup = useMemo(
    () =>
      allVendors.reduce((acc: Record<string, any>, vendor: any) => {
        acc[vendor.id] = vendor.name;
        return acc;
      }, {}),
    [allVendors]
  );

  // Inventory Lookup for fast access
  const inventoryLookup = useMemo(
    () =>
      allInventory.reduce((acc: Record<string, any>, inventory: any) => {
        acc[inventory.sku] = inventory;
        return acc;
      }, {}),
    [allInventory]
  );

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit, onError)}
        className="space-y-8 m-4"
      >
        {/* Basic Action Buttons */}
        {isEditable && (userRole == 1 || userRole == rfqData.owner_id) ? (
          <div className="flex justify-end gap-4 m-6 mb-8">
            <Button
              type="button"
              className="w-40 text-base gap-2 border-red-600 text-red-600 hover:bg-red-50 dark:hover:bg-red-900"
              variant="outline"
              // Reset form to initial state and make it non editable
              onClick={() => {
                form.reset(initialDefaultFormState);
                setIsEditable(false);
              }}
            >
              <X className="w-4 h-4" />
              Cancel
            </Button>

            <Button
              type="button"
              className="w-40 text-base gap-2 bg-green-600 hover:bg-green-700 text-white dark:bg-green-500 dark:hover:bg-green-600"
              onClick={() => setIsEditable(false)}
            >
              <Check className="w-4 h-4" />
              Save
            </Button>
          </div>
        ) : (
          <div className="flex justify-end gap-4 m-6 mb-8">
            <Button
              type="button"
              className="w-40 text-base gap-2"
              variant="outline"
              onClick={() => setIsEditable(true)}
            >
              <Pencil className="w-4 h-4" />
              Edit
            </Button>

            <Button
              type="button"
              className="w-40 text-base gap-2 border-red-600 text-red-600 hover:bg-red-50 dark:hover:bg-red-900"
              variant="outline"
            >
              <Trash2 className="w-4 h-4" />
              Delete
            </Button>
          </div>
        )}

        {/* RFQ Created Information */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 w-full mt-6">
          {/* RFQ Owner */}
          <div className="w-full">RFQ Owner: {rfqData.owner}</div>

          {/* RFQ Date */}
          <div className="w-full">RFQ Created: {rfqData.created_at}</div>
        </div>

        {/* RFQ Basic Information Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4 w-full">
          {/* Due Date */}
          <div className="w-full">
            <FormField
              control={form.control}
              name="due_date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="required">RFQ Due Date</FormLabel>
                  <DatePicker
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="Select RFQ Due Date"
                    disabled={!isEditable}
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Vendor Codes */}
          <div className="w-full">
            <FormField
              control={form.control}
              name="vendor_code"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="required">Vendor Codes</FormLabel>
                  <MultiSelect
                    options={vendorOptions}
                    selected={
                      field.value
                        ? allVendors
                            .filter((vendor) =>
                              field.value.split(",").includes(String(vendor.id))
                            )
                            .map((vendor) => ({
                              value: String(vendor.id),
                              label: vendor.name,
                            }))
                        : []
                    }
                    onChange={(selectedOptions) => {
                      // Convert the array of selected Option objects into a comma-separated string of their values
                      const commaSeparatedValues = selectedOptions
                        .map((option) => option.value)
                        .join(",");
                      field.onChange(commaSeparatedValues);
                    }}
                    placeholder="Select Vendors..."
                    disabled={!isEditable}
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </div>

        {/* SKU Bifurcation Section */}
        <div className="space-y-4">
          <h3 className="text-lg font-medium">SKU Bifurcation</h3>
          {fieldsSku.map((field, index) => (
            <div key={field.id} className="border border-gray-400 rounded-lg ">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 p-4 items-end">
                {/* SKU */}
                <div className="w-full">
                  <FormField
                    control={form.control}
                    name={`sku_bifurcation.${index}.sku_suggested`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="required">
                          SKU (HDC Suggested)
                        </FormLabel>
                        <OptimizedCombobox
                          options={skuOptions}
                          value={field.value}
                          placeholder="Type at least 3 characters to search SKU"
                          disabled={!isEditable}
                          minSearchChars={3}
                          // Update UOM when SKU is selected
                          onChange={(selectedValue: string) => {
                            field.onChange(selectedValue);

                            // Find the selected SKU to get its UOM
                            const selectedSku = skuLookup[selectedValue];

                            // Update UOM
                            if (selectedSku) {
                              form.setValue(
                                `sku_bifurcation.${index}.uom_suggested`,
                                selectedSku.uom
                              );
                            } else {
                              form.setValue(
                                `sku_bifurcation.${index}.uom_suggested`,
                                ""
                              );
                            }
                          }}
                        />
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* UOM */}
                <div className="w-full">
                  <FormField
                    control={form.control}
                    name={`sku_bifurcation.${index}.uom_suggested`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="required">UOM</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Enter UOM"
                            {...field}
                            readOnly
                            disabled={!isEditable}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Rate */}
                <div className="w-full">
                  <FormField
                    control={form.control}
                    name={`sku_bifurcation.${index}.rate_suggested`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="required">
                          Rate (HDC Suggested)
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Enter Rate"
                            type="number"
                            {...field}
                            onChange={(e) => {
                              field.onChange(e);
                            }}
                            disabled={!isEditable}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Qty */}
                <div className="w-full">
                  <FormField
                    control={form.control}
                    name={`sku_bifurcation.${index}.qty_suggested`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="required">
                          Qty (HDC Suggested)
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Enter Qty"
                            type="number"
                            {...field}
                            onChange={(e) => {
                              field.onChange(e);
                            }}
                            disabled={!isEditable}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Delivery Date */}
                <div className="w-full">
                  <FormField
                    control={form.control}
                    name={`sku_bifurcation.${index}.delivery_date_suggested`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="required">
                          Delivery Date (HDC Suggested)
                        </FormLabel>
                        <DatePicker
                          value={field.value}
                          onChange={field.onChange}
                          placeholder="Select Delivery Date"
                          disabled={!isEditable}
                        />
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Payment Terms */}
                <div className="w-full">
                  <FormField
                    control={form.control}
                    name={`sku_bifurcation.${index}.payment_terms_suggested`}
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="required">
                          Payment Terms (HDC Suggested)
                        </FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Enter Payment Terms"
                            {...field}
                            disabled={!isEditable}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => insertSku(index + 1, defaultSkuItem)}
                    className="flex items-center justify-center p-2"
                    disabled={!isEditable}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                  {fieldsSku.length > 1 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        handleRemoveSku(index);
                      }}
                      disabled={isRemoving || !isEditable}
                      className="flex items-center justify-center p-2"
                    >
                      {isRemoving ? (
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-gray-900" />
                      ) : (
                        <Minus className="h-4 w-4" />
                      )}
                    </Button>
                  )}
                </div>

                {/* Display Inventory Data */}
                {form.watch(`sku_bifurcation.${index}.sku_suggested`) &&
                  (() => {
                    const currentSku = form.watch(
                      `sku_bifurcation.${index}.sku_suggested`
                    );

                    if (inventoryLookup[currentSku]) {
                      const updatedAt = new Date(
                        inventoryLookup[currentSku].updated_at
                      );
                      const daysAgo = differenceInDays(new Date(), updatedAt);

                      return (
                        <>
                          <div
                            className="flex flex-col gap-1 rounded-md px-3 py-2 font-medium 
             bg-yellow-200 text-yellow-900 
             dark:bg-yellow-300/10 dark:text-yellow-300 shadow-sm"
                          >
                            <div className="flex items-center gap-2">
                              <span>
                                Inventory:{" "}
                                {inventoryLookup[currentSku].total_quantity} (₹
                                {Number(
                                  inventoryLookup[currentSku].total_value.toFixed(0)
                                ).toLocaleString("en-IN")}
                                )
                              </span>
                              <Button
                                variant="ghost"
                                size="icon"
                                type="button"
                                onClick={() => setOpenDialogIndex(index)}
                              >
                                <Eye className="w-4 h-4" />
                              </Button>
                            </div>
                            <span className="text-[15px] text-yellow-800 dark:text-yellow-400">
                              Updated:{" "}
                              {daysAgo === 0
                                ? "Today"
                                : `${daysAgo} day${daysAgo > 1 ? "s" : ""} ago`}
                            </span>
                          </div>

                          <InventoryInfo
                            isOpen={openDialogIndex === index}
                            data={inventoryLookup[currentSku]}
                            onClose={() => setOpenDialogIndex(null)}
                          />
                        </>
                      );
                    }
                    return (
                      <div
                        className="rounded-md px-3 py-2 font-medium 
                    bg-yellow-200 text-yellow-900 
                    dark:bg-yellow-300/10 dark:text-yellow-300 shadow-sm"
                      >
                        No Inventory Data
                      </div>
                    );
                  })()}
              </div>

              <h4 className="p-4 text-violet-700 dark:text-violet-400">
                All Vendor Quotes
              </h4>

              {/* Vendor Quotes for each SKU */}
              {rfqData.vendor_code.split(",").map((vendor: any) => (
                <div
                  className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 p-4 items-end"
                  key={vendor}
                >
                  {/* Vendor Name */}
                  <div className="w-full">Vendor: {vendorLookup[vendor]}</div>

                  {/* Rate */}
                  <div className="w-full">
                    <FormField
                      control={form.control}
                      name={`sku_bifurcation.${index}.rate_suggested`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Rate</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Enter Rate"
                              type="number"
                              {...field}
                              onChange={(e) => {
                                field.onChange(e);
                              }}
                              disabled={!isEditable}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Qty */}
                  <div className="w-full">
                    <FormField
                      control={form.control}
                      name={`sku_bifurcation.${index}.qty_suggested`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Qty</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Enter Qty"
                              type="number"
                              {...field}
                              onChange={(e) => {
                                field.onChange(e);
                              }}
                              disabled={!isEditable}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Delivery Date */}
                  <div className="w-full">
                    <FormField
                      control={form.control}
                      name={`sku_bifurcation.${index}.delivery_date_suggested`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Delivery Date</FormLabel>
                          <DatePicker
                            value={field.value}
                            onChange={field.onChange}
                            placeholder="Select Delivery Date"
                            disabled={!isEditable}
                          />
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Payment Terms */}
                  <div className="w-full">
                    <FormField
                      control={form.control}
                      name={`sku_bifurcation.${index}.payment_terms_suggested`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Payment Terms</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Enter Payment Terms"
                              {...field}
                              disabled={!isEditable}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      </form>
    </Form>
  );
}

"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useFieldArray } from "react-hook-form";
import { Combobox } from "./ui/combobox";
import { Vendor } from "@/middleware/models/procurement/Vendor";
import { DatePicker } from "./ui/date-picker";
import { toast } from "sonner";
import { Plus, Minus } from "lucide-react";
import { Sku } from "@/middleware/models/procurement/Sku";

const mrFormSchema = z.object({
  details: z.string().min(1, "MR Details is required").max(500),
  vendor_code: z.string().min(1, "Vendor Code is required").max(500),
  po_due_date: z.date({
    required_error: "PO Due Date is required",
    invalid_type_error: "Please select a valid date",
  }),
  purchase_state: z.string().min(1, "Purchase State is required").max(100),
  sku_bifurcation: z
    .array(
      z.object({
        sku: z.string().min(1, "SKU is required"),
        uom: z.string().min(1, "UOM is required"),
        rate: z.coerce.number().min(0.01, "Rate is required and must be positive"),
        qty: z.coerce.number().min(1, "Quantity is required and must be positive"),
        amount_before_tax: z.coerce
          .number()
          .min(0.01, "Amount Before Tax should be positive"),
        tax: z.coerce.number().min(0, "Tax should be positive"),
        amount_after_tax: z.coerce
          .number()
          .min(0.01, "Amount After Tax should be positive"),
      })
    )
    .min(1, "At least one row is required"),
});

interface AddMRProps {
  allVendors: Array<Vendor>;
  allSkus: Array<Sku>;
}

type mrForm = z.infer<typeof mrFormSchema>;

const formatDate = (dateValue: Date) => {
  const date = new Date(dateValue);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1);
  const day = String(date.getDate());

  return `${year}-${month}-${day}`;
};

export default function AddMRForm({ allVendors, allSkus }: AddMRProps) {
  // Default Form State
  const defaultFormState: Partial<mrForm> = {
    details: "",
    vendor_code: "",
    po_due_date: undefined,
    purchase_state: "",
    sku_bifurcation: [
      {
        sku: "",
        uom: "",
        rate: 0,
        qty: 0,
        amount_before_tax: 0,
        tax: -1,
        amount_after_tax: 0,
      },
    ],
  };

  // Form Definition
  const form = useForm<mrForm>({
    resolver: zodResolver(mrFormSchema),
    defaultValues: defaultFormState,
  });

  // Field Array for dynamic rows
  const { fields, insert, remove } = useFieldArray({
    control: form.control,
    name: "sku_bifurcation",
  });

  // Submit Handler
  function onSubmit(values: mrForm) {
    const dataToSend = {
      ...values,
      po_due_date: formatDate(values.po_due_date),
      sku_bifurcation: values.sku_bifurcation.map((sku) => ({
        ...sku,
        rate: Number(sku.rate.toFixed(2)),
      })),
    };
    console.log(dataToSend);
    toast.success("MR Form submitted successfully!");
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

  // Function to calculate Amount After Tax
  const calculateAmountAfterTax = (index: number) => {
    const tax = Number(form.getValues(`sku_bifurcation.${index}.tax`)) || 0;
    const amount_before_tax =
      Number(form.getValues(`sku_bifurcation.${index}.amount_before_tax`)) || 0;
    form.setValue(
      `sku_bifurcation.${index}.amount_after_tax`,
      Number(((1 + tax / 100) * amount_before_tax).toFixed(2))
    );
  };

  // Function to calculate Amount Before Tax
  const calculateAmountBeforeTax = (index: number) => {
    const rate =
      Number(Number(form.getValues(`sku_bifurcation.${index}.rate`)).toFixed(2)) ||
      0;
    const qty = Number(form.getValues(`sku_bifurcation.${index}.qty`)) || 0;
    form.setValue(
      `sku_bifurcation.${index}.amount_before_tax`,
      Number((rate * qty).toFixed(2))
    );

    // Update Amount After Tax
    calculateAmountAfterTax(index);
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit, onError)}
        className="space-y-8 m-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
          {/* MR Details */}
          <div className="w-full">
            <FormField
              control={form.control}
              name="details"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="required">MR Details</FormLabel>
                  <FormControl>
                    <Input placeholder="Enter MR Details" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Vendor Code */}
          <div className="w-full">
            <FormField
              control={form.control}
              name="vendor_code"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="required">Vendor Code</FormLabel>
                  <Combobox
                    options={allVendors.map((vendor: any) => ({
                      label: vendor.code,
                      value: vendor.code,
                    }))}
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="Select Vendor Code in Tally"
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* PO Due Date */}
          <div className="w-full">
            <FormField
              control={form.control}
              name="po_due_date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="required">PO Due Date</FormLabel>
                  <DatePicker
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="Select PO Due Date"
                  />
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Purchase State */}
          <div className="w-full">
            <FormField
              control={form.control}
              name="purchase_state"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="required">Purchase State</FormLabel>
                  <Combobox
                    options={[
                      { label: "Same", value: "same" },
                      { label: "Different", value: "different" },
                    ]}
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="Select Purchase State"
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

          {fields.map((field, index) => (
            <div
              key={field.id}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 p-4 border rounded-lg items-end"
            >
              {/* SKU */}
              <div className="w-full">
                <FormField
                  control={form.control}
                  name={`sku_bifurcation.${index}.sku`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="required">SKU</FormLabel>
                      <Combobox
                        options={allSkus.map((sku: any) => ({
                          label: sku.code,
                          value: sku.code,
                        }))}
                        value={field.value}
                        placeholder="Select SKU"
                        // Update UOM when SKU is selected
                        onChange={(selectedValue: string) => {
                          field.onChange(selectedValue);

                          // Find the selected SKU to get its UOM
                          const selectedSku = allSkus.find(
                            (sku: any) => sku.code === selectedValue
                          );

                          // Update UOM
                          if (selectedSku) {
                            form.setValue(
                              `sku_bifurcation.${index}.uom`,
                              selectedSku.uom
                            );
                          } else {
                            form.setValue(`sku_bifurcation.${index}.uom`, "");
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
                  name={`sku_bifurcation.${index}.uom`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="required">UOM</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter UOM" {...field} readOnly />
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
                  name={`sku_bifurcation.${index}.rate`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="required">Rate</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Enter Rate"
                          type="number"
                          {...field}
                          // Calculate Amount Before Tax
                          onChange={(e) => {
                            field.onChange(e);
                            calculateAmountBeforeTax(index);
                          }}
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
                  name={`sku_bifurcation.${index}.qty`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="required">Qty</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Enter Qty"
                          type="number"
                          {...field}
                          // Calculate Amount Before Tax
                          onChange={(e) => {
                            field.onChange(e);
                            calculateAmountBeforeTax(index);
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Amount Before Tax */}
              <div className="w-full">
                <FormField
                  control={form.control}
                  name={`sku_bifurcation.${index}.amount_before_tax`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="required">Amount Before Tax</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Amoount Before Tax"
                          type="number"
                          readOnly
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Tax on SKU */}
              <div className="w-full">
                <FormField
                  control={form.control}
                  name={`sku_bifurcation.${index}.tax`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="required">Tax</FormLabel>
                      <Combobox
                        options={[
                          { label: "0%", value: "0" },
                          { label: "3%", value: "3" },
                          { label: "5%", value: "5" },
                          { label: "12%", value: "12" },
                          { label: "18%", value: "18" },
                          { label: "28%", value: "28" },
                        ]}
                        value={String(field.value)}
                        // Calculate Amount After Tax
                        onChange={(e) => {
                          field.onChange(e);
                          calculateAmountAfterTax(index);
                        }}
                        placeholder="Select Tax on SKU"
                      />
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Amount After Tax */}
              <div className="w-full">
                <FormField
                  control={form.control}
                  name={`sku_bifurcation.${index}.amount_after_tax`}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="required">Amount After Tax</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Amoount After Tax"
                          type="number"
                          readOnly
                          {...field}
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
                  onClick={() =>
                    insert(index + 1, {
                      sku: "",
                      uom: "",
                      rate: 0,
                      qty: 0,
                      amount_before_tax: 0,
                      tax: -1,
                      amount_after_tax: 0,
                    })
                  }
                  className="flex items-center justify-center p-2"
                >
                  <Plus className="h-4 w-4" />
                </Button>
                {fields.length > 1 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => remove(index)}
                    className="flex items-center justify-center p-2"
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>

        <Button type="submit">Submit</Button>
      </form>
    </Form>
  );
}

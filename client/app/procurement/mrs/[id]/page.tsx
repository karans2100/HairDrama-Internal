"use client";

import useStore from "@/stores/authStore";
import { useRouter, usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { VendorService } from "@/middleware/services/procurement/VendorService";
import { Vendor } from "@/middleware/models/procurement/Vendor";
import { Skeleton } from "@/components/ui/skeleton";
import { SkuService } from "@/middleware/services/procurement/SkuService";
import { Sku } from "@/middleware/models/procurement/Sku";
import { Footer } from "@/components/footer";
import { MRType } from "@/middleware/models/procurement/MRType";
import { MRTypeService } from "@/middleware/services/procurement/MRTypeService";
import { MRDepartment } from "@/middleware/models/procurement/MRDepartment";
import { MRDepartmentService } from "@/middleware/services/procurement/MRDepartmentService";
import { MRReason } from "@/middleware/models/procurement/MRReason";
import { MRReasonService } from "@/middleware/services/procurement/MRReasonService";
import { MRLocation } from "@/middleware/models/procurement/MRLocation";
import { MRLocationService } from "@/middleware/services/procurement/MRLocationService";
import { MRService } from "@/middleware/services/procurement/MRService";
import EditMRForm from "@/components/edit-mr-form";
import { Button } from "@/components/ui/button";
import { Pencil, Trash2, X, Check } from "lucide-react";
import { convertDateFormat } from "@/middleware/functions/convertDateFormat";
import { UsersService } from "@/middleware";
import { SkuBifurcationService } from "@/middleware/services/procurement/SkuBifurcationService";
import { AmountBifurcationService } from "@/middleware/services/procurement/AmountBifurcationService";
import { AmountBifurcation } from "@/middleware/models/procurement/AmountBifurcation";
import { ExtraChargesBifurcation } from "@/middleware/models/procurement/ExtraChargesBifurcation";
import { ExtraChargesBifurcationService } from "@/middleware/services/procurement/ExtraChargesBifurcationService";
import { Inventory } from "@/middleware/models/procurement/Inventory";
import { InventoryService } from "@/middleware/services/procurement/InventoryService";

export default function MRViewPage() {
  const validationToken = useStore((state) => state.validationToken);
  const role = useStore((state) => state.user?.role);
  const router = useRouter();
  const pathname = usePathname();

  const [mrData, setMrData] = useState<any>();
  const [allVendors, setAllVendors] = useState<Array<Vendor>>([]);
  const [allSkus, setAllSkus] = useState<Array<Sku>>([]);
  const [allTypes, setAllTypes] = useState<Array<MRType>>([]);
  const [allDepartments, setAllDepartments] = useState<Array<MRDepartment>>([]);
  const [allReasons, setAllReasons] = useState<Array<MRReason>>([]);
  const [allLocations, setAllLocations] = useState<Array<MRLocation>>([]);
  const [skuBifurcation, setSkuBifurcation] = useState<Array<any>>([]);
  const [amountBifurcaiton, setAmountBifurcation] = useState<
    Array<AmountBifurcation>
  >([]);
  const [extraChargesBifucation, setExtraChargesBifurcation] = useState<
    Array<ExtraChargesBifurcation>
  >([]);
  const [allInventory, setAllInventory] = useState<Array<Inventory>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditable, setIsEditable] = useState(false);

  const mrid = Number(pathname.split("/").pop());

  const checkValidation = async () => {
    const valid = await validationToken();
    if (!valid) {
      router.push("/auth/login");
    }
  };

  const loadAllData = async () => {
    try {
      const mrRes = await MRService.getMR(mrid);
      const vendorRes = await VendorService.getAllVendors();
      const skuRes = await SkuService.getAllSkus();
      const typeRes = await MRTypeService.getAllMRTypes();
      const departmentRes = await MRDepartmentService.getAllMRDepartments();
      const reasonRes = await MRReasonService.getAllMRReasons();
      const locationRes = await MRLocationService.getAllMRLocations();
      const ownerRes = await UsersService.getAllUser();
      const skuBifurcationRes = await SkuBifurcationService.getByMR(mrid);
      const amountBifurcationRes = await AmountBifurcationService.getByMR(mrid);
      const extraChargesBifurcationRes =
        await ExtraChargesBifurcationService.getByMR(mrid);
      const inventoryRes = await InventoryService.getAllInventory();

      // Create lookup maps
      const vendorMap = Object.fromEntries(vendorRes.map((v) => [v.id, v.code]));
      const typeMap = Object.fromEntries(typeRes.map((t) => [t.id, t.name]));
      const ownerMap = Object.fromEntries(
        ownerRes.map((u: { id: any; email: string }) => [
          u.id,
          u.email.split("@")[0].split(".")[0].toLowerCase(),
        ])
      );
      const departmentMap = Object.fromEntries(
        departmentRes.map((d) => [d.id, d.name])
      );
      const reasonMap = Object.fromEntries(reasonRes.map((r) => [r.id, r.name]));
      const locationMap = Object.fromEntries(
        locationRes.map((l) => [l.id, l.name])
      );
      const skuMap = Object.fromEntries(
        skuRes.map((s) => [s.id, { code: s.code, uom: s.uom }])
      );

      // Replace foreign keys in MRs and change date format
      const updatedMRs = {
        ...mrRes,
        vendor_code: vendorMap[mrRes.vendor_code] || "",
        owner: ownerMap[mrRes.owner] || "",
        owner_id: mrRes.owner,
        type: typeMap[mrRes.type] || "",
        department: departmentMap[mrRes.department] || "",
        reason: reasonMap[mrRes.reason] || "",
        location: locationMap[mrRes.location] || "",
        date: convertDateFormat(mrRes.date),
        mr_review_date: convertDateFormat(mrRes.mr_review_date),
        po_created_date: convertDateFormat(mrRes.po_created_date),
        po_review_date: convertDateFormat(mrRes.po_review_date),
        po_approved_date: convertDateFormat(mrRes.po_approved_date),
        snooze_date: convertDateFormat(mrRes.snooze_date),
      };

      // Replace foreign keys in Sku Bifurcation
      const updatedSkuBifurcation = skuBifurcationRes.map((skuItem) => {
        const calculatedAmountBeforeTax = Number(
          (skuItem.rate * skuItem.qty).toFixed(2)
        );
        const calculatedAmountAfterTax = Number(
          ((1 + skuItem.tax / 100) * calculatedAmountBeforeTax).toFixed(2)
        );
        return {
          sku: skuMap[skuItem.skuid].code,
          uom: skuMap[skuItem.skuid].uom,
          rate: skuItem.rate,
          qty: skuItem.qty,
          amount_before_tax: calculatedAmountBeforeTax,
          tax: skuItem.tax,
          amount_after_tax: calculatedAmountAfterTax,
          comparative_statement: skuItem.comparative_statement,
        };
      });

      setMrData(updatedMRs);
      setAllVendors(vendorRes);
      setAllSkus(skuRes);
      setAllTypes(typeRes);
      setAllDepartments(departmentRes);
      setAllReasons(reasonRes);
      setAllLocations(locationRes);
      setSkuBifurcation(updatedSkuBifurcation);
      setAmountBifurcation(amountBifurcationRes);
      setExtraChargesBifurcation(extraChargesBifurcationRes);
      setAllInventory(inventoryRes);
      //   console.log(extraChargesBifurcationRes);
      //   console.log(amountBifurcationRes);
    } catch (error) {
      console.error("Error loading vendors:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const initializePage = async () => {
      await checkValidation();
      await loadAllData();
    };

    initializePage();
  }, []);

  if (isLoading) {
    return (
      // Add a single parent div to wrap all the generated rows
      <div className="space-y-6">
        {" "}
        {[...Array(5)].map((_, index1) => (
          // Each of these divs represents one row
          <div
            key={`row-${index1}`}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 m-4"
          >
            {/* Loop to create 4 individual field skeletons within this single row */}
            {[...Array(4)].map((_, index) => (
              <div key={`field-${index1}-${index}`} className="w-full">
                {" "}
                <Skeleton className="h-10 w-full mb-2" />
                <Skeleton className="h-10 w-12" />
              </div>
            ))}
          </div>
        ))}
      </div>
    );
  }

  return (
    <>
      {/* Basic Action Buttons */}

      {/* {isEditable && (role == 1 || role == mrData.owner_id) ? (
        <div className="flex justify-end gap-4 m-6 mb-8">
          <Button
            type="button"
            className="w-40 text-base gap-2 border-red-600 text-red-600 hover:bg-red-50 dark:hover:bg-red-900"
            variant="outline"
            onClick={() => setIsEditable(false)}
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
      )} */}

      {mrData && (
        <EditMRForm
          allVendors={allVendors}
          allSkus={allSkus}
          allTypes={allTypes}
          allDepartments={allDepartments}
          allReasons={allReasons}
          allLocations={allLocations}
          isEditable={isEditable}
          mrData={mrData}
          skuBifurcation={skuBifurcation}
          amountBifurcation={amountBifurcaiton}
          extraChargesBifurcation={extraChargesBifucation}
          userRole={role}
          allInventory={allInventory}
        />
      )}
      <Footer />
    </>
  );
}

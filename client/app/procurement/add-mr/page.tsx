"use client";

import useStore from "@/stores/authStore";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import AddMRForm from "@/components/add-mr-form";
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
import { Inventory } from "@/middleware/models/procurement/Inventory";
import { InventoryService } from "@/middleware/services/procurement/InventoryService";

export default function AddMRPage() {
  const validationToken = useStore((state) => state.validationToken);
  const router = useRouter();

  const [allVendors, setAllVendors] = useState<Array<Vendor>>([]);
  const [allSkus, setAllSkus] = useState<Array<Sku>>([]);
  const [allTypes, setAllTypes] = useState<Array<MRType>>([]);
  const [allDepartments, setAllDepartments] = useState<Array<MRDepartment>>([]);
  const [allReasons, setAllReasons] = useState<Array<MRReason>>([]);
  const [allLocations, setAllLocations] = useState<Array<MRLocation>>([]);
  const [allInventory, setAllInventory] = useState<Array<Inventory>>([]);
  const [isLoading, setIsLoading] = useState(true);

  const checkValidation = async () => {
    const valid = await validationToken();
    if (!valid) {
      router.push("/auth/login");
    }
  };

  const loadAllData = async () => {
    try {
      const vendorRes = await VendorService.getAllVendors();
      const skuRes = await SkuService.getAllSkus();
      const mrTypeRes = await MRTypeService.getAllMRTypes();
      const departmentRes = await MRDepartmentService.getAllMRDepartments();
      const reasonRes = await MRReasonService.getAllMRReasons();
      const locationRes = await MRLocationService.getAllMRLocations();
      const inventoryRes = await InventoryService.getAllInventory();

      setAllVendors(vendorRes);
      setAllSkus(skuRes);
      setAllTypes(mrTypeRes);
      setAllDepartments(departmentRes);
      setAllReasons(reasonRes);
      setAllLocations(locationRes);
      setAllInventory(inventoryRes);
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
      <AddMRForm
        allVendors={allVendors}
        allSkus={allSkus}
        allTypes={allTypes}
        allDepartments={allDepartments}
        allReasons={allReasons}
        allLocations={allLocations}
        allInventory={allInventory}
      />
      <Footer />
    </>
  );
}

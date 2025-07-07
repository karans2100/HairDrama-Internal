"use client";

import useStore from "@/stores/authStore";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import AddMRForm from "@/components/add-mr-form";
import { Skeleton } from "@/components/ui/skeleton";
import { SkuService } from "@/middleware/services/procurement/SkuService";
import { Sku } from "@/middleware/models/procurement/Sku";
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
import { User } from "@/middleware/models/User";
import { UsersService } from "@/middleware";
import { useProcurementDropdownStore } from "@/stores/dropdownStore";

export default function AddMRPage() {
  const validationToken = useStore((state) => state.validationToken);
  const router = useRouter();

  const [allVendors, setAllVendors] = useState<Array<User>>([]);
  const [allSkus, setAllSkus] = useState<Array<Sku>>([]);
  const [allTypes, setAllTypes] = useState<Array<MRType>>([]);
  const [allDepartments, setAllDepartments] = useState<Array<MRDepartment>>([]);
  const [allReasons, setAllReasons] = useState<Array<MRReason>>([]);
  const [allLocations, setAllLocations] = useState<Array<MRLocation>>([]);
  const [allInventory, setAllInventory] = useState<Array<Inventory>>([]);
  const [isLoading, setIsLoading] = useState(true);

  const {
    globalVendors,
    globalSkus,
    globalMRType,
    globalMRDepartment,
    globalMRReason,
    globalMRLocation,
    globalInventory,
    setDropdowns,
  } = useProcurementDropdownStore();

  const checkValidation = async () => {
    const valid = await validationToken();
    if (!valid) {
      router.push("/auth/login");
    }
  };

  const loadAllData = async () => {
    let vendors = globalVendors;
    let skus = globalSkus;
    let mrtypes = globalMRType;
    let mrdepartments = globalMRDepartment;
    let mrreasons = globalMRReason;
    let mrlocations = globalMRLocation;
    let inventory = globalInventory;

    try {
      if (vendors.length === 0) {
        vendors = await UsersService.getAllVendors();
      }
      if (skus.length === 0) {
        skus = await SkuService.getAllSkus();
      }
      if (mrtypes.length === 0) {
        mrtypes = await MRTypeService.getAllMRTypes();
      }
      if (mrdepartments.length === 0) {
        mrdepartments = await MRDepartmentService.getAllMRDepartments();
      }
      if (mrreasons.length === 0) {
        mrreasons = await MRReasonService.getAllMRReasons();
      }
      if (mrlocations.length === 0) {
        mrlocations = await MRLocationService.getAllMRLocations();
      }
      if (inventory.length === 0) {
        inventory = await InventoryService.getAllInventory();
      }

      // Update Zustand store
      setDropdowns({
        globalVendors: vendors,
        globalSkus: skus,
        globalMRType: mrtypes,
        globalMRDepartment: mrdepartments,
        globalMRReason: mrreasons,
        globalMRLocation: mrlocations,
        globalInventory: inventory,
      });

      setAllVendors(vendors);
      setAllSkus(skus);
      setAllTypes(mrtypes);
      setAllDepartments(mrdepartments);
      setAllReasons(mrreasons);
      setAllLocations(mrlocations);
      setAllInventory(inventory);
    } catch (error) {
      console.error("Error loading data:", error);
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
    </>
  );
}

"use client";

import EditRFQForm from "@/components/edit-rfq-form";
import { Skeleton } from "@/components/ui/skeleton";
import { UsersService } from "@/middleware";
import { Inventory } from "@/middleware/models/procurement/Inventory";
import { RFQ } from "@/middleware/models/procurement/RFQ";
import { Sku } from "@/middleware/models/procurement/Sku";
import { User } from "@/middleware/models/User";
import { InventoryService } from "@/middleware/services/procurement/InventoryService";
import { RFQService } from "@/middleware/services/procurement/RFQService";
import { SkuService } from "@/middleware/services/procurement/SkuService";
import useStore from "@/stores/authStore";
import { useProcurementDropdownStore } from "@/stores/dropdownStore";
import { useRouter, usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export default function RFQViewPage() {
  const validationToken = useStore((state) => state.validationToken);
  const role = useStore((state) => state.user?.role);
  const router = useRouter();
  const pathname = usePathname();

  const [rfqData, setRfqData] = useState<RFQ>();
  const [allVendors, setAllVendors] = useState<Array<User>>([]);
  const [allSkus, setAllSkus] = useState<Array<Sku>>([]);
  const [allInventory, setAllInventory] = useState<Array<Inventory>>([]);
  const [skuRfqBifurcation, setSkuRfqBifurcation] = useState<Array<any>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditable, setIsEditable] = useState(false);

  const { globalVendors, globalSkus, globalInventory, setDropdowns } =
    useProcurementDropdownStore();

  const rfqid = Number(pathname.split("/").pop());

  const checkValidation = async () => {
    const valid = await validationToken();
    if (!valid) {
      router.push("/auth/login");
    }
  };

  const loadAllData = async () => {
    let vendors = globalVendors;
    let skus = globalSkus;
    let inventory = globalInventory;

    try {
      if (vendors.length === 0) {
        vendors = await UsersService.getAllVendors();
      }
      if (skus.length === 0) {
        skus = await SkuService.getAllSkus();
      }
      if (inventory.length === 0) {
        inventory = await InventoryService.getAllInventory();
      }
      const rfqRes = await RFQService.getByRFQ(rfqid);

      // Update zustand store
      setDropdowns({
        globalVendors: vendors,
        globalSkus: skus,
        globalInventory: inventory,
      });

      setRfqData(rfqRes);
      console.log(rfqRes);
      setAllVendors(vendors);
      setAllSkus(allSkus);
      setAllInventory(inventory);
    } catch (error) {
      console.log(`Error loading data: ${error}`);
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

      {rfqData && (
        <EditRFQForm
          rfqData={rfqData}
          allVendors={allVendors}
          allSkus={allSkus}
          userRole={role}
          allInventory={allInventory}
        />
      )}
    </>
  );
}

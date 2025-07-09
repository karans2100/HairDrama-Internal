"use client";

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

  return "Karan";
}

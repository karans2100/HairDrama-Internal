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

export default function AddMRPage() {
  const validationToken = useStore((state) => state.validationToken);
  const router = useRouter();

  const [allVendors, setAllVendors] = useState<Array<Vendor>>([]);
  const [allSkus, setAllSkus] = useState<Array<Sku>>([]);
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
      setAllVendors(vendorRes);
      setAllSkus(skuRes);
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
      <div className="space-y-8 m-4">
        <div className="flex flex-col md:flex-row gap-4 w-full">
          {/* MR Details Skeleton */}
          <div className="w-full md:w-1/2">
            <Skeleton className="h-4 w-20 mb-2" /> {/* Label */}
            <Skeleton className="h-10 w-full" /> {/* Input */}
          </div>

          {/* Vendor Code Skeleton */}
          <div className="w-full md:w-1/2">
            <Skeleton className="h-4 w-24 mb-2" /> {/* Label */}
            <Skeleton className="h-10 w-full" /> {/* Combobox */}
          </div>

          {/* PO Due Date Skeleton */}
          <div className="w-full md:w-1/2">
            <Skeleton className="h-4 w-24 mb-2" /> {/* Label */}
            <Skeleton className="h-10 w-48" /> {/* Date Picker */}
          </div>
        </div>

        {/* Submit Button Skeleton */}
        <Skeleton className="h-10 w-20" />
      </div>
    );
  }

  return <AddMRForm allVendors={allVendors} allSkus={allSkus} />;
}

"use client";

import useStore from "@/stores/authStore";
import { useRouter, usePathname } from "next/navigation";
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
import { MRService } from "@/middleware/services/procurement/MRService";
import { MR } from "@/middleware/models/procurement/MR";

export default function MRViewPage() {
  const validationToken = useStore((state) => state.validationToken);
  const router = useRouter();
  const pathname = usePathname();

  const [mrData, setMrData] = useState<Array<MR>>([]);
  const [allVendors, setAllVendors] = useState<Array<Vendor>>([]);
  const [allSkus, setAllSkus] = useState<Array<Sku>>([]);
  const [allTypes, setAllTypes] = useState<Array<MRType>>([]);
  const [allDepartments, setAllDepartments] = useState<Array<MRDepartment>>([]);
  const [allReasons, setAllReasons] = useState<Array<MRReason>>([]);
  const [allLocations, setAllLocations] = useState<Array<MRLocation>>([]);
  const [isLoading, setIsLoading] = useState(true);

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
      const mrTypeRes = await MRTypeService.getAllMRTypes();
      const departmentRes = await MRDepartmentService.getAllMRDepartments();
      const reasonRes = await MRReasonService.getAllMRReasons();
      const locationRes = await MRLocationService.getAllMRLocations();

      setMrData(mrRes);
      setAllVendors(vendorRes);
      setAllSkus(skuRes);
      setAllTypes(mrTypeRes);
      setAllDepartments(departmentRes);
      setAllReasons(reasonRes);
      setAllLocations(locationRes);
      console.log(mrRes);
      console.log(vendorRes);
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

  return (
    <>
      <AddMRForm
        allVendors={allVendors}
        allSkus={allSkus}
        allTypes={allTypes}
        allDepartments={allDepartments}
        allReasons={allReasons}
        allLocations={allLocations}
      />
      <Footer />
    </>
  );
}

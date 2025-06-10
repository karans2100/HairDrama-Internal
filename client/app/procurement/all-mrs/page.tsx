"use client";

import React, { useEffect, useMemo, useState } from "react";
import { MRTable } from "@/components/mr-table";
import useSearchStore from "@/stores/searchStore";
import { MRService } from "@/middleware/services/procurement/MRService";
import { MR } from "@/middleware/models/procurement/MR";
import useStore from "@/stores/authStore";
import { useRouter } from "next/navigation";

export default function AllMRsPage() {
  const searchTerm = useSearchStore((state) => state.searchTerm);
  const validationToken = useStore((state) => state.validationToken);
  const router = useRouter();

  const [allMRs, setAllMRs] = useState<Array<MR>>([]);

  const loadAllData = async () => {
    const valid = await validationToken();
    if (!valid) {
      router.push("/auth/login");
    }
    try {
      const getAllMRs = await MRService.getAllMRs();
      setAllMRs(getAllMRs);
    } catch (error) {
      console.log(`MR Data Fetching Error: ${error}`);
    }
  };

  useEffect(() => {
    loadAllData();
  }, []);

  const filteredMRs = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return allMRs;

    return allMRs.filter((c) => {
      const ownermatch = c.owner.toLowerCase().includes(term);
      const typematch = c.type.toLowerCase().includes(term);
      const vendormatch = c.vendorcode.toLowerCase().includes(term);

      return ownermatch || typematch || vendormatch;
    });
  }, [allMRs, searchTerm]);

  return (
    <div className="overflow-x-auto">
      <MRTable data={filteredMRs} />
    </div>
  );
}

"use client";

import React, { useEffect, useMemo, useState } from "react";
import { MRTable } from "@/components/mr-table";
import useSearchStore from "@/stores/searchStore";
import { MRService } from "@/middleware/services/procurement/MRService";
import useStore from "@/stores/authStore";
import { useRouter } from "next/navigation";
import { Vendor } from "@/middleware/models/procurement/Vendor";
import { VendorService } from "@/middleware/services/procurement/VendorService";
import { MRType } from "@/middleware/models/procurement/MRType";
import { MRTypeService } from "@/middleware/services/procurement/MRTypeService";
import { UsersService } from "@/middleware";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Footer } from "@/components/footer";

export default function AllMRsPage() {
  const searchTerm = useSearchStore((state) => state.searchTerm);
  const validationToken = useStore((state) => state.validationToken);
  const router = useRouter();

  const [showAll, setShowAll] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [allMRs, setAllMRs] = useState<Array<any>>([]);
  const [allVendors, setAllVendors] = useState<Array<Vendor>>([]);
  const [allTypes, setAllTypes] = useState<Array<MRType>>([]);
  const [allOwners, setAllOwners] = useState<Array<any>>([]);

  // Function to convert Date format
  function convertDateFormat(dateString: string) {
    if (!dateString) {
      return null;
    }
    const parts = dateString.split("-");

    // Check if we have exactly three parts (year, month, day)
    if (parts.length === 3) {
      const year = parts[0];
      const month = parts[1];
      const day = parts[2];

      // Reassemble in dd-mm-yyyy format
      return `${day}-${month}-${year}`;
    } else {
      console.error("Invalid date format. Expected yyyy-mm-dd.");
      return null;
    }
  }

  const loadAllData = async () => {
    const valid = await validationToken();
    if (!valid) {
      router.push("/auth/login");
    }
    try {
      // Get all required data
      const mrFetch = showAll ? MRService.getAllMRs() : MRService.getNewMRs();
      const [mrRes, vendorRes, typeRes, ownerRes] = await Promise.all([
        mrFetch,
        VendorService.getAllVendors(),
        MRTypeService.getAllMRTypes(),
        UsersService.getAllUser(),
      ]);

      // Create lookup maps
      const vendorMap = Object.fromEntries(vendorRes.map((v) => [v.id, v.code]));
      const typeMap = Object.fromEntries(typeRes.map((t) => [t.id, t.name]));
      const ownerMap = Object.fromEntries(
        ownerRes.map((u: { id: any; email: string }) => [
          u.id,
          u.email.split("@")[0].split(".")[0].toLowerCase(),
        ])
      );

      // Replace foreign keys in MRs and change date format
      const updatedMRs = mrRes.map((mr) => ({
        ...mr,
        vendor_code: vendorMap[mr.vendor_code] || "",
        owner: ownerMap[mr.owner] || "",
        type: typeMap[mr.type] || "",
        date: convertDateFormat(mr.date),
        snooze_date: convertDateFormat(mr.snooze_date),
      }));

      // Update States
      setAllMRs(updatedMRs);
      setAllVendors(vendorRes);
      setAllTypes(typeRes);
      setAllOwners(ownerRes);
      setIsLoading(false);
    } catch (error) {
      console.log(`MR Data Fetching Error: ${error}`);
    }
  };

  useEffect(() => {
    loadAllData();
  }, [showAll]);

  const filteredMRs = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return allMRs;

    return allMRs.filter((c) => {
      const ownermatch = c.owner.toLowerCase().includes(term);
      const typematch = c.type.toLowerCase().includes(term);
      const vendormatch = c.vendor_code.toLowerCase().includes(term);

      return ownermatch || typematch || vendormatch;
    });
  }, [allMRs, searchTerm]);

  const rows = Array.from({ length: 9 });
  const cols = Array.from({ length: 8 });

  return (
    <div className="overflow-x-auto">
      {/* Skeleton on loading */}
      {isLoading ? (
        <>
          <div className="mt-20"></div>
          <Table>
            <TableHeader>
              <TableRow>
                {cols.map((_, colIndex) => (
                  <TableHead key={colIndex}>
                    <Skeleton className="h-4 w-24 mx-auto" />
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((_, rowIndex) => (
                <TableRow key={rowIndex}>
                  {cols.map((_, colIndex) => (
                    <TableCell key={colIndex}>
                      <Skeleton className="h-4 w-20 mx-auto" />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </>
      ) : (
        <>
          {/* Toggle Switch */}
          <div className="flex items-center gap-4 m-5 mb-0">
            <span
              className={`text-m ${
                !showAll ? "font-semibold text-primary" : "text-muted-foreground"
              }`}
            >
              New MRs
            </span>

            <Switch
              id="mr-mode"
              checked={showAll}
              onCheckedChange={(checked) => {
                setIsLoading(true);
                setShowAll(checked);
              }}
            />

            <span
              className={`text-m ${
                showAll ? "font-semibold text-primary" : "text-muted-foreground"
              }`}
            >
              All MRs
            </span>
          </div>

          {/* Main Table */}
          <MRTable data={filteredMRs} />

          {/* Footer */}
          <Footer />
        </>
      )}
    </div>
  );
}

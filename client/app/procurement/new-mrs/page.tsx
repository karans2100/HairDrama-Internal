"use client";

import React, { useMemo } from "react";
import { MRTable, Payment } from "@/components/mr-table";
import useSearchStore from "@/stores/searchStore";

const payments: Payment[] = [
  {
    mrid: "1",
    owner: "karan",
    date: "1-1-2025",
    type: "Marketing",
    details: "Spending",
    vendorcode: "Manan Enterprises",
    amount: 1000,
    mrReviewDate: "2-1-2025",
    poNumber: "123456",
    poCreatedDate: "3-1-2025",
    poReviewDate: "4-1-2025",
    poApprovedDate: "5-1-2025",
    remarks: "no remarks",
    purchaseBookRefNo: "98765",
    purchaseBookingDate: "10-1-2025",
    snoozeDate: "20-1-2025",
  },
  {
    mrid: "2",
    owner: "manan",
    date: "1-1-2025",
    type: "Production",
    details: "Producing Products",
    vendorcode: "Karan Enterprises",
    amount: 3000,
    mrReviewDate: "2-1-2025",
    poNumber: "123456",
    poCreatedDate: "3-1-2025",
    poReviewDate: "4-1-2025",
    poApprovedDate: "5-1-2025",
    remarks: "no remarks",
    purchaseBookRefNo: "98765",
    purchaseBookingDate: "10-1-2025",
    snoozeDate: "20-1-2025",
  },
];

export default function AllMRsPage() {
  const searchTerm = useSearchStore((state) => state.searchTerm);

  const filteredPayments = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return payments;

    return payments.filter((c) => {
      const ownermatch = c.owner.toLowerCase().includes(term);
      const typematch = c.type.toLowerCase().includes(term);
      const vendormatch = c.vendorcode.toLowerCase().includes(term);

      return ownermatch || typematch || vendormatch;
    });
  }, [payments, searchTerm]);

  return (
    <div className="overflow-x-auto">
      <MRTable data={filteredPayments} />
    </div>
  );
}

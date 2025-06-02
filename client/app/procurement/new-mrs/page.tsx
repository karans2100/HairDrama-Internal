"use client";

import React from "react";
import { MRTable, Payment } from "@/components/mr-table";

const payments: Payment[] = [
  {
    id: "728ed52f",
    amount: 100,
    status: "pending",
    email: "m@example.com",
  },
  {
    id: "489e1d42",
    amount: 125,
    status: "processing",
    email: "example@gmail.com",
  },
];

export default function AllMRsPage() {
  return (
    <div className="overflow-x-auto">
      <MRTable data={payments} />
    </div>
  );
}

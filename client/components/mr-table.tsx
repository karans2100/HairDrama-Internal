import { ColumnDef, HeaderContext } from "@tanstack/react-table";
import { ArrowUpDown } from "lucide-react";
import { DataTable } from "./data-table";
import { Button } from "./ui/button";

// Function to sort columns by clicking on headers
const sortHeader =
  <TData, TValue>(label: string) =>
  (header: HeaderContext<TData, TValue>) => {
    const { column } = header;
    return (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
      >
        {label}
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    );
  };

export type Payment = {
  mrid: string;
  owner: string;
  date: string;
  type: string;
  details: string;
  vendorcode: string;
  amount: number;
  mrReviewDate: string;
  poNumber: string;
  poCreatedDate: string;
  poReviewDate: string;
  poApprovedDate: string;
  remarks: string;
  purchaseBookRefNo: string;
  purchaseBookingDate: string;
  snoozeDate: string;
};

type MRTableProps = {
  data: Payment[];
};

const columns: ColumnDef<Payment>[] = [
  {
    accessorKey: "mrid",
    header: sortHeader("MR ID"),
  },
  {
    accessorKey: "owner",
    header: sortHeader("MR Owner"),
  },
  {
    accessorKey: "date",
    header: sortHeader("Date"),
  },
  {
    accessorKey: "type",
    header: sortHeader("MR Type"),
  },
  {
    accessorKey: "details",
    header: "MR Details",
  },
  {
    accessorKey: "vendorcode",
    header: sortHeader("Vendor Code"),
  },
  {
    accessorKey: "amount",
    header: "Amount",
  },
];

export function MRTable({ data }: MRTableProps) {
  return (
    <div className="container mx-auto py-4">
      <DataTable columns={columns} data={data} />
    </div>
  );
}

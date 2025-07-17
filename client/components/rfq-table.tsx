import { useRouter } from "next/navigation";
import { DataTable } from "./data-table";
import { ColumnDef, HeaderContext } from "@tanstack/react-table";
import { Button } from "./ui/button";
import { Eye, ArrowUpDown } from "lucide-react";
import { RFQ } from "@/middleware/models/procurement/RFQ";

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

type RFQTableProps = {
  data: RFQ[];
};

const getColumns = (router: ReturnType<typeof useRouter>): ColumnDef<RFQ>[] => [
  {
    id: "view",
    header: "View",
    cell: ({ row }) => (
      <Button
        variant="ghost"
        size="icon"
        onClick={() => {
          const rfqId = row.original.id;
          router.push(`/procurement/rfqs/${rfqId}`);
        }}
      >
        <Eye className="w-4 h-4" />
      </Button>
    ),
  },
  {
    accessorKey: "id",
    header: sortHeader("RFQ ID"),
  },
  {
    accessorKey: "owner",
    header: "Owner",
  },
  {
    accessorKey: "vendor_code",
    header: "Vendors",
  },
  {
    accessorKey: "due_date",
    header: sortHeader("Due Date"),
  },
];

export function RFQTable({ data }: RFQTableProps) {
  const router = useRouter();
  const columns = getColumns(router);
  return (
    <div className="w-[98%] mx-auto pb-6">
      <DataTable columns={columns} data={data} />
    </div>
  );
}

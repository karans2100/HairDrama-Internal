import useStore from "@/stores/authStore";
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import React from "react";

interface MRTableProps {
  mrid: Array<number>;
  mrowner: Array<string>;
  mrdate: Array<string>;
  mrtype: Array<string>;
  mrdetails: Array<string>;
  vendorcode: Array<string>;
  amount: Array<number>;
  //   ponumber: Array<string>;
  //   pocreateddate: Array<string>;
  //   poreviewdate: Array<string>;
  //   poapproveddate: Array<string>;
  //   remarks: Array<string>;
}

export const MRTable = ({
  mrid,
  mrowner,
  mrdate,
  mrtype,
  mrdetails,
  vendorcode,
  amount,
}: MRTableProps) => {
  const role = useStore((state) => state.user?.role);
};

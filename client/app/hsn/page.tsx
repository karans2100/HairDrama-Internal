"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Footer } from "@/components/footer";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  AlertDialogAction,
  AlertDialogDescription,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import useSearchStore from "@/stores/searchStore";
import useStore from "@/stores/authStore";
import { HsnCodesService } from "@/middleware";
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { Trash2 } from "lucide-react";

export default function HsnCodesPage() {
  const [codes, setCodes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newCode, setNewCode] = useState("");
  const [newTax, setNewTax] = useState("");
  const [deletingCode, setDeletingCode] = useState<any | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const router = useRouter();

  const validationToken = useStore((state) => state.validationToken);
  const searchTerm = useSearchStore((state) => state.searchTerm);

  const loadData = async () => {
    setLoading(true);
    const valid = await validationToken();
    if (!valid) {
      router.push("/");
      return;
    }
    try {
      const res = await HsnCodesService.getCodes();
      setCodes(res ?? []);
    } catch (error) {
      console.error("Failed to fetch HSN codes", error);
      toast.error("Failed to fetch HSN codes");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredCodes = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return codes;
    return codes.filter((c) => c.code?.toLowerCase().includes(term));
  }, [codes, searchTerm]);

  const handleCreateCode = async () => {
    try {
      await HsnCodesService.postHsnCreate({
        code: newCode,
        tax: Number(newTax),
      });
      toast.success("HSN code created successfully");
      setNewCode("");
      setNewTax("");
      setDialogOpen(false);
      await loadData();
    } catch (error) {
      console.error("HSN code creation failed", error);
      toast.error("Failed to create HSN code");
    }
  };

  const handleDeleteCode = async () => {
    if (!deletingCode) return;
    try {
      await HsnCodesService.deleteHsnDelete(deletingCode.id);
      toast.success("HSN code deleted successfully");
      setDeletingCode(null);
      setDeleteDialogOpen(false);
      await loadData();
    } catch (error) {
      console.error("Failed to delete HSN code", error);
      toast.error("Failed to delete HSN code");
    }
  };

  const columns: ColumnDef<any>[] = [
    {
      accessorKey: "code",
      header: "HSN Code",
      cell: ({ row }) => <span>{row.getValue("code")}</span>,
    },
    {
      accessorKey: "tax",
      header: "Tax",
      cell: ({ row }) => <span>{row.getValue("tax")}%</span>,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => {
        const code = row.original;
        return (
          <div className="flex justify-end">
            <AlertDialog
              open={deletingCode?.id === code.id && deleteDialogOpen}
              onOpenChange={(open) => {
                setDeletingCode(open ? code : null);
                setDeleteDialogOpen(open);
              }}
            >
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm">
                  <Trash2 className="w-4 h-4 mr-1" />
                  Delete
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete HSN Code</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to delete the HSN code "{code.code}"?
                    This action cannot be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDeleteCode}>
                    Delete
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        );
      },
    },
  ];

  const table = useReactTable({
    data: filteredCodes,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  return (
    <div className="min-h-screen flex flex-col">
      <main className="container py-8 flex-1">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-2xl font-bold">HSN Codes</h1>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => setDialogOpen(true)}>
                Create HSN Code
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create a New HSN Code</DialogTitle>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="hsn" className="text-right">
                    Code
                  </Label>
                  <Input
                    id="hsn"
                    value={newCode}
                    placeholder="Type the HSN code"
                    onChange={(e) => setNewCode(e.target.value)}
                    className="col-span-3"
                  />
                  <Label htmlFor="hsn" className="text-right">
                    Tax
                  </Label>
                  <Input
                    id="tax"
                    value={newTax}
                    placeholder="Type the percentage value"
                    onChange={(e) => setNewTax(e.target.value)}
                    className="col-span-3"
                  />
                </div>
                <div className="flex justify-end">
                  <Button onClick={handleCreateCode}>Create</Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {loading ? (
          <div className="space-y-4">
            <Skeleton className="h-10 w-1/3" />
            <div className="border rounded-md p-4 space-y-2">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex justify-between items-center">
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-8 w-20" />
                </div>
              ))}
            </div>
          </div>
        ) : filteredCodes.length === 0 ? (
          <div className="mt-10 text-center text-muted-foreground">
            {searchTerm
              ? "No HSN codes match your search."
              : "No HSN codes found in the database."}
          </div>
        ) : (
          <div className="rounded-md border animate-in fade-in duration-300">
            <Table>
              <TableHeader>
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <TableHead key={header.id}>
                        {flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows.map((row) => (
                  <TableRow key={row.id}>
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

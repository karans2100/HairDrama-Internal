"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Footer } from "@/components/footer";
import useSearchStore from "@/stores/searchStore";
import useStore from "@/stores/authStore";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  useReactTable,
} from "@tanstack/react-table";
import { ProductCategoriesService } from "@/middleware";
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
import { Textarea } from "@/components/ui/textarea";

export default function CategoriesPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any | null>(null);
  const [categoryCode, setCategoryCode] = useState("");
  const [categoryDescription, setCategoryDescription] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const router = useRouter();
  const validationToken = useStore((state) => state.validationToken);
  const searchTerm = useSearchStore((state) => state.searchTerm);
  const [expanded, setExpanded] = useState<Record<number, boolean>>({});
  const [subcategoriesMap, setSubcategoriesMap] = useState<
    Record<number, any[]>
  >({});

  const loadCategories = async () => {
    setLoading(true);
    const valid = await validationToken();
    if (!valid) {
      router.push("/");
      return;
    }
    try {
      const res: any = await ProductCategoriesService.getProductCategories();
      setCategories(res);
    } catch (error) {
      console.error("Failed to fetch categories", error);
      toast.error("Failed to fetch categories");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const openEditDialog = (category: any) => {
    setEditingCategory(category);
    setCategoryCode(category.code);
    setCategoryDescription(category.description || "");
    setDialogOpen(true);
  };

  const handleSaveCategory = async () => {
    if (!categoryCode.trim()) {
      toast.error("Category code is required");
      return;
    }
    12;
    try {
      if (editingCategory) {
        await ProductCategoriesService.patchProductCategoryEdit(
          editingCategory.id,
          categoryCode,
          categoryDescription,
        );
        toast.success("Category updated successfully");
      } else {
        await ProductCategoriesService.postProductCategoryCreate({
          code: categoryCode,
          description: categoryDescription,
        });
        toast.success("Category created successfully");
      }

      setDialogOpen(false);
      setEditingCategory(null);
      setCategoryCode("");
      setCategoryDescription("");
      await loadCategories();
    } catch (error) {
      console.error("Failed to save category", error);
      toast.error("Failed to save category");
    }
  };

  const handleDeleteCategory = async () => {
    if (!editingCategory) return;
    try {
      console.log("id:", editingCategory.id);
      await ProductCategoriesService.deleteProductCategoryDelete(
        editingCategory.id,
      );
      toast.success("Category deleted");
      setDialogOpen(false);
      setEditingCategory(null);
      await loadCategories();
    } catch (error: any) {
      // console.error("Delete failed", error);
      if (error.status === 403) {
        toast.error(
          "Failed: This category has subcategories, delete them before deleting the category",
        );
      } else {
        toast.error(`${error}`);
      }
    }
  };

  const filteredCategories = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return categories;
    return categories.filter((cat) => cat.code?.toLowerCase().includes(term));
  }, [categories, searchTerm]);

  const columns: ColumnDef<any>[] = [
    {
      accessorKey: "id",
      header: "No.",
      cell: ({ row }) => <span>{row.getValue("id")}</span>,
    },
    {
      accessorKey: "code",
      header: "Category Code",
      cell: ({ row }) => <span>{row.getValue("code")}</span>,
    },
    {
      accessorKey: "description",
      header: "Description",
      cell: ({ row }) => (
        <div className="max-w-[12rem] sm:max-w-xs md:max-w-sm lg:max-w-md">
          <span className="line-clamp-2 hover:line-clamp-none transition-all duration-200 whitespace-pre-wrap break-words">
            {row.getValue("description")}
          </span>
        </div>
      ),
    },

    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <Button
          variant="outline"
          size="sm"
          onClick={(e) => {
            e.stopPropagation(); // prevent row click from triggering navigation
            openEditDialog(row.original);
          }}
        >
          Edit
        </Button>
      ),
    },
  ];

  const table = useReactTable({
    data: filteredCategories || [], // Provide an initial empty array
    columns,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  return (
    <div className="min-h-screen flex flex-col">
      <main className="container py-8 flex-1">
        <div className="flex justify-between items-center mb-4">
          <h1 className="text-2xl font-bold">Product Categories</h1>
          <Button
            onClick={() => {
              setEditingCategory(null);
              setCategoryCode("");
              setCategoryDescription("");
              setDialogOpen(true);
            }}
          >
            Create Category
          </Button>
        </div>

        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogContent aria-describedby="">
            <DialogHeader>
              <DialogTitle>
                {editingCategory ? "Edit Category" : "Create New Category"}
              </DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="category-code" className="text-right">
                  Code
                </Label>
                <Input
                  id="category-code"
                  value={categoryCode}
                  onChange={(e) => setCategoryCode(e.target.value)}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-start gap-4">
                <Label
                  htmlFor="category-description"
                  className="text-right mt-2"
                >
                  Description
                </Label>
                <Textarea
                  id="category-description"
                  value={categoryDescription}
                  onChange={(e) => setCategoryDescription(e.target.value)}
                  className="col-span-3"
                  rows={4}
                />
              </div>
              <div className="flex justify-between mt-4">
                {editingCategory && (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="destructive">Delete</Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>
                          Are you sure you want to delete this category?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                          <VisuallyHidden>Logout Confirmation</VisuallyHidden>
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDeleteCategory}>
                          Confirm
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                )}
                <Button className="ml-auto" onClick={handleSaveCategory}>
                  {editingCategory ? "Save" : "Create"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-10 w-1/3" />
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>
                      <Skeleton className="h-4 w-20" />
                    </TableHead>
                    <TableHead>
                      <Skeleton className="h-4 w-32" />
                    </TableHead>
                    <TableHead>
                      <Skeleton className="h-4 w-40" />
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...Array(5)].map((_, i) => (
                    <TableRow key={i}>
                      <TableCell>
                        <Skeleton className="h-4 w-10" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-28" />
                      </TableCell>
                      <TableCell>
                        <Skeleton className="h-4 w-36" />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        ) : (filteredCategories || []).length > 0 ? ( // Use the safe access here as well
          <div className="rounded-md border">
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
                {table.getRowModel().rows.length > 0 ? (
                  table.getRowModel().rows.map((row) => (
                    <TableRow
                      key={row.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() =>
                        router.push(
                          `/subcategories/?code=${row.original.code}&id=${row.original.id}`,
                        )
                      }
                    >
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id}>
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext(),
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={columns.length} className="text-center">
                      No categories found.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div className="rounded-md border p-4 text-center text-muted-foreground">
            No categories found.
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

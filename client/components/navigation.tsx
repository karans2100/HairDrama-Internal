"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { ThemeToggle } from "./ui/theme-toggle";
import { Menu, Search, User, LogOut, KeyRound } from "lucide-react";
import useSearchStore from "@/stores/searchStore";
import useStore from "@/stores/authStore";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";

export function Navigation() {
  const setSearchTerm = useSearchStore((state) => state.setSearchTerm);

  const logout = useStore((state) => state.logout);
  const token = useStore((state) => state.token);
  const user = useStore((state) => state.user);
  const role = user?.role;
  const router = useRouter();

  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);

  const handleLogout = async () => {
    const success = await logout();
    setLogoutDialogOpen(false);
    if (success) {
      router.push("/");
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between">
        {/* Always show theme toggle if not logged in */}
        {!token ? (
          <div className="w-full flex justify-end">
            <ThemeToggle />
          </div>
        ) : (
          <>
            <div className="mr-4 hidden md:flex">
              <Link
                href="/"
                className="mr-6 flex items-center space-x-2 hover:scale-105 transition-all duration-200"
              >
                <span className="hidden font-bold sm:inline-block">
                  Hair Drama
                </span>
              </Link>
              <nav className="flex items-center space-x-6 text-sm font-medium">
                <Link
                  href="/products"
                  className="text-foreground px-2 py-1.5 rounded-md transition-all duration-200 hover:bg-primary hover:text-primary-foreground"
                >
                  Products
                </Link>
                {role !== undefined && role <= 1 && (
                  <>
                    <Link
                      href="/categories"
                      className="text-foreground px-2 py-1.5 rounded-md transition-all duration-200 hover:bg-primary hover:text-primary-foreground"
                    >
                      Categories
                    </Link>
                    <Link
                      href="/users"
                      className="text-foreground px-2 py-1.5 rounded-md transition-all duration-200 hover:bg-primary hover:text-primary-foreground"
                    >
                      Users
                    </Link>
                    <Link
                      href="/brands"
                      className="text-foreground px-2 py-1.5 rounded-md transition-all duration-200 hover:bg-primary hover:text-primary-foreground"
                    >
                      Brands
                    </Link>
                    <Link
                      href="/fabrics"
                      className="text-foreground px-2 py-1.5 rounded-md transition-all duration-200 hover:bg-primary hover:text-primary-foreground"
                    >
                      Fabrics
                    </Link>

                    <Link
                      href="/sizes"
                      className="text-foreground px-2 py-1.5 rounded-md transition-all duration-200 hover:bg-primary hover:text-primary-foreground"
                    >
                      Sizes
                    </Link>
                    <Link
                      href="/hsn"
                      className="text-foreground px-2 py-1.5 rounded-md transition-all duration-200 hover:bg-primary hover:text-primary-foreground"
                    >
                      HSN
                    </Link>
                  </>
                )}
              </nav>
            </div>

            <Sheet>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  className="mr-2 px-0 text-base hover:bg-transparent focus-visible:bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 md:hidden"
                >
                  <Menu className="h-6 w-6" />
                  <span className="sr-only">Toggle Menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="pr-0">
                <DialogTitle className="sr-only">Main navigation</DialogTitle>
                <nav className="grid gap-6 px-2 py-9">
                  <Link
                    href="/products"
                    className="text-foreground px-2 py-1.5 rounded-md transition-all duration-200 hover:bg-primary hover:text-primary-foreground"
                  >
                    Products
                  </Link>
                  {role !== undefined && role <= 1 && (
                    <>
                      <Link
                        href="/categories"
                        className="text-foreground px-2 py-1.5 rounded-md transition-all duration-200 hover:bg-primary hover:text-primary-foreground"
                      >
                        Categories
                      </Link>
                      <Link
                        href="/users"
                        className="text-foreground px-2 py-1.5 rounded-md transition-all duration-200 hover:bg-primary hover:text-primary-foreground"
                      >
                        Users
                      </Link>
                      <Link
                        href="/brands"
                        className="text-foreground px-2 py-1.5 rounded-md transition-all duration-200 hover:bg-primary hover:text-primary-foreground"
                      >
                        Brands
                      </Link>
                      <Link
                        href="/fabrics"
                        className="text-foreground px-2 py-1.5 rounded-md transition-all duration-200 hover:bg-primary hover:text-primary-foreground"
                      >
                        Fabrics
                      </Link>
                      <Link
                        href="/hsn"
                        className="text-foreground px-2 py-1.5 rounded-md transition-all duration-200 hover:bg-primary hover:text-primary-foreground"
                      >
                        HSN
                      </Link>
                      <Link
                        href="/sizes"
                        className="text-foreground px-2 py-1.5 rounded-md transition-all duration-200 hover:bg-primary hover:text-primary-foreground"
                      >
                        Sizes
                      </Link>
                    </>
                  )}
                </nav>
              </SheetContent>
            </Sheet>

            <div className="flex flex-1 items-center justify-between space-x-2 md:justify-end">
              <div className="w-full flex-1 md:w-auto md:flex-none">
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search products..."
                    className="pl-8 md:w-[300px] lg:w-[400px]"
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="h-auto px-3 py-2 text-sm font-medium"
                  >
                    {user?.email || "User"}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="start"
                  sideOffset={4}
                  className="min-w-[180px]" // Optional: match width for better alignment
                >
                  <DropdownMenuItem
                    onClick={() => router.push("/reset-password")}
                    className="cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4 mr-2" />
                    Reset Password
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setLogoutDialogOpen(true)}
                    className="cursor-pointer text-destructive"
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <Dialog
                open={logoutDialogOpen}
                onOpenChange={setLogoutDialogOpen}
              >
                <DialogContent aria-describedby="" className="max-w-sm">
                  <DialogTitle asChild>
                    <VisuallyHidden>Logout Confirmation</VisuallyHidden>
                  </DialogTitle>

                  <p>Are you sure you want to logout?</p>

                  <div className="flex justify-end gap-2 mt-4">
                    <Button
                      variant="secondary"
                      onClick={() => setLogoutDialogOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button onClick={handleLogout}>Yes,Logout</Button>
                  </div>
                </DialogContent>
              </Dialog>
              <ThemeToggle />
            </div>
          </>
        )}
      </div>
    </header>
  );
}

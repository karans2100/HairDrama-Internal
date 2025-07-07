"use client";

import { Inventory } from "@/middleware/models/procurement/Inventory";
import { Sku } from "@/middleware/models/procurement/Sku";
import { User } from "@/middleware/models/User";

interface AddRFQProps {
  allVendors: Array<User>;
  allSkus: Array<Sku>;
  allInventory: Array<Inventory>;
}

export default function AddRFQForm({
  allVendors,
  allSkus,
  allInventory,
}: AddRFQProps) {
  return "Karan";
}

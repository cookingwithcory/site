import type { Metadata } from "next";
import { AdminRecipes } from "@/components/AdminRecipes";

export const metadata: Metadata = {
  title: "Admin | Cooking With Cory",
};

export default function AdminPage() {
  return <AdminRecipes />;
}

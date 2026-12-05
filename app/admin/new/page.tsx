import type { Metadata } from "next";
import { RecipeForm } from "@/components/RecipeForm";

export const metadata: Metadata = {
  title: "New recipe | Cooking With Cory",
};

export default function NewRecipePage() {
  return <RecipeForm />;
}

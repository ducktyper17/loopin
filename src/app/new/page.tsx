import { getCategory } from "@/lib/categories";
import NewIntentForm from "./NewIntentForm";

export const dynamic = "force-dynamic";

export default async function NewPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category = "coffee" } = await searchParams;
  // validate; falls back to coffee if unknown
  let key = "coffee";
  try {
    key = getCategory(category).key;
  } catch {
    key = "coffee";
  }
  return <NewIntentForm categoryKey={key} />;
}

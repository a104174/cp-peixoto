import { MaterialManager } from "@/components/backoffice/material-manager";
import { listMaterials } from "@/lib/backoffice/data";

export const dynamic = "force-dynamic";

export default async function MaterialsPage({
  searchParams,
}: {
  searchParams: Promise<{ novo?: string }>;
}) {
  const [materials, params] = await Promise.all([listMaterials(true), searchParams]);

  return <MaterialManager initialMaterials={materials} startCreating={params.novo === "1"} />;
}

import { AssetDetailClient } from "@/modules/assets-catalog/components/AssetDetailClient";

export default async function AssetDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <AssetDetailClient slug={slug} />;
}

import { Shop, metadataFor } from "../../site";
type Props = { params: Promise<{ slug: string }> };
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: Props) {
  return metadataFor((await params).slug);
}
export default async function Page({ params }: Props) {
  return <Shop slug={(await params).slug} />;
}

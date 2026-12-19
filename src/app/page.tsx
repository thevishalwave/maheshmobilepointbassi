import { Shop, metadataFor } from "./site";
export const dynamic = "force-dynamic";
export const generateMetadata = () => metadataFor();
export default function Page() {
  return <Shop />;
}

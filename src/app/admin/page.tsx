import Admin from "./Admin";
import { operator } from "@/data";
export const metadata = {
  title: "Store administration",
  robots: { index: false, follow: false },
};
export default async function AdminPage() {
  return <Admin signed={!!(await operator())} />;
}

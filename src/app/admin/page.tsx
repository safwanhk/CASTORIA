import { AdminEditor } from "@/components/admin/AdminEditor";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { currentAdmin } from "@/lib/adminSession";

export const instant = false;

/** The editor is only sent to signed-in admins. Every action checks again. */
export default async function AdminPage() {
  const user = await currentAdmin();
  return user ? <AdminEditor canPublish={user.canPublish} userName={user.name} /> : <AdminLogin />;
}

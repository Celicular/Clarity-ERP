import { redirect } from "next/navigation";
import { getSession } from "../../lib/auth";
import DashboardShell from "./DashboardShell";

export default async function DashboardLayout() {
  const session = await getSession();
  if (!session) redirect("/login");

  const user = {
    id: session.id,
    name: session.name,
    email: session.email,
    role: session.role,
    first_login: session.first_login,
    profile_completed: session.profile_completed,
    department: session.department || null,
    designation: session.designation || null,
    sub_role_dept: session.sub_role_dept || null,
    sub_role_name: session.sub_role_name || null,
  };

  return <DashboardShell user={user} />;
}

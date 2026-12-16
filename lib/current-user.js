import { getSessionFromCookies } from "@/lib/auth";
import { getUserById } from "@/lib/users";
import { UserLookupUnavailableError } from "@/lib/session-status";

// El rol se relee de la BD: la cookie dura 7 días y puede traer uno ya revocado.
export async function getCurrentSession() {
  const session = await getSessionFromCookies();
  if (!session?.userId) return null;

  try {
    const user = await getUserById(session.userId);
    return user ? { ...session, role: user.role } : null;
  } catch (error) {
    if (!(error instanceof UserLookupUnavailableError)) throw error;
    // BD caída: se conserva la sesión, pero sin privilegios de admin.
    return session.role === "ADMIN" ? { ...session, role: null } : session;
  }
}

export async function getCurrentUser() {
  const session = await getCurrentSession();
  if (!session?.userId) return null;
  return await getUserById(session.userId);
}

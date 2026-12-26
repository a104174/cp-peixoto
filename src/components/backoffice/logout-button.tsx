import { logoutAction } from "@/lib/backoffice/auth-actions";
import { BackofficeIcon } from "./backoffice-icon";

export function LogoutButton() {
  return (
    <form action={logoutAction}>
      <button className="bo-nav-link" type="submit">
        <BackofficeIcon name="logout" size={20} />
        <span>Sair</span>
      </button>
    </form>
  );
}

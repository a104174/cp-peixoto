import Link from "next/link";

import { BackofficeIcon } from "./backoffice-icon";
import { BrandMark } from "./brand-mark";
import { LogoutButton } from "./logout-button";
import { BackofficeNavLink } from "./nav-link";
import { PopoverMenu } from "./popover-menu";

type BackofficeShellProps = {
  email: string;
  children: React.ReactNode;
};

const createLinks = [
  { href: "/backoffice/orcamentos/novo", label: "Novo orçamento" },
  { href: "/backoffice/clientes?novo=1", label: "Novo cliente" },
  { href: "/backoffice/materiais?novo=1", label: "Novo material" },
];

export function BackofficeShell({ email, children }: BackofficeShellProps) {
  const links = (
    <>
      <BackofficeNavLink href="/backoffice" icon="dashboard">Início</BackofficeNavLink>
      <BackofficeNavLink href="/backoffice/orcamentos" icon="quotes">Orçamentos</BackofficeNavLink>
      <BackofficeNavLink href="/backoffice/clientes" icon="clients">Clientes</BackofficeNavLink>
      <BackofficeNavLink href="/backoffice/materiais" icon="materials">Materiais</BackofficeNavLink>
    </>
  );
  const account = (
    <>
      <p className="bo-user-email" title={email}>{email}</p>
      <LogoutButton />
    </>
  );

  return (
    <div className="bo-shell">
      <aside className="bo-sidebar">
        <Link className="bo-brand" href="/backoffice">
          <BrandMark />
          <strong>CP Peixoto</strong>
        </Link>
        <nav aria-label="Navegação principal" className="bo-nav">{links}</nav>
        <div className="bo-sidebar-footer">{account}</div>
      </aside>
      <div className="bo-main">
        <header className="bo-mobile-header">
          <Link className="bo-brand" href="/backoffice">
            <BrandMark />
            <strong>CP Peixoto</strong>
          </Link>
          <PopoverMenu className="bo-main-menu" icon="menu" label="Menu" showLabel>
            <p className="bo-menu-title">Criar</p>
            {createLinks.map(({ href, label }) => (
              <Link className="bo-nav-link" href={href} key={href}>
                <BackofficeIcon name="plus" size={20} />
                <span>{label}</span>
              </Link>
            ))}
            <p className="bo-menu-title">Ir para</p>
            {links}
            <div className="bo-menu-account">{account}</div>
          </PopoverMenu>
        </header>
        <main className="bo-content">{children}</main>
      </div>
      <nav aria-label="Navegação principal" className="bo-tabbar">{links}</nav>
    </div>
  );
}

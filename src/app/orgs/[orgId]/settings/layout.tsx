import { SettingsNav } from "./settings-nav";

export default function Layout({ children }: LayoutProps<"/orgs/[orgId]/settings">) {
  return (
    <div className="flex min-h-dvh">
      <SettingsNav />
      <div className="min-w-0 flex-1 px-8 py-6">
        <div className="max-w-4xl">{children}</div>
      </div>
    </div>
  );
}

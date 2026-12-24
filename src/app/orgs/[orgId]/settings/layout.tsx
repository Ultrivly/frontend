import { SettingsNav } from "./settings-nav";

export default function Layout({ children }: LayoutProps<"/orgs/[orgId]/settings">) {
  return (
    <div className="flex flex-col lg:min-h-dvh lg:flex-row">
      <SettingsNav />
      <div className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
        <div className="max-w-4xl">{children}</div>
      </div>
    </div>
  );
}

import { AppShell } from "@/components/shell/app-shell";

export default function ApplicationLayout({ children }: LayoutProps<"/">) {
  return <AppShell>{children}</AppShell>;
}

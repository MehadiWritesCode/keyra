import { VaultGate } from "@/components/auth/VaultGate";

export default function DashboardGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <VaultGate>{children}</VaultGate>;
}

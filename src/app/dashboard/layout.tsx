/*
 * Keyra - A personal, zero-knowledge password manager
 * Copyright (C) 2026 Md. Mehadi Hasan
 *
 * SPDX-License-Identifier: AGPL-3.0-only
 *
 * Licensed under the GNU AGPL-3.0-only, with additional terms under
 * Section 7 of the AGPL-3.0. See LICENSE and NOTICE for details.
 *
 * Original Author: Md. Mehadi Hasan
 */

import { VaultGate } from "@/components/auth/VaultGate";

export default function DashboardGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <VaultGate>{children}</VaultGate>;
}

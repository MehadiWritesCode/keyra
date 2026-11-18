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

import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Terms of Service — Keyra",
};

const LAST_UPDATED = "August 26, 2026";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-8">
      <h2 className="text-base font-semibold text-slate-900 dark:text-white">
        {title}
      </h2>
      <div className="mt-2 space-y-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        {children}
      </div>
    </section>
  );
}

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-white dark:bg-slate-900">
      <div className="w-full max-w-2xl mx-auto px-5 py-6 sm:py-10">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </Link>

        <div className="mt-5">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Terms of Service
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Last updated: {LAST_UPDATED}
          </p>
        </div>

        <p className="mt-6 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Keyra is a personal, independently-run project, built and maintained
          by M. Mehadi Hasan as an individual, not a registered business. By
          creating an account or otherwise using Keyra, you agree to the terms
          below. Please read them before storing anything sensitive.
        </p>

        <Section title='1. Provided "as is", no warranty'>
          <p>
            Keyra is provided &quot;as is&quot; and &quot;as available&quot;,
            without warranties of any kind, express or implied — including,
            without limitation, warranties of merchantability, fitness for a
            particular purpose, availability, accuracy, or that the service will
            be uninterrupted, secure, or error-free.
          </p>
          <p>
            This is a project maintained by one person in a personal capacity,
            without a company, support contract, or service-level agreement
            behind it.
          </p>
        </Section>

        <Section title="2. No liability">
          <p>
            To the maximum extent permitted by applicable law, M. Mehadi Hasan
            shall not be liable for any direct, indirect, incidental, special,
            consequential, or exemplary damages — including but not limited to
            loss of data, loss of access to accounts, loss of passwords,
            financial loss, or any other damages — arising out of or in
            connection with your use of, or inability to use, Keyra, even if
            advised of the possibility of such damages.
          </p>
          <p>
            You use Keyra entirely at your own risk. This applies whether a
            claim arises from a bug, downtime, data loss, unauthorized access, a
            security vulnerability, or any other cause.
          </p>
        </Section>

        <Section title="3. You are responsible for your master password">
          <p>
            Keyra uses zero-knowledge, client-side encryption. Your master
            password is never sent to or stored on any server, in any form. This
            means nobody — including the developer — can reset, recover, or
            decrypt your vault if you forget your master password. Losing it
            means permanent, irreversible loss of access to everything stored in
            your vault.
          </p>
          <p>
            You are solely responsible for choosing a master password you can
            remember (or storing it somewhere safe), and for keeping it
            confidential. The developer bears no responsibility for data loss
            resulting from a forgotten or compromised master password.
          </p>
        </Section>

        <Section title="4. Security is not guaranteed">
          <p>
            Keyra is built with security in mind — client-side encryption, no
            plaintext secrets on the server — but no software can guarantee
            absolute security. You acknowledge that no method of electronic
            storage or transmission is 100% secure, and that use of Keyra to
            store passwords or other sensitive data is at your own risk.
          </p>
          <p>
            The developer disclaims all liability for any unauthorized access
            to, alteration of, or disclosure of your data, however caused,
            including through vulnerabilities in Keyra itself, its dependencies,
            or the third-party services it relies on (Supabase, Google Sign-In,
            Have I Been Pwned).
          </p>
        </Section>

        <Section title="5. Open source, self-hosting, and forks">
          <p>
            Keyra&apos;s source code is published under the GPL v3 license.
            Anyone may run, modify, self-host, or fork it. If you deploy or use
            an instance of Keyra that is not operated by M. Mehadi Hasan, these
            Terms and the accompanying Privacy Policy apply only to the instance
            he operates — not to any self-hosted copy or fork, which is the sole
            responsibility of whoever deploys it.
          </p>
          <p>
            Conversely, if you self-host or fork Keyra, you take on full
            responsibility for its security, configuration, and the handling of
            any data your deployment stores. The developer provides the code
            as-is and has no obligation or liability related to deployments he
            does not operate.
          </p>
        </Section>

        <Section title="6. Acceptable use">
          <p>
            You agree not to use Keyra for any unlawful purpose, to attempt to
            disrupt or gain unauthorized access to the service, or to use it in
            a way that could damage, disable, or impair it for other users.
          </p>
        </Section>

        <Section title="7. Availability and changes">
          <p>
            Keyra is maintained on a best-effort, volunteer basis. Features,
            availability, and these Terms may change or be discontinued at any
            time, without notice, at the developer&apos;s discretion. Continued
            use of Keyra after changes to these Terms constitutes acceptance of
            the updated Terms.
          </p>
        </Section>

        <Section title="8. Termination">
          <p>
            You may stop using Keyra and delete your account at any time. The
            developer may suspend or terminate access to the service, for any
            user, at his discretion — for example, in cases of abuse or misuse.
          </p>
        </Section>

        <Section title="9. Contact">
          <p>
            Questions about these Terms can be sent to{" "}
            <Link
              href="mailto:support@keyra.app"
              className="text-blue-600 dark:text-blue-400 underline underline-offset-2"
            >
              support@keyra.app
            </Link>
            .
          </p>
        </Section>

        <p className="mt-10 text-xs text-slate-400 dark:text-slate-500 leading-relaxed border-t border-slate-100 dark:border-slate-800 pt-4">
          This document is a plain-language template for a personal,
          independently-run project and is not formal legal advice. If Keyra
          grows to handle many users or sensitive data at scale, consider having
          these Terms reviewed by a lawyer in your jurisdiction.
        </p>
      </div>
    </div>
  );
}

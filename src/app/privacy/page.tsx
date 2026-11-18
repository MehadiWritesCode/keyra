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
  title: "Privacy Policy — Keyra",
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

export default function PrivacyPolicyPage() {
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
            Privacy Policy
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Last updated: {LAST_UPDATED}
          </p>
        </div>

        <p className="mt-6 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Keyra is a personal, independently-run project built and maintained by
          M. Mehadi Hasan. It is not a company or a commercial service — there
          is no team, no funding, and no business behind it. This policy
          explains what data Keyra handles and why, in plain language.
        </p>

        <Section title="1. What Keyra never sees">
          <p>
            Keyra is built as a zero-knowledge password manager. Your master
            password is never transmitted to, or stored on, any server — it is
            used only in your browser to derive an encryption key. That
            derivation happens entirely on your device using the Web Crypto API
            and a WASM key-derivation function.
          </p>
          <p>
            Everything you save in your vault — site names, usernames,
            passwords, notes, custom fields, folder names, and attachments — is
            encrypted (AES-256-GCM) in your browser before it is ever sent
            anywhere. The server only ever stores ciphertext. Nobody with access
            to the database, including the developer, can read the contents of
            your vault without your master password.
          </p>
        </Section>

        <Section title="2. What is collected">
          <p>To operate the service, the following is stored:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              Your email address and basic profile info from Google Sign-In,
              used for authentication.
            </li>
            <li>
              Encrypted vault data (items, folder names, attachments) as opaque
              ciphertext, plus non-sensitive metadata needed to operate the app:
              creation/update timestamps, favorite flag, item type, and folder
              relationships.
            </li>
            <li>
              A salt and iteration count used to derive your encryption key from
              your master password, and your vault key wrapped (encrypted) by
              that derived key — neither is usable without your master password.
            </li>
          </ul>
          <p>
            No analytics, tracking pixels, or advertising SDKs are used. Keyra
            does not sell, rent, or share your data with third parties for
            marketing purposes — there is no such infrastructure in this
            project.
          </p>
        </Section>

        <Section title="3. Third-party services">
          <p>Keyra relies on a small number of third-party services:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>
              <strong>Supabase</strong> — hosts authentication, the database,
              and encrypted file storage.
            </li>
            <li>
              <strong>Google Sign-In</strong> — handles identity verification.
              Google&apos;s own privacy policy applies to that interaction.
            </li>
            <li>
              <strong>Have I Been Pwned (Pwned Passwords API)</strong> — used
              only if you manually run the optional breach check in the Security
              Check page. Your passwords are never sent to this service; only
              the first five characters of a SHA-1 hash of a password are sent,
              using k-anonymity, which is not enough information to reconstruct
              your password. This check is opt-in and never runs automatically.
            </li>
          </ul>
        </Section>

        <Section title="4. Data retention and deletion">
          <p>
            Deleted vault items go to Trash and can be permanently deleted from
            there, or emptied entirely, at any time. You may request full
            account and data deletion by contacting the developer (see Contact,
            below). Because your data is encrypted client-side, if you lose your
            master password, the developer cannot recover or decrypt your vault
            for you — see the Terms of Service for more on this.
          </p>
        </Section>

        <Section title="5. Self-hosted or forked instances">
          <p>
            Keyra&apos;s source code is open (GPL v3). If you are using an
            instance of Keyra that is not deployed and operated by M. Mehadi
            Hasan — for example, a self-hosted copy, a fork, or an instance run
            by someone else — this privacy policy does not apply to that
            instance. The operator of that instance is solely responsible for
            how it handles your data.
          </p>
        </Section>

        <Section title="6. Children's privacy">
          <p>
            Keyra is not directed at children and is not knowingly used to
            collect data from children under the age of 13 (or the relevant
            minimum age in your jurisdiction).
          </p>
        </Section>

        <Section title="7. Changes to this policy">
          <p>
            This policy may be updated as the project changes. Material changes
            will be reflected by updating the &quot;Last updated&quot; date
            above.
          </p>
        </Section>

        <Section title="8. Contact">
          <p>
            Questions about this policy or your data can be sent to{" "}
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
          This is a plain-language policy for a personal, independently-run
          project and is not formal legal advice. See the{" "}
          <Link
            href="/terms"
            className="underline underline-offset-2 hover:text-slate-600 dark:hover:text-slate-300"
          >
            Terms of Service
          </Link>{" "}
          for the full disclaimer of liability.
        </p>
      </div>
    </div>
  );
}

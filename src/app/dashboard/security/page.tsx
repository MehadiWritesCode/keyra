"use client";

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

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ShieldCheck,
  ShieldAlert,
  KeyRound,
  Copy,
  Clock,
  Link2Off,
  Layers,
  Loader2,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";
import { DashboardLayout } from "@/components/layouts/DashboardLayout";
import { useVault } from "@/hooks/useVault";
import {
  auditVaultItems,
  summarizeAudit,
  checkBreachesForItems,
  type AuditItem,
} from "@/lib/security/audit";
import { useLogout } from "@/hooks/useLogout";

type BreachState = "idle" | "checking" | "done" | "error";

function ScoreRing({ score }: { score: number }) {
  const color =
    score >= 80
      ? "text-emerald-500"
      : score >= 50
        ? "text-amber-500"
        : "text-red-500";

  const circumference = 2 * Math.PI * 42;
  const offset = circumference * (1 - score / 100);

  return (
    <div className="relative w-28 h-28 shrink-0">
      <svg viewBox="0 0 100 100" className="w-28 h-28 -rotate-90">
        <circle
          cx="50"
          cy="50"
          r="42"
          fill="none"
          strokeWidth="8"
          className="stroke-slate-100 dark:stroke-slate-800"
        />
        <circle
          cx="50"
          cy="50"
          r="42"
          fill="none"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={`${color} transition-all duration-500`}
          stroke="currentColor"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`text-2xl font-bold ${color}`}>{score}</span>
        <span className="text-[0.65rem] text-slate-400 dark:text-slate-500">
          / 100
        </span>
      </div>
    </div>
  );
}

function IssueSection({
  icon: Icon,
  title,
  description,
  items,
  renderDetail,
  emptyLabel,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  items: AuditItem[];
  renderDetail: (item: AuditItem) => ReactNode;
  emptyLabel: string;
}) {
  if (items.length === 0) {
    return (
      <div className="py-4 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 bg-emerald-50 dark:bg-emerald-950/40">
            <CheckCircle2 className="w-[18px] h-[18px] text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-900 dark:text-white">
              {title}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {emptyLabel}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="py-4 border-b border-slate-100 dark:border-slate-800">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 bg-amber-50 dark:bg-amber-950/40">
          <Icon className="w-[18px] h-[18px] text-amber-600 dark:text-amber-400" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-slate-900 dark:text-white">
            {title}
            <span className="ml-1.5 text-xs font-normal text-slate-400">
              ({items.length})
            </span>
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {description}
          </p>
        </div>
      </div>

      <ul className="mt-3 ml-12 space-y-2">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex items-center justify-between gap-2 text-sm"
          >
            <span className="truncate text-slate-700 dark:text-slate-300">
              {item.site || "Untitled"}
              {item.username && (
                <span className="text-slate-400 dark:text-slate-500">
                  {" "}
                  · {item.username}
                </span>
              )}
            </span>
            <span className="shrink-0 text-xs text-slate-400 dark:text-slate-500">
              {renderDetail(item)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function SecurityCheckPage() {
  const handleLogout = useLogout();
  const { items, loading } = useVault();

  const auditItems = useMemo(() => auditVaultItems(items), [items]);

  const [breachResults, setBreachResults] = useState<Map<string, number>>(
    new Map(),
  );
  const [breachState, setBreachState] = useState<BreachState>("idle");
  const [breachProgress, setBreachProgress] = useState({ done: 0, total: 0 });

  // Merge breach results (keyed by password) into the audit rows.
  const enrichedItems = useMemo(() => {
    if (breachResults.size === 0) return auditItems;
    return auditItems.map((audit) => {
      const source = items.find((i) => i.id === audit.id);
      const password = source?.password ?? "";
      const count = breachResults.get(password);
      if (count === undefined) return audit;
      return {
        ...audit,
        breachChecked: true,
        breached: count > 0,
        breachCount: count,
        hasIssue: audit.hasIssue || count > 0,
      };
    });
  }, [auditItems, breachResults, items]);

  const summary = useMemo(() => summarizeAudit(enrichedItems), [enrichedItems]);

  const weakItems = enrichedItems.filter((i) => i.weak);
  const reusedItems = enrichedItems.filter((i) => i.reused);
  const oldItems = enrichedItems.filter((i) => i.old);
  const insecureUrlItems = enrichedItems.filter((i) => i.insecureUrl);
  const duplicateSiteItems = enrichedItems.filter((i) => i.duplicateSite);
  const breachedItems = enrichedItems.filter((i) => i.breached);

  const runBreachCheck = async () => {
    if (!navigator.onLine) {
      setBreachState("error");
      return;
    }
    setBreachState("checking");
    setBreachProgress({ done: 0, total: 0 });

    const passwordsById = new Map(items.map((i) => [i.id, i.password]));

    try {
      const result = await checkBreachesForItems(
        auditItems,
        passwordsById,
        (done, total) => setBreachProgress({ done, total }),
      );
      setBreachResults(result);
      setBreachState("done");
    } catch {
      setBreachState("error");
    }
  };

  return (
    <DashboardLayout onLogout={handleLogout}>
      <div className="w-full max-w-md mx-auto px-5 py-6 sm:py-10">
        <Link
          href="/dashboard/vault"
          className="inline-flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </Link>

        <div className="mt-5">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Security Check
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            A privacy-first health check of your vault — everything below runs
            in your browser.
          </p>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16 text-slate-400">
            <Loader2 className="w-5 h-5 animate-spin" />
          </div>
        ) : items.length === 0 ? (
          <div className="mt-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No vault items yet — add something to your vault to run a check.
          </div>
        ) : (
          <>
            <div className="mt-7 pb-6 border-b border-slate-100 dark:border-slate-800 flex items-center gap-5">
              <ScoreRing score={summary.score} />
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  {summary.score >= 80
                    ? "Your vault looks healthy"
                    : summary.score >= 50
                      ? "A few things to clean up"
                      : "Several issues need attention"}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {summary.total} item{summary.total === 1 ? "" : "s"} checked
                  {" · "}
                  {enrichedItems.filter((i) => i.hasIssue).length} flagged
                </p>
              </div>
            </div>

            <div className="mt-2">
              <IssueSection
                icon={KeyRound}
                title="Weak passwords"
                description="Short or low-complexity — consider regenerating."
                items={weakItems}
                emptyLabel="No weak passwords found."
                renderDetail={(i) => i.strengthLabel}
              />

              <IssueSection
                icon={Copy}
                title="Reused passwords"
                description="Same password used across multiple items."
                items={reusedItems}
                emptyLabel="No reused passwords."
                renderDetail={(i) => `used ×${i.reusedCount}`}
              />

              <IssueSection
                icon={Clock}
                title="Old passwords"
                description="Added 6+ months ago — worth rotating."
                items={oldItems}
                emptyLabel="Nothing old enough to flag."
                renderDetail={(i) => `${i.ageDays}d`}
              />

              <IssueSection
                icon={Link2Off}
                title="Insecure URLs"
                description="Site URL uses http:// instead of https://."
                items={insecureUrlItems}
                emptyLabel="All saved URLs use https."
                renderDetail={() => "http"}
              />

              <IssueSection
                icon={Layers}
                title="Duplicate entries"
                description="Multiple items saved for the same site."
                items={duplicateSiteItems}
                emptyLabel="No duplicate sites."
                renderDetail={() => ""}
              />

              {/* Breach check — opt-in, since it calls an external API */}
              <div className="py-4">
                <div className="flex items-center gap-3">
                  <div
                    className={[
                      "w-9 h-9 rounded-full flex items-center justify-center shrink-0",
                      breachedItems.length > 0
                        ? "bg-red-50 dark:bg-red-950/40"
                        : "bg-slate-100 dark:bg-slate-800",
                    ].join(" ")}
                  >
                    <ShieldAlert
                      className={[
                        "w-[18px] h-[18px]",
                        breachedItems.length > 0
                          ? "text-red-600 dark:text-red-400"
                          : "text-slate-600 dark:text-slate-300",
                      ].join(" ")}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-white">
                      Breached passwords
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Checks each password against Have I Been Pwned. Only the
                      first 5 characters of a hash ever leave your browser —
                      never the password itself.
                    </p>
                  </div>
                </div>

                <div className="mt-3 ml-12">
                  {breachState === "idle" && (
                    <button
                      onClick={runBreachCheck}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 dark:text-blue-400"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      Run breach check
                    </button>
                  )}

                  {breachState === "checking" && (
                    <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Checking {breachProgress.done}/{breachProgress.total}
                      {" unique passwords…"}
                    </div>
                  )}

                  {breachState === "error" && (
                    <div className="text-sm text-red-600 dark:text-red-400">
                      Couldn&apos;t complete the check — make sure you&apos;re
                      online and try again.
                      <button
                        onClick={runBreachCheck}
                        className="ml-2 inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 font-medium"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        Retry
                      </button>
                    </div>
                  )}

                  {breachState === "done" && (
                    <ul className="space-y-2">
                      {breachedItems.length === 0 ? (
                        <li className="text-sm text-slate-500 dark:text-slate-400">
                          None of your passwords were found in known breaches.
                        </li>
                      ) : (
                        breachedItems.map((item) => (
                          <li
                            key={item.id}
                            className="flex items-center justify-between gap-2 text-sm"
                          >
                            <span className="truncate text-slate-700 dark:text-slate-300">
                              {item.site || "Untitled"}
                              {item.username && (
                                <span className="text-slate-400 dark:text-slate-500">
                                  {" "}
                                  · {item.username}
                                </span>
                              )}
                            </span>
                            <span className="shrink-0 text-xs text-red-500">
                              seen {item.breachCount.toLocaleString()}×
                            </span>
                          </li>
                        ))
                      )}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          </>
        )}

        <p className="text-xs text-slate-400 dark:text-slate-500 leading-relaxed mt-6">
          All checks except the breach lookup run entirely on-device. Nothing
          about your vault is ever sent anywhere.
        </p>
      </div>
    </DashboardLayout>
  );
}

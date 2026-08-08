import type { ReactNode } from "react";
import Image from "next/image";

interface Props {
  title: string;
  subtitle?: string;
  children: ReactNode;
}

export function AuthLayout({ title, subtitle, children }: Props) {
  return (
    <div className="min-h-screen flex flex-col bg-white dark:bg-slate-950">
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="flex flex-col items-center text-center mb-9">
            <Image
              src="/icons/logo.svg"
              alt="Keyra"
              width={52}
              height={52}
              className="rounded-[14px]"
              priority
            />
            <h1 className="font-semibold text-[1.6rem] tracking-[-0.02em] text-slate-900 dark:text-white mt-4">
              {title}
            </h1>
            {subtitle && (
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 leading-relaxed max-w-xs">
                {subtitle}
              </p>
            )}
          </div>
          {children}
        </div>
      </div>
      <footer className="px-6 py-6 text-center">
        <p className="text-[0.75rem] text-slate-400">
          Design &amp; development by{" "}
          <span className="text-slate-600 dark:text-slate-300 font-medium">
            M. Mehadi Hasan
          </span>
        </p>
      </footer>
    </div>
  );
}

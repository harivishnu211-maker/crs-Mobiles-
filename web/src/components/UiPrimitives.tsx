import React from 'react';

export function PageHeadline({
  title,
  subtitle,
  action
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#111111]">{title}</h2>
        {subtitle && <p className="mt-0.5 text-sm text-[#666666]">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function PrimaryButton({
  children,
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-lg bg-[#111111] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-black/85 disabled:cursor-not-allowed disabled:opacity-45 ${className}`}
    >
      {children}
    </button>
  );
}

export function SecondaryButton({
  children,
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-lg border border-[#E5E5E5] bg-white px-4 py-2.5 text-sm font-semibold text-[#111111] transition hover:bg-[#F7F7F7] disabled:cursor-not-allowed disabled:opacity-45 ${className}`}
    >
      {children}
    </button>
  );
}

export function StatusBadge({
  label,
  tone = 'neutral'
}: {
  label: string;
  tone?: 'neutral' | 'success' | 'warning' | 'danger';
}) {
  const palette =
    tone === 'success'
      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
      : tone === 'warning'
        ? 'bg-amber-50 text-amber-800 border-amber-200'
        : tone === 'danger'
          ? 'bg-red-50 text-red-700 border-red-200'
          : 'bg-[#F7F7F7] text-[#111111] border-[#E5E5E5]';
  return (
    <span className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-semibold ${palette}`}>
      {label}
    </span>
  );
}

export function ModalShell({
  title,
  onClose,
  children
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4">
      <div className="max-h-[92vh] w-full sm:max-w-xl overflow-y-auto rounded-t-2xl sm:rounded-xl border border-[#E5E5E5] bg-white p-5 sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-4 border-b border-[#E5E5E5] pb-3">
          <h3 className="text-lg font-bold text-[#111111]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E5E5E5] px-2.5 py-1 text-xs font-semibold text-[#111111] hover:bg-[#F7F7F7]"
          >
            Close
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default function LoadingPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-surface-950">
      <div className="flex flex-col items-center gap-4">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary-500 border-t-transparent" />
        <div className="space-y-2 text-center">
          <p className="text-sm font-medium text-surface-300">Loading HomelabOS</p>
          <p className="text-xs text-surface-500">Preparing your dashboard...</p>
        </div>
      </div>
    </div>
  );
}

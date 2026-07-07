export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-surface-950 p-4">
      <div className="animated-gradient fixed -top-40 -left-40 h-[500px] w-[500px] rounded-full opacity-20 blur-3xl" />
      <div className="animated-gradient fixed -bottom-40 -right-40 h-[500px] w-[500px] rounded-full opacity-20 blur-3xl" />
      <div className="animated-gradient fixed top-1/2 left-1/2 h-[300px] w-[300px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-10 blur-3xl" />
      {children}
    </div>
  );
}

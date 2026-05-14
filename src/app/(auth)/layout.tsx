export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-card border rounded-lg shadow-sm p-8">
        {children}
      </div>
    </div>
  );
}

import Strands from "@/components/Strands";

export default function LandingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      <div className="absolute inset-0">
        <Strands style={undefined} />
      </div>

      <div className="relative z-10 flex justify-center items-center">
        {children}
      </div>
    </div>
  );
}

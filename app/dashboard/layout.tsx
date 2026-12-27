
import { SidebarProvider } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getAllPlaygroundForCurrentUser } from "@/modules/dashboard/actions";
import { DashboardSidebar } from "@/modules/dashboard/components/DashboardSidebar";


export default async function LandingLayout({
  children,
}: {
  children: React.ReactNode;
}) {

  const playgrounds = await getAllPlaygroundForCurrentUser();
  const iconMap = {
    "REACT": "react-logo.svg",
    "NEXTJS": "nextjs-logo.svg",
    "VUE": "vuejs-logo.svg",
    "ANGULAR": "angular-logo.svg",
    "EXPRESS": "expressjs-logo.svg",
    "HONO": "hono-logo.svg",
  };

  const formattedPlaygrounds = playgrounds?.map((playground) => {
    return {
      id: playground.id,
      name: playground.title,
      icon: iconMap[playground.template],
      starred: playground.starred,
    };
  }) ?? [];

  return (
    <TooltipProvider>
      <SidebarProvider>
        <div className="flex min-h-screen overflow-x-hidden w-full">
          <DashboardSidebar initialPlaygroundData={formattedPlaygrounds} />
          <main className="flex-1">
            {children}
          </main>
        </div>
      </SidebarProvider>
    </TooltipProvider>
  );
}
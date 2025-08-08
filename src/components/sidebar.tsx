import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutGrid,
  FileText,
  ShoppingBag,
  ClipboardList,
  CheckSquare,
  Database,
  Layers,
  Users,
  Folder,
  HelpCircle,
  Settings,
  ChevronLeft,
  ChevronRight,
  Menu,
  Video,
  MoreHorizontal,
  DollarSign,
  Receipt
} from "lucide-react";
import { useState, useEffect } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";

interface SidebarProps extends React.HTMLAttributes<HTMLDivElement> {
  isCollapsed?: boolean;
  onToggle?: () => void;
}

export function Sidebar({ className, isCollapsed: propIsCollapsed, onToggle: propOnToggle }: SidebarProps) {
  const location = useLocation();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const isMobile = useIsMobile();
  
  // Initialize sidebar state based on screen size if no prop is provided
  useEffect(() => {
    if (propIsCollapsed === undefined) {
      setIsCollapsed(isMobile);
    }
  }, [isMobile, propIsCollapsed]);
  
  // Sync with prop if provided
  useEffect(() => {
    if (propIsCollapsed !== undefined) {
      setIsCollapsed(propIsCollapsed);
    }
  }, [propIsCollapsed]);
  
  const toggleSidebar = () => {
    if (propOnToggle) {
      propOnToggle();
    } else {
      setIsCollapsed(!isCollapsed);
    }
  };
  
  const isActive = (path: string) => {
    return location.pathname === path;
  };
  
  const navItems = [
    { icon: LayoutGrid, label: "Dashboard", path: "/" },
    { icon: Layers, label: "Projects", path: "/projects" },
    { icon: ClipboardList, label: "Tasks", path: "/tasks" },
    { icon: Receipt, label: "Invoices", path: "/invoice" },
    { icon: Video, label: "Meetings", path: "/meeting" },
    { icon: DollarSign, label: "Finances", path: "/finances" },
    { icon: Users, label: "Users", path: "/users" },
    { icon: Folder, label: "Files", path: "/files" },
  ];

  // Main navigation items for bottom bar (first 3)
  const mainNavItems = navItems.slice(0, 3);
  
  // Additional items for more menu (4th item onwards)
  const moreNavItems = navItems.slice(3);
  
  // Desktop Sidebar
  const DesktopSidebar = () => (
    <div className={cn(
      "flex flex-col h-screen bg-background border-r transition-all duration-300 fixed left-0 top-0 z-30",
      isCollapsed ? "w-[60px]" : "w-[240px]",
      className
    )}>
      <div className="flex h-14 items-center justify-between border-b px-3">
        {!isCollapsed && (
          <div className="font-semibold text-lg">Panze Studio</div>
        )}
        <Button variant="ghost" size="icon" className="h-9 w-9" onClick={toggleSidebar}>
          {isCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          <span className="sr-only">Toggle Sidebar</span>
        </Button>
      </div>
      <TooltipProvider delayDuration={0}>
        <nav className="grid gap-1 px-2 py-2 max-h-[calc(80vh-3.5rem)] overflow-y-auto">
          {navItems.map((item, index) => (
            <Tooltip key={index}>
              <TooltipTrigger asChild>
                <Button
                  variant={isActive(item.path) ? "secondary" : "ghost"}
                  size={isCollapsed ? "icon" : "default"}
                  className={cn(
                    "h-8",
                    isCollapsed ? "w-9 justify-center" : "w-full justify-start"
                  )}
                  asChild
                >
                  <Link to={item.path}>
                    <item.icon className={cn("h-4 w-4", !isCollapsed && "mr-2")} />
                    {!isCollapsed && <span className="text-sm">{item.label}</span>}
                    <span className="sr-only">{item.label}</span>
                  </Link>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right" className={cn(!isCollapsed && "hidden")}>
                {item.label}
              </TooltipContent>
            </Tooltip>
          ))}
        </nav>
      </TooltipProvider>
      <div className="flex flex-col gap-1 p-2 mt-auto border-t">
        <TooltipProvider delayDuration={0}>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button 
                variant="ghost" 
                size={isCollapsed ? "icon" : "default"}
                className={cn(
                  "h-8",
                  isCollapsed ? "w-9 justify-center" : "w-full justify-start"
                )}
                asChild
              >
                <Link to="/help">
                  <HelpCircle className={cn("h-4 w-4", !isCollapsed && "mr-2")} />
                  {!isCollapsed && <span className="text-sm">Help</span>}
                  <span className="sr-only">Help</span>
                </Link>
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right" className={cn(!isCollapsed && "hidden")}>
              Help
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <TooltipProvider delayDuration={0}>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button 
                variant="ghost" 
                size={isCollapsed ? "icon" : "default"}
                className={cn(
                  "h-8",
                  isCollapsed ? "w-9 justify-center" : "w-full justify-start"
                )}
                asChild
              >
                <Link to="/settings">
                  <Settings className={cn("h-4 w-4", !isCollapsed && "mr-2")} />
                  {!isCollapsed && <span className="text-sm">Settings</span>}
                  <span className="sr-only">Settings</span>
                </Link>
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right" className={cn(!isCollapsed && "hidden")}>
              Settings
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </div>
  );

  // Mobile Bottom Navigation
  const MobileBottomNav = () => (
    <>
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-background border-t md:hidden">
        <div className="flex items-center justify-around px-2 py-2">
          {mainNavItems.map((item, index) => (
            <Button
              key={index}
              variant={isActive(item.path) ? "secondary" : "ghost"}
              size="icon"
              className={cn(
                "h-16 w-16 flex flex-col items-center justify-center gap-1 p-0 transition-all duration-200",
                isActive(item.path) ? "rounded-xl" : "rounded-full hover:rounded-xl"
              )}
              asChild
            >
              <Link to={item.path} className="flex flex-col items-center justify-center gap-1">
                <item.icon className="h-5 w-5" />
                <span className="text-xs font-medium">{item.label}</span>
                <span className="sr-only">{item.label}</span>
              </Link>
            </Button>
          ))}
          
          {/* More Menu */}
          <Sheet>
            <SheetTrigger asChild>
              <Button
                variant={isActive("/more") ? "secondary" : "ghost"}
                size="icon"
                className={cn(
                  "h-16 w-16 flex flex-col items-center justify-center gap-1 p-0 transition-all duration-200",
                  isActive("/more") ? "rounded-xl" : "rounded-full hover:rounded-xl"
                )}
              >
                <MoreHorizontal className="h-5 w-5" />
                <span className="text-xs font-medium">More</span>
                <span className="sr-only">More</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="h-[60vh]">
              <SheetHeader className="pb-4">
                <SheetTitle>More Options</SheetTitle>
              </SheetHeader>
              <ScrollArea className="h-full">
                <div className="grid grid-cols-2 gap-3 px-4 pb-6">
                  {moreNavItems.map((item, index) => (
                    <Button
                      key={index}
                      variant={isActive(item.path) ? "secondary" : "outline"}
                      className="h-16 flex flex-col items-center justify-center gap-2 p-2"
                      asChild
                    >
                      <Link to={item.path}>
                        <item.icon className="h-6 w-6" />
                        <span className="text-sm">{item.label}</span>
                      </Link>
                    </Button>
                  ))}
                  <Button
                    variant="outline"
                    className="h-16 flex flex-col items-center justify-center gap-2 p-2"
                    asChild
                  >
                    <Link to="/help">
                      <HelpCircle className="h-6 w-6" />
                      <span className="text-sm">Help</span>
                    </Link>
                  </Button>
                  <Button
                    variant="outline"
                    className="h-16 flex flex-col items-center justify-center gap-2 p-2"
                    asChild
                  >
                    <Link to="/settings">
                      <Settings className="h-6 w-6" />
                      <span className="text-sm">Settings</span>
                    </Link>
                  </Button>
                </div>
              </ScrollArea>
            </SheetContent>
          </Sheet>
        </div>
      </div>
      
      {/* Add bottom padding to main content on mobile */}
      <div className="pb-20 md:hidden" />
    </>
  );
  
  return (
    <>
      {/* Desktop Sidebar */}
      <div className="hidden md:block">
        <DesktopSidebar />
      </div>
      
      {/* Mobile Bottom Navigation */}
      <div className="md:hidden">
        <MobileBottomNav />
      </div>
    </>
  );
}

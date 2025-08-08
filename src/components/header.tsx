import { Link } from "react-router-dom";
import { ModeToggle } from "@/components/mode-toggle";
import { Bell, RotateCw, HelpCircle, Settings, Menu, User, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useAuth } from "@/context/authContext";
import { useState, useEffect } from "react";
import { supabase } from "@/supabaseClient";
import { LogoutButton } from "@/components/logout-button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useIsMobile } from "@/hooks/use-mobile";

interface HeaderProps {
  isCollapsed: boolean;
}

export function Header({ isCollapsed }: HeaderProps) {
  const { user } = useAuth();
  const [userName, setUserName] = useState<string>("");
  const [pendingInvites, setPendingInvites] = useState(0);
  const isMobile = useIsMobile();
  
  useEffect(() => {
    async function getUserProfile() {
      if (!user) return;
      
      try {
        const { data, error } = await supabase
          .from("users")
          .select("full_name")
          .eq("id", user.id)
          .single();
          
        if (error) {
          console.error("Error fetching user profile:", error);
          return;
        }
        
        if (data?.full_name) {
          setUserName(data.full_name);
        }
      } catch (error) {
        console.error("Error:", error);
      }
    }
    
    getUserProfile();
  }, [user]);
  
  useEffect(() => {
    async function fetchPendingInvites() {
      if (!user) return;
      const { count } = await supabase
        .from("project_invitations")
        .select("id", { count: "exact", head: true })
        .eq("invitee_email", user.email)
        .eq("status", "PENDING");
      setPendingInvites(count || 0);
    }
    fetchPendingInvites();
  }, [user]);
  
  // Get user initials for avatar
  const getUserInitials = () => {
    if (userName) {
      const nameParts = userName.split(" ");
      if (nameParts.length >= 2) {
        return `${nameParts[0].charAt(0)}${nameParts[1].charAt(0)}`.toUpperCase();
      }
      return userName.charAt(0).toUpperCase();
    }
    if (!user?.email) return "U";
    return user.email.charAt(0).toUpperCase();
  };
  
  return (
    <header
      className="border-b border-border bg-background fixed top-0 right-0 z-20"
      style={{
        left: isMobile ? 0 : (isCollapsed ? 60 : 240),
        right: 0,
        width: isMobile ? '100vw' : undefined,
      }}
    >
      <div className="flex h-16 items-center justify-between px-4 md:px-6">
        <div className="flex items-center gap-2">
          <h1 className="font-bold text-xl">
            <span className="text-primary">.</span>
            panze
            <span className="font-light text-muted-foreground">studio.</span>
          </h1>
        </div>
        
        {/* Desktop View - Show all buttons */}
        <div className="hidden md:flex items-center gap-4">
          <Button asChild variant="ghost" size="icon" className="relative rounded-full">
            <Link to="/invitations">
              <Bell className="h-5 w-5" />
              {pendingInvites > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-600 text-white text-xs rounded-full px-1.5 py-0.5 min-w-[18px] flex items-center justify-center border border-white shadow">{pendingInvites}</span>
              )}
              <span className="sr-only">Notifications</span>
            </Link>
          </Button>
          <Button variant="ghost" size="icon" className="rounded-full">
            <RotateCw className="h-5 w-5" />
            <span className="sr-only">History</span>
          </Button>
          <Button variant="ghost" size="icon" className="rounded-full">
            <HelpCircle className="h-5 w-5" />
            <span className="sr-only">Help</span>
          </Button>
          <Button variant="ghost" size="icon" className="rounded-full">
            <Settings className="h-5 w-5" />
            <span className="sr-only">Settings</span>
          </Button>
          <LogoutButton />
          <div className="pl-2 border-l border-border ml-2 flex items-center gap-3">
            <ModeToggle />
            <Link to="/profile" className="flex items-center gap-3 hover:opacity-80 transition-opacity">
              <Avatar className="h-9 w-9 cursor-pointer bg-zinc-200 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
                <AvatarFallback>
                  {getUserInitials()}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-medium leading-none">{userName || "User"}</p>
                <p className="text-xs text-muted-foreground">{user?.email}</p>
              </div>
            </Link>
          </div>
        </div>
        
        {/* Mobile View - Profile dropdown with all options */}
        <div className="md:hidden flex items-center gap-2">
          <ModeToggle />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-9 w-9 rounded-full">
                <Avatar className="h-9 w-9 bg-zinc-200 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
                  <AvatarFallback>
                    {getUserInitials()}
                  </AvatarFallback>
                </Avatar>
                {pendingInvites > 0 && (
                  <span className="absolute -top-1 -right-1 bg-red-600 text-white text-xs rounded-full px-1.5 py-0.5 min-w-[18px] flex items-center justify-center border border-white shadow">{pendingInvites}</span>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">{userName || "User"}</p>
                  <p className="text-xs leading-none text-muted-foreground">{user?.email}</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link to="/profile" className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  View Profile
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link to="/invitations" className="flex items-center gap-2">
                  <Bell className="h-4 w-4" />
                  Notifications
                  {pendingInvites > 0 && (
                    <span className="ml-auto bg-red-600 text-white text-xs rounded-full px-1.5 py-0.5">{pendingInvites}</span>
                  )}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem>
                <RotateCw className="h-4 w-4 mr-2" />
                History
              </DropdownMenuItem>
              <DropdownMenuItem>
                <HelpCircle className="h-4 w-4 mr-2" />
                Help
              </DropdownMenuItem>
              <DropdownMenuItem>
                <Settings className="h-4 w-4 mr-2" />
                Settings
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <LogoutButton />
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}

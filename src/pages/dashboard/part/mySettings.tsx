import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { CalendarIcon, ChevronRight, ExternalLink, Settings2, ArrowUpRight } from "lucide-react";
import React, { useEffect, useState } from "react";
import { supabase } from "@/supabaseClient";
import { useAuth } from "@/context/authContext";

type Meeting = {
  id: number;
  title: string;
  time: string;
  platform: string;
  platformIcon: React.ReactNode;
  meeting_link?: string;
};

type Ticket = {
  id: number;
  initials: string;
  color: string;
  name: string;
  description: string;
};

const platformIconMap: Record<string, React.ReactNode> = {
  google_meet: (
    <svg width="16" height="16" viewBox="0 0 48 48" fill="none"><path fill="#00832d" d="M35.76,26.36h0.01v-0.01l-0.01,0.01Zm3.1,2.19c0.48,-1.31 0.73,-2.73 0.73,-4.19s-0.25,-2.88 -0.73,-4.19v-0.03c0,0 -0.71,0.19 -1.27,0.43c-0.56,0.24 -1.11,0.51 -1.11,0.51v6.56c0,0 0.56,0.27 1.11,0.51c0.56,0.24 1.27,0.43 1.27,0.43v-0.03Z"/><path fill="#0066da" d="M34.33,20.97v-0.06c0,0 -0.42,0.17 -0.49,0.2c-0.07,0.03 -0.44,0.21 -0.44,0.21v6.56c0,0 0.37,0.18 0.44,0.21c0.07,0.03 0.49,0.2 0.49,0.2v-0.06c0,0 0.05,-0.56 0.05,-3.61s-0.05,-3.65 -0.05,-3.65Z"/><path fill="#e94235" d="M24.73,34.43L24.73,26.37L38.86,34.43V37.19c0,1.82 -1.48,3.29 -3.3,3.29L24.73,34.43Z"/><path fill="#2684fc" d="M24.73,13.77L35.56,7.72c1.82,0 3.3,1.47 3.3,3.29l0,2.77L24.73,21.85V13.77Z"/><path fill="#00ac47" d="M8.9,24.37c0,-1.47 0.25,-2.89 0.74,-4.21l0,-0.02c0,0 0.71,0.19 1.26,0.43c0.56,0.24 1.12,0.51 1.12,0.51l0,6.56c0,0 -0.56,0.27 -1.12,0.51c-0.55,0.24 -1.26,0.43 -1.26,0.43l0,-0.02c-0.48,-1.32 -0.74,-2.74 -0.74,-4.21Z"/><path fill="#00ac47" d="M24.73,24.37c0,4.92 -3.75,8.95 -8.55,9.41c-0.55,0.06 -1.11,0.08 -1.68,0.06V14.9c0.57,-0.02 1.13,0.01 1.68,0.06C20.98,15.42 24.73,19.45 24.73,24.37Z"/><path fill="#ffba00" d="M14.5,33.84c-3.79,-0.38 -6.97,-2.88 -8.1,-6.3l2.38,-6.17l8.1,6.16l-2.38,6.3Z"/><path fill="#4285f4" d="M16.89,14.96c3.79,0.38 6.97,2.88 8.11,6.3l-2.38,6.16l-8.11,-6.16l2.38,-6.3Z"/><path fill="#ea4335" d="M8.78,21.37c1.13,-3.43 4.31,-5.93 8.1,-6.3l2.38,6.3l-8.1,6.16l-2.38,-6.16Z"/></svg>
  ),
  zoom: (
    <svg width="16" height="16" viewBox="0 0 48 48" fill="none"><circle cx="24" cy="24" r="20" fill="#2D8CFF" /><text x="24" y="30" textAnchor="middle" fontSize="16" fill="#fff">Z</text></svg>
  ),
  discord: (
    <svg width="16" height="16" viewBox="0 0 48 48" fill="none"><circle cx="24" cy="24" r="20" fill="#5865F2" /><text x="24" y="30" textAnchor="middle" fontSize="16" fill="#fff">D</text></svg>
  ),
};

const MySettings = () => {
  const { user } = useAuth();
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);

  useEffect(() => {
    const fetchMeetings = async () => {
      if (!user) return;
      const now = new Date().toISOString();
      const { data, error } = await supabase
        .from("meetings")
        .select("id, title, start_time, platform, meeting_link")
        .eq("created_by", user.id)
        .gt("start_time", now)
        .order("start_time", { ascending: true });
      if (!error && data) {
        setMeetings(
          data.map((m) => ({
            id: m.id,
            title: m.title,
            time: new Date(m.start_time).toLocaleString(),
            platform: m.platform || "-",
            platformIcon: platformIconMap[m.platform] || null,
            meeting_link: m.meeting_link,
          }))
        );
      }
    };
    fetchMeetings();
  }, [user]);

  // Sample tickets data that matches the image
  const ticketsData: Ticket[] = [
    {
      id: 1,
      initials: "JM",
      color: "bg-purple-500",
      name: "Jacob Martinez",
      description: "I need 3 more new features on the mobile app design."
    },
    {
      id: 2,
      initials: "LB",
      color: "bg-lime-500",
      name: "Luke Bell",
      description: "I need 3 more new features on the mobile app design."
    }
  ];

  return (
    <Card className="h-full flex flex-col dark:bg-black/10">
      <CardHeader className="flex justify-between items-start">
        <div>
          <CardTitle className="text-xl font-semibold dark:text-white">My Meetings</CardTitle>
          <CardDescription className="mt-1">Your meetings and open tickets</CardDescription>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="icon" className="h-8 w-8 rounded-full">
              <CalendarIcon className="h-4 w-4 text-gray-600 dark:text-gray-300" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="px-6 py-2 flex-grow">
        {/* Meetings List - Modern Card Style */}
        <div className="space-y-4">
          {meetings.length === 0 ? (
            <div className="text-center text-muted-foreground text-sm py-4">
              No upcoming meetings.
            </div>
          ) : (
            meetings.map((meeting) => (
              <div
                key={meeting.id}
                className="flex items-center justify-between p-4 rounded-lg bg-white dark:bg-black/5 border border-gray-100 dark:border-gray-800"
              >
                <div className="flex items-center gap-3">
                  {/* Platform Icon */}
                  {meeting.platformIcon && (
                    <div className="w-8 h-8 flex items-center justify-center rounded-full bg-gray-100 dark:bg-zinc-800 border">
                      {meeting.platformIcon}
                    </div>
                  )}
                  <div>
                    <div className="font-semibold text-gray-900 dark:text-white">{meeting.title}</div>
                    <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-300">
                      <span>{meeting.platform.charAt(0).toUpperCase() + meeting.platform.slice(1)}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-sm text-gray-500 dark:text-gray-300 text-right">
                    {meeting.time}
                  </div>
                  {meeting.meeting_link && (
                    <a
                      href={meeting.meeting_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-2"
                    >
                      <button
                        className="inline-flex items-center justify-center h-8 w-8 rounded-full border border-gray-200 dark:border-gray-700 bg-white dark:bg-zinc-900 hover:bg-gray-100 dark:hover:bg-zinc-800 transition-colors"
                        title="Join Meeting"
                      >
                        <ArrowUpRight className="h-4 w-4 text-gray-700 dark:text-gray-200" />
                      </button>
                    </a>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
        
        {/* See All Meetings Link */}
        <div className="mt-6 flex items-center text-blue-600 dark:text-blue-400">
          <span className="text-sm font-medium">See All Meetings</span>
          <ChevronRight className="h-4 w-4 ml-1" />
        </div>
        
        {/* Open Tickets Section */}
        <div className="mt-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold dark:text-white">Open Tickets</h2>
            <Button variant="outline" size="icon" className="h-8 w-8 rounded-full">
              <Settings2 className="h-4 w-4 text-gray-600 dark:text-gray-300" />
            </Button>
          </div>
          
          <div className="space-y-4">
            {ticketsData.map((ticket) => (
              <TicketCard
                key={ticket.id}
                initials={ticket.initials}
                color={ticket.color}
                name={ticket.name}
                description={ticket.description}
              />
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

// Ticket Card Component
interface TicketCardProps {
  initials: string;
  color: string;
  name: string;
  description: string;
}

const TicketCard = ({ initials, color, name, description }: TicketCardProps) => {
  return (
    <div className="p-4 rounded-lg border border-gray-100 dark:border-gray-800 dark:bg-black/5">
      <div className="flex items-center justify-between">
        <div className="flex items-center">
          <div className={`w-8 h-8 ${color} rounded-full flex items-center justify-center text-white font-medium`}>
            {initials}
          </div>
          <div className="ml-3">
            <h3 className="font-medium text-gray-900 dark:text-white">{name}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-300 mt-1">{description}</p>
          </div>
        </div>
      </div>
      <div className="mt-3">
        <Button variant="outline" size="sm" className="text-xs px-4 py-1 h-7 rounded-md dark:border-gray-800 dark:bg-black/20 dark:text-gray-300">
          Check
          <ExternalLink className="ml-1 h-3 w-3" />
        </Button>
      </div>
    </div>
  );
};

export default MySettings; 
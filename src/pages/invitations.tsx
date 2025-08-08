import { useEffect, useState } from "react";
import { useAuth } from "@/context/authContext";
import { supabase } from "@/supabaseClient";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

interface Invitation {
  id: number;
  project_id: number;
  invitee_email: string;
  role: string;
  status: string;
  created_at: string;
  project: { id: number; name: string };
}

export default function InvitationsPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState("PENDING");
  const [allInvitations, setAllInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      setLoading(true);
      // Fetch all invitations for this user (by email)
      const { data, error } = await supabase
        .from("project_invitations")
        .select("id, project_id, invitee_email, role, status, created_at, project:project_id(id, name)")
        .eq("invitee_email", user.email);
      if (!error) {
        // Normalize project field
        const normalized = (data || []).map((invite: any) => ({
          ...invite,
          project: Array.isArray(invite.project) ? invite.project[0] : invite.project
        }));
        setAllInvitations(normalized);
      }
      setLoading(false);
    })();
  }, [user]);

  const filteredInvitations = allInvitations.filter(i => i.status === tab);

  const handleRespond = async (invitation: Invitation, accept: boolean) => {
    if (!user) return;
    if (accept) {
      // Add to project_members
      await supabase.from("project_members").insert({
        project_id: invitation.project_id,
        user_id: user.id,
        role: invitation.role,
        joined_at: new Date().toISOString(),
      });
      // Update invitation status
      await supabase.from("project_invitations").update({ status: "ACCEPTED" }).eq("id", invitation.id);
    } else {
      await supabase.from("project_invitations").update({ status: "DECLINED" }).eq("id", invitation.id);
    }
    // Remove from local list
    setAllInvitations(inv => inv.filter(i => i.id !== invitation.id));
  };

  return (
    <div className="container py-8">
      <Card>
        <CardHeader>
          <CardTitle>Project Invitations</CardTitle>
          <CardDescription>View and respond to your project invitations.</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={tab} onValueChange={setTab} className="mb-4">
            <TabsList>
              <TabsTrigger value="PENDING">Pending</TabsTrigger>
              <TabsTrigger value="ACCEPTED">Accepted</TabsTrigger>
              <TabsTrigger value="DECLINED">Declined</TabsTrigger>
              <TabsTrigger value="REVOKED">Revoked</TabsTrigger>
            </TabsList>
          </Tabs>
          {loading ? (
            <div className="text-center py-8">Loading...</div>
          ) : filteredInvitations.length === 0 ? (
            <div className="text-muted-foreground text-sm">No invitations in this category.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="text-muted-foreground">
                    <th className="px-2 py-1 text-left">Project</th>
                    <th className="px-2 py-1 text-left">Role</th>
                    <th className="px-2 py-1 text-left">Invited</th>
                    <th className="px-2 py-1 text-left">Status</th>
                    <th className="px-2 py-1"></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInvitations.map(invite => (
                    <tr key={invite.id} className="border-b last:border-0">
                      <td className="px-2 py-1">{invite.project?.name || invite.project_id}</td>
                      <td className="px-2 py-1">{invite.role}</td>
                      <td className="px-2 py-1">{new Date(invite.created_at).toLocaleDateString()}</td>
                      <td className="px-2 py-1">
                        <Badge variant={invite.status === "PENDING" ? "secondary" : invite.status === "ACCEPTED" ? "default" : invite.status === "DECLINED" ? "outline" : "outline"}>
                          {invite.status.charAt(0) + invite.status.slice(1).toLowerCase()}
                        </Badge>
                      </td>
                      <td className="px-2 py-1 flex gap-2">
                        {invite.status === "PENDING" && (
                          <>
                            <Button size="sm" onClick={() => handleRespond(invite, true)}>
                              Accept
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => handleRespond(invite, false)}>
                              Decline
                            </Button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
} 
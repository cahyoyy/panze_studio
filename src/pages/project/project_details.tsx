import { useState, useEffect, useCallback } from "react";
import { useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/context/authContext";
import { supabase } from "@/supabaseClient";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, User, Briefcase, Flag } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface Project {
  id: number;
  name: string;
  description: string;
  status: string;
  start_date: string | null;
  end_date: string | null;
  owner_id: string;
  client_id: number | null;
  budget: number | null;
}
interface User {
  id: string;
  full_name: string;
  email: string;
}
interface Member {
  id: number;
  user_id: string;
  role: string;
  user: User;
}
interface Client {
  id: number;
  name: string;
  email: string;
}
interface Task {
  id: number;
  title: string;
  description: string;
  status: string;
  assignee: string | null;
  due_date: string | null;
}
interface Meeting {
  id: number;
  title: string;
  description: string;
  start_time: string;
  end_time: string;
  participants: { id: string; full_name: string }[];
}

export default function ProjectDetailsPage() {
  const { user } = useAuth();
  const { projectId } = useParams<{ projectId: string }>();

  const [project, setProject] = useState<Project | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [client, setClient] = useState<Client | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showTaskDialog, setShowTaskDialog] = useState(false);
  const [showMeetingDialog, setShowMeetingDialog] = useState(false);
  const [taskForm, setTaskForm] = useState({ title: "", description: "", assignee: "", due_date: "" });
  const [meetingForm, setMeetingForm] = useState({ title: "", description: "", start_time: "", end_time: "", participants: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [visibleTaskCount, setVisibleTaskCount] = useState(4);
  const [visibleMeetingCount, setVisibleMeetingCount] = useState(4);
  const [invitations, setInvitations] = useState<any[]>([]);

  // Check if user is admin
  const isAdmin = members.some(m => m.user_id === user?.id && m.role === "ADMIN");

  // Fetch invitations for this project (admin/owner only)
  const fetchInvitations = useCallback(async () => {
    if (!projectId || !isAdmin) return;
    const { data, error } = await supabase
      .from("project_invitations")
      .select("id, invitee_email, role, status, created_at")
      .eq("project_id", projectId)
      .order("created_at", { ascending: false });
    if (!error) setInvitations(data || []);
  }, [projectId, isAdmin]);

  useEffect(() => {
    fetchInvitations();
  }, [fetchInvitations]);

  // Revoke invitation
  const handleRevokeInvitation = async (invitationId: number) => {
    await supabase
      .from("project_invitations")
      .update({ status: "REVOKED" })
      .eq("id", invitationId);
    fetchInvitations();
  };

  useEffect(() => {
    if (!projectId) return;
    setLoading(true);
    setError(null);
    (async () => {
      try {
        // Fetch project
        const { data: projectData, error: projectError } = await supabase
          .from("projects")
          .select("*")
          .eq("id", projectId)
          .single();
        if (projectError) throw projectError;
        setProject(projectData);

        // Fetch members (join users)
        const { data: memberData, error: memberError } = await supabase
          .from("project_members")
          .select("id, user_id, role, user:users(id, full_name, email)")
          .eq("project_id", projectId);
        if (memberError) throw memberError;
        setMembers((memberData || []).map((m: any) => ({ ...m, user: Array.isArray(m.user) ? m.user[0] : m.user })));

        // Fetch client
        if (projectData.client_id) {
          const { data: clientData, error: clientError } = await supabase
            .from("clients")
            .select("id, name, email")
            .eq("id", projectData.client_id)
            .single();
          if (clientError) throw clientError;
          setClient(clientData);
        } else {
          setClient(null);
        }

        // Fetch tasks (join assignee)
        const { data: taskData, error: taskError } = await supabase
          .from("tasks")
          .select("id, title, description, status, assignee, due_date")
          .eq("project_id", projectId);
        if (taskError) throw taskError;
        setTasks(taskData || []);

        // Fetch meetings (and participants)
        const { data: meetingData, error: meetingError } = await supabase
          .from("meetings")
          .select("id, title, description, start_time, end_time")
          .eq("project_id", projectId);
        if (meetingError) throw meetingError;
        // For each meeting, fetch participants
        const meetingsWithParticipants: Meeting[] = [];
        for (const meeting of meetingData || []) {
          const { data: participantsData } = await supabase
            .from("meeting_participants")
            .select("user_id, user:users(id, full_name)")
            .eq("meeting_id", meeting.id);
          meetingsWithParticipants.push({
            ...meeting,
            participants: (participantsData || [])
              .filter((p: any) => p.user)
              .map((p: any) => ({ id: p.user.id, full_name: p.user.full_name || "-" })),
          });
        }
        setMeetings(meetingsWithParticipants);
      } catch (err: any) {
        setError(err.message || "Failed to load project data");
      } finally {
        setLoading(false);
      }
    })();
  }, [projectId, user?.id]);

  // Create Task
  const handleCreateTask = async () => {
    if (!project) return;
    setIsSubmitting(true);
    try {
      const { error } = await supabase.from("tasks").insert({
        project_id: project.id,
        title: taskForm.title,
        description: taskForm.description,
        assignee: taskForm.assignee,
        due_date: taskForm.due_date || null,
        created_by: user?.id,
      });
      if (error) throw error;
      setShowTaskDialog(false);
      setTaskForm({ title: "", description: "", assignee: "", due_date: "" });
      // Refresh tasks
      const { data: taskData } = await supabase
        .from("tasks")
        .select("id, title, description, status, assignee, due_date")
        .eq("project_id", project.id);
      setTasks(taskData || []);
    } catch (err: any) {
      setError(err.message || "Failed to create task");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Create Meeting
  const handleCreateMeeting = async () => {
    if (!project) return;
    setIsSubmitting(true);
    try {
      const { data: meetingData, error } = await supabase.from("meetings").insert({
        project_id: project.id,
        title: meetingForm.title,
        description: meetingForm.description,
        start_time: meetingForm.start_time,
        end_time: meetingForm.end_time,
        created_by: user?.id,
      }).select("id").single();
      if (error) throw error;
      // Insert participant if selected
      if (meetingForm.participants) {
        await supabase.from("meeting_participants").insert({
          meeting_id: meetingData.id,
          user_id: meetingForm.participants,
        });
      }
      setShowMeetingDialog(false);
      setMeetingForm({ title: "", description: "", start_time: "", end_time: "", participants: "" });
      // Refresh meetings
      const { data: meetingData2, error: meetingError } = await supabase
        .from("meetings")
        .select("id, title, description, start_time, end_time")
        .eq("project_id", project.id);
      const meetingsWithParticipants: Meeting[] = [];
      for (const meeting of meetingData2 || []) {
        const { data: participantsData } = await supabase
          .from("meeting_participants")
          .select("user_id, user:users(id, full_name)")
          .eq("meeting_id", meeting.id);
        meetingsWithParticipants.push({
          ...meeting,
          participants: (participantsData || [])
            .filter((p: any) => p.user)
            .map((p: any) => ({ id: p.user.id, full_name: p.user.full_name || "-" })),
        });
      }
      setMeetings(meetingsWithParticipants);
    } catch (err: any) {
      setError(err.message || "Failed to create meeting");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) return <div className="flex justify-center items-center h-64">Loading...</div>;
  if (error) return <div className="text-red-500 text-center py-8">{error}</div>;
  if (!project) return <div className="text-center py-8">Project not found.</div>;

  return (
    <div className="w-full px-4 py-8">
      <Card className="mb-6 shadow-lg border-2 border-muted bg-card/90 dark:bg-card/95">
        <CardHeader className="flex flex-row items-center gap-4 pb-2">
          <div className="flex-1">
            <CardTitle className="text-2xl flex items-center gap-2">
              <Flag className="w-5 h-5 text-primary" />
              {project.name}
            </CardTitle>
            <CardDescription className="mt-1 text-base text-muted-foreground">
              {project.description}
            </CardDescription>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge
              variant={project.status === "Active" ? "default" : "secondary"}
              className={
                project.status === "Active"
                  ? "bg-green-600 text-white border-transparent"
                  : "bg-muted text-foreground border-transparent"
              }
            >
              {project.status}
            </Badge>
            {client && (
              <div className="flex items-center gap-2 mt-2">
                <Avatar>
                  <AvatarFallback>{client.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <span className="text-xs font-medium text-muted-foreground">{client.name}</span>
              </div>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground">Budget:</span>
              <span className="text-sm font-semibold">{project.budget ? `$${project.budget}` : '-'}</span>
            </div>
            <div className="flex items-center gap-2">
              <User className="w-4 h-4 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground">Owner:</span>
              <span className="text-sm">{members.find(m => m.user_id === project.owner_id)?.user?.full_name || '-'}</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground">Start:</span>
              <span className="text-sm">{project.start_date ? new Date(project.start_date).toLocaleDateString() : '-'}</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground">End:</span>
              <span className="text-sm">{project.end_date ? new Date(project.end_date).toLocaleDateString() : '-'}</span>
            </div>
          </div>
        </CardContent>
      </Card>
      <div className="flex flex-col md:flex-row gap-8">
        {/* Tasks Section */}
        <div className="flex-1">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-lg font-semibold">Tasks</h2>
            {isAdmin && (
              <Dialog open={showTaskDialog} onOpenChange={setShowTaskDialog}>
                <DialogTrigger asChild>
                  <Button size="sm">Create Task</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create Task</DialogTitle>
                  </DialogHeader>
                  <div className="grid gap-4 py-2">
                    <div className="grid gap-2">
                      <Label htmlFor="task-title">Title</Label>
                      <Input id="task-title" value={taskForm.title} onChange={e => setTaskForm(f => ({ ...f, title: e.target.value }))} />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="task-desc">Description</Label>
                      <Textarea id="task-desc" value={taskForm.description} onChange={e => setTaskForm(f => ({ ...f, description: e.target.value }))} />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="task-assignee">Assignee</Label>
                      <Select value={taskForm.assignee} onValueChange={v => setTaskForm(f => ({ ...f, assignee: v }))}>
                        <SelectTrigger><SelectValue placeholder="Select assignee" /></SelectTrigger>
                        <SelectContent>
                          {members.map(m => (
                            m.user ? (
                              <SelectItem key={m.user.id} value={m.user.id}>{m.user.full_name || "-"}</SelectItem>
                            ) : null
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="task-due-date">Due Date</Label>
                      <Input id="task-due-date" type="date" value={taskForm.due_date} onChange={e => setTaskForm(f => ({ ...f, due_date: e.target.value }))} />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setShowTaskDialog(false)}>Cancel</Button>
                    <Button onClick={handleCreateTask} disabled={isSubmitting}>{isSubmitting ? 'Creating...' : 'Create'}</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>
          <Separator className="mb-2" />
          <ScrollArea
            className="h-[420px] w-full pr-2"
            onScroll={e => {
              const el = e.currentTarget;
              if (el.scrollTop + el.clientHeight >= el.scrollHeight - 10 && visibleTaskCount < tasks.length) {
                setVisibleTaskCount(c => Math.min(c + 4, tasks.length));
              }
            }}
          >
            <ul className="space-y-2">
              {tasks.length === 0 && <li className="text-muted-foreground text-sm">No tasks yet.</li>}
              {tasks.slice(0, visibleTaskCount).map(task => (
                <li
                  key={task.id}
                  className="rounded-xl border bg-card/80 dark:bg-card/90 p-4 flex flex-col gap-3 shadow-sm"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="w-4 h-4" />
                      {task.due_date ? new Date(task.due_date).toLocaleDateString() : "No Due Date"}
                    </div>
                    <Badge
                      variant={task.status === "Finished" ? "default" : "secondary"}
                      className={
                        task.status === "Finished"
                          ? "bg-green-600 text-white border-transparent"
                          : "bg-muted text-foreground border-transparent"
                      }
                    >
                      {task.status}
                    </Badge>
                  </div>
                  <div className="flex flex-row gap-8 justify-between">
                    <div>
                      <div className="text-xs text-muted-foreground">Assignee</div>
                      <div className="font-semibold text-base">
                        {task.assignee ? (members.find(m => m.user?.id === task.assignee)?.user?.full_name || '-') : '-'}
                      </div>
                    </div>
                    <div className="text-right flex-1">
                      <div className="text-xs text-muted-foreground">Description</div>
                      <div className="text-sm line-clamp-2">{task.description}</div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </ScrollArea>
        </div>
        {/* Meetings Section */}
        <div className="flex-1">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-lg font-semibold">Meetings</h2>
            {isAdmin && (
              <Dialog open={showMeetingDialog} onOpenChange={setShowMeetingDialog}>
                <DialogTrigger asChild>
                  <Button size="sm">Create Meeting</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Create Meeting</DialogTitle>
                  </DialogHeader>
                  <div className="grid gap-4 py-2">
                    <div className="grid gap-2">
                      <Label htmlFor="meeting-title">Title</Label>
                      <Input id="meeting-title" value={meetingForm.title} onChange={e => setMeetingForm(f => ({ ...f, title: e.target.value }))} />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="meeting-desc">Description</Label>
                      <Textarea id="meeting-desc" value={meetingForm.description} onChange={e => setMeetingForm(f => ({ ...f, description: e.target.value }))} />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="meeting-start">Start Time</Label>
                      <Input id="meeting-start" type="datetime-local" value={meetingForm.start_time} onChange={e => setMeetingForm(f => ({ ...f, start_time: e.target.value }))} />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="meeting-end">End Time</Label>
                      <Input id="meeting-end" type="datetime-local" value={meetingForm.end_time} onChange={e => setMeetingForm(f => ({ ...f, end_time: e.target.value }))} />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="meeting-participants">Participants</Label>
                      <Select value={meetingForm.participants} onValueChange={v => setMeetingForm(f => ({ ...f, participants: v }))}>
                        <SelectTrigger><SelectValue placeholder="Select participant" /></SelectTrigger>
                        <SelectContent>
                          {members.map(m => (
                            m.user ? (
                              <SelectItem key={m.user.id} value={m.user.id}>{m.user.full_name || "-"}</SelectItem>
                            ) : null
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setShowMeetingDialog(false)}>Cancel</Button>
                    <Button onClick={handleCreateMeeting} disabled={isSubmitting}>{isSubmitting ? 'Creating...' : 'Create'}</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>
          <Separator className="mb-2" />
          <ScrollArea
            className="h-[420px] w-full pr-2"
            onScroll={e => {
              const el = e.currentTarget;
              if (el.scrollTop + el.clientHeight >= el.scrollHeight - 10 && visibleMeetingCount < meetings.length) {
                setVisibleMeetingCount(c => Math.min(c + 4, meetings.length));
              }
            }}
          >
            <ul className="space-y-2">
              {meetings.length === 0 && <li className="text-muted-foreground text-sm">No meetings yet.</li>}
              {meetings.slice(0, visibleMeetingCount).map(meeting => {
                // Compute status: Upcoming if end_time > now, else Finished
                const now = new Date();
                const end = meeting.end_time ? new Date(meeting.end_time) : null;
                const isUpcoming = end && end > now;
                return (
                  <li
                    key={meeting.id}
                    className="rounded-xl border bg-card/80 dark:bg-card/90 p-4 flex flex-col gap-3 shadow-sm"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Calendar className="w-4 h-4" />
                        {meeting.start_time ? new Date(meeting.start_time).toLocaleDateString() : "No Date"}
                      </div>
                      <Badge
                        variant={isUpcoming ? "default" : "secondary"}
                        className={
                          isUpcoming
                            ? "bg-green-600 text-white border-transparent"
                            : "bg-muted text-foreground border-transparent"
                        }
                      >
                        {isUpcoming ? "Upcoming" : "Finished"}
                      </Badge>
                    </div>
                    <div className="flex flex-row gap-8 justify-between">
                      <div>
                        <div className="text-xs text-muted-foreground">Start Time</div>
                        <div className="font-semibold text-base">
                          {meeting.start_time ? new Date(meeting.start_time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "-"}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground">End Time</div>
                        <div className="font-semibold text-base">
                          {meeting.end_time ? new Date(meeting.end_time).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "-"}
                        </div>
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">Participants</div>
                      <div className="text-sm">
                        {meeting.participants.length > 0 ? meeting.participants.map(p => p.full_name).join(", ") : "-"}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </ScrollArea>
        </div>
      </div>
      {isAdmin && (
        <Card className="mb-6 p-6 rounded-xl mt-6">
          <CardHeader>
            <CardTitle>Invitations</CardTitle>
            <CardDescription>Manage pending invitations for this project.</CardDescription>
          </CardHeader>
          <CardContent>
            {invitations.length === 0 ? (
              <div className="text-muted-foreground text-sm">No invitations sent yet.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead>
                    <tr className="text-muted-foreground align-bottom">
                      <th className="px-4 py-3 text-left">Email</th>
                      <th className="px-4 py-3 text-left">Role</th>
                      <th className="px-4 py-3 text-left">Status</th>
                      <th className="px-4 py-3 text-left">Sent</th>
                      <th className="px-4 py-3"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {invitations.map(invite => (
                      <tr key={invite.id} className="border-b last:border-0 align-middle">
                        <td className="px-4 py-2">{invite.invitee_email}</td>
                        <td className="px-4 py-2">{invite.role}</td>
                        <td className="px-4 py-2">
                          <Badge
                            variant={
                              invite.status === "PENDING"
                                ? "secondary"
                                : invite.status === "ACCEPTED"
                                ? "default"
                                : invite.status === "REJECTED"
                                ? "outline"
                                : invite.status === "REVOKED"
                                ? "destructive"
                                : "outline"
                            }
                          >
                            {invite.status === "REVOKED"
                              ? "Revoked"
                              : invite.status === "REJECTED"
                              ? "Rejected"
                              : invite.status.charAt(0) + invite.status.slice(1).toLowerCase()}
                          </Badge>
                        </td>
                        <td className="px-4 py-2">{new Date(invite.created_at).toLocaleDateString()}</td>
                        <td className="px-4 py-2">
                          {invite.status === "PENDING" && (
                            <Button size="sm" variant="outline" onClick={() => handleRevokeInvitation(invite.id)}>
                              Revoke
                            </Button>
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
      )}
    </div>
  );
}

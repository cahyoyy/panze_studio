import { useState, useEffect } from "react";
import { supabase } from "@/supabaseClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { Loader2, Edit2, Trash2, Plus, Users, CalendarIcon, AlertCircle, Search, MapPin, Video, Clock } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/authContext";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// Types
interface Meeting {
  id: number;
  project_id: number;
  title: string;
  description: string;
  start_time: string;
  end_time: string;
}

interface Project {
  id: number;
  name: string;
}

interface User {
  id: string;
  email: string;
  full_name: string | null;
}

export default function MeetingPage() {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editMeeting, setEditMeeting] = useState<Meeting | null>(null);
  const [form, setForm] = useState({
    project_id: "",
    title: "",
    description: "",
    start_time: "",
    end_time: "",
    location: "",
    meeting_type: "",
    platform: "",
    meeting_link: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [search, setSearch] = useState("");
  const [filterProject, setFilterProject] = useState("all");
  const { user } = useAuth();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [meetingToDelete, setMeetingToDelete] = useState<Meeting | null>(null);

  // Fetch meetings, projects, users
  useEffect(() => {
    if (!user) return;
    fetchProjects();
    fetchUsers();
  }, [user]);

  useEffect(() => {
    if (projects.length > 0) {
      fetchMeetings();
    }
  }, [projects]);

  const fetchMeetings = async () => {
    setLoading(true);
    const projectIds = projects.map(p => p.id);
    if (projectIds.length === 0) {
      setMeetings([]);
      setLoading(false);
      return;
    }
    const { data, error } = await supabase
      .from("meetings")
      .select("*")
      .in("project_id", projectIds)
      .order("start_time", { ascending: true });
    if (!error) setMeetings(data || []);
    setLoading(false);
  };

  const fetchProjects = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("projects")
      .select("id, name")
      .eq("owner_id", user.id);
    if (!error) setProjects(data || []);
  };

  const fetchUsers = async () => {
    const { data, error } = await supabase.from("users").select("id, email, full_name");
    if (!error) setUsers(data || []);
  };

  const resetForm = () => {
    setForm({
      project_id: "",
      title: "",
      description: "",
      start_time: "",
      end_time: "",
      location: "",
      meeting_type: "",
      platform: "",
      meeting_link: "",
    });
    setEditMeeting(null);
  };

  const handleOpenDialog = (meeting?: Meeting) => {
    if (meeting) {
      setEditMeeting(meeting);
      setForm({
        project_id: meeting.project_id.toString(),
        title: meeting.title,
        description: meeting.description,
        start_time: meeting.start_time,
        end_time: meeting.end_time,
        location: (meeting as any).location || "",
        meeting_type: (meeting as any).meeting_type || "",
        platform: (meeting as any).platform || "",
        meeting_link: (meeting as any).meeting_link || "",
      });
    } else {
      resetForm();
    }
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    // Basic required fields
    if (!form.project_id || !form.title || !form.start_time || !form.end_time || !form.meeting_type) {
      toast.error("Please fill all required fields");
      setIsSubmitting(false);
      return;
    }
    // Conditional required fields
    if (form.meeting_type === 'VIRTUAL') {
      if (!form.platform || !form.meeting_link) {
        toast.error("Please fill platform and meeting link for virtual meeting");
        setIsSubmitting(false);
        return;
      }
    }
    if (form.meeting_type === 'IN_PERSON') {
      if (!form.location) {
        toast.error("Please fill location for in person meeting");
        setIsSubmitting(false);
        return;
      }
    }
    if (!user?.id) {
      toast.error("User not authenticated");
      setIsSubmitting(false);
      return;
    }
    if (editMeeting) {
      // Update
      const { error } = await supabase.from("meetings").update({
        project_id: Number(form.project_id),
        title: form.title,
        description: form.description,
        start_time: form.start_time,
        end_time: form.end_time,
        location: form.location,
        meeting_type: form.meeting_type,
        platform: form.platform,
        meeting_link: form.meeting_link || null,
      }).eq("id", editMeeting.id);
      if (!error) {
        toast.success("Meeting updated");
        fetchMeetings();
        setDialogOpen(false);
      } else {
        toast.error(error.message);
      }
    } else {
      // Create
      const { error } = await supabase.from("meetings").insert({
        project_id: Number(form.project_id),
        title: form.title,
        description: form.description,
        start_time: form.start_time,
        end_time: form.end_time,
        location: form.location,
        meeting_type: form.meeting_type,
        platform: form.platform,
        meeting_link: form.meeting_link || null,
        created_by: user.id,
      });
      if (!error) {
        toast.success("Meeting created");
        fetchMeetings();
        setDialogOpen(false);
      } else {
        toast.error(error.message);
      }
    }
    setIsSubmitting(false);
  };

  const handleDelete = async () => {
    if (!meetingToDelete) return;
    const { error } = await supabase.from("meetings").delete().eq("id", meetingToDelete.id);
    if (!error) {
      toast.success("Meeting deleted");
      fetchMeetings();
      setDeleteDialogOpen(false);
      setMeetingToDelete(null);
    } else {
      toast.error(error.message);
    }
  };

  // Filter and search logic
  const filteredMeetings = meetings.filter(m => {
    return (
      (filterProject === "all" || m.project_id.toString() === filterProject) &&
      (search === "" || m.title.toLowerCase().includes(search.toLowerCase()) || (m.description && m.description.toLowerCase().includes(search.toLowerCase())))
    );
  });

  return (
    <div className="container px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Meetings</h1>
        <Button onClick={() => handleOpenDialog()}>
          <Plus className="mr-2 h-4 w-4" /> Create Meeting
        </Button>
      </div>
      {/* Filters */}
      <Card className="mb-6 dark:bg-black/10 rounded-xl">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <Label htmlFor="search" className="mb-2">Search</Label>
              <div className="flex items-center border rounded-md dark:bg-black/20">
                <Search className="ml-2 h-4 w-4 text-gray-400" />
                <Input
                  id="search"
                  placeholder="Search meetings..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="border-0"
                />
              </div>
            </div>
            <div>
              <Label htmlFor="project-filter" className="mb-2">Project</Label>
              <Select
                value={filterProject}
                onValueChange={setFilterProject}
              >
                <SelectTrigger id="project-filter" className="dark:bg-black/20">
                  <SelectValue placeholder="All Projects" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Projects</SelectItem>
                  {projects.map((project) => (
                    <SelectItem key={project.id} value={project.id.toString()}>
                      {project.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {!loading && projects.length === 0 ? (
            <div className="text-center py-12">
              <AlertCircle className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-4 text-lg font-medium">You have no projects. No meetings scheduled.</h3>
              <p className="mt-2 text-gray-500">Create a project to start scheduling meetings.</p>
            </div>
          ) : loading ? (
            <div className="flex justify-center items-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
            </div>
          ) : filteredMeetings.length === 0 ? (
            <div className="text-center py-12">
              <AlertCircle className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-4 text-lg font-medium">No meetings scheduled</h3>
              <p className="mt-2 text-gray-500">
                {meetings.length > 0
                  ? "Try adjusting your filters or search."
                  : "Get started by creating your first meeting."}
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Table View */}
              <div className="hidden md:block rounded-md border overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Title</TableHead>
                      <TableHead>Project</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Start</TableHead>
                      <TableHead>End</TableHead>
                      <TableHead>Join</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredMeetings.map((meeting) => (
                      <TableRow key={meeting.id}>
                        <TableCell>{meeting.title}</TableCell>
                        <TableCell>{projects.find(p => p.id === meeting.project_id)?.name || '-'}</TableCell>
                        <TableCell>{(meeting as any).location || '-'}</TableCell>
                        <TableCell>{(meeting as any).meeting_type === 'VIRTUAL' ? 'Virtual' : (meeting as any).meeting_type === 'IN_PERSON' ? 'In Person' : '-'}</TableCell>
                        <TableCell>{format(new Date(meeting.start_time), "PPP p")}</TableCell>
                        <TableCell>{format(new Date(meeting.end_time), "PPP p")}</TableCell>
                        <TableCell>
                          {(meeting as any).meeting_link ? (
                            <a href={(meeting as any).meeting_link} target="_blank" rel="noopener noreferrer">
                              <Button size="sm" variant="default">Join</Button>
                            </a>
                          ) : (
                            <Button size="sm" variant="secondary" disabled>Join</Button>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button size="sm" variant="outline" onClick={() => handleOpenDialog(meeting)}><Edit2 className="h-4 w-4" /></Button>
                            <Button size="sm" variant="destructive" onClick={() => { setMeetingToDelete(meeting); setDeleteDialogOpen(true); }}><Trash2 className="h-4 w-4" /></Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {/* Mobile Card View */}
              <div className="md:hidden space-y-4">
                {filteredMeetings.map((meeting) => (
                  <Card key={meeting.id} className="p-4">
                    <CardHeader className="p-0 pb-3">
                      <div className="flex justify-between items-start">
                        <CardTitle className="text-lg">{meeting.title}</CardTitle>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" onClick={() => handleOpenDialog(meeting)}>
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => { setMeetingToDelete(meeting); setDeleteDialogOpen(true); }}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="p-0 space-y-3">
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Users className="h-4 w-4" />
                        <span>{projects.find(p => p.id === meeting.project_id)?.name || 'No Project'}</span>
                      </div>
                      
                      {(meeting as any).location && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <MapPin className="h-4 w-4" />
                          <span>{(meeting as any).location}</span>
                        </div>
                      )}
                      
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">
                          {(meeting as any).meeting_type === 'VIRTUAL' ? 'Virtual' : (meeting as any).meeting_type === 'IN_PERSON' ? 'In Person' : 'Unknown'}
                        </Badge>
                      </div>
                      
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Clock className="h-4 w-4" />
                        <span>
                          {format(new Date(meeting.start_time), "MMM dd, yyyy 'at' h:mm a")} - {format(new Date(meeting.end_time), "h:mm a")}
                        </span>
                      </div>
                      
                      <div className="flex justify-between items-center pt-2">
                        {(meeting as any).meeting_link ? (
                          <a href={(meeting as any).meeting_link} target="_blank" rel="noopener noreferrer" className="w-full">
                            <Button className="w-full" variant="default">
                              <Video className="h-4 w-4 mr-2" />
                              Join Meeting
                            </Button>
                          </a>
                        ) : (
                          <Button className="w-full" variant="secondary" disabled>
                            <Video className="h-4 w-4 mr-2" />
                            No Link Available
                          </Button>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>
      {/* Dialog for create/edit */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{editMeeting ? "Edit Meeting" : "Create Meeting"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="project">Project</Label>
                <Select
                  value={form.project_id}
                  onValueChange={v => setForm(f => ({ ...f, project_id: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select project" />
                  </SelectTrigger>
                  <SelectContent>
                    {projects.map((p) => (
                      <SelectItem key={p.id} value={p.id.toString()}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="meeting_type">Meeting Type</Label>
                <Select
                  value={form.meeting_type}
                  onValueChange={v => setForm(f => ({ ...f, meeting_type: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="VIRTUAL">Virtual</SelectItem>
                    <SelectItem value="IN_PERSON">In Person</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4 mt-2">
              <div>
                <Label htmlFor="platform">Platform</Label>
                <Select
                  value={form.platform}
                  onValueChange={v => setForm(f => ({ ...f, platform: v }))}
                  disabled={form.meeting_type !== 'VIRTUAL'}
                >
                  <SelectTrigger disabled={form.meeting_type !== 'VIRTUAL'}>
                    <SelectValue placeholder="Select platform" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="google_meet">Google Meet</SelectItem>
                    <SelectItem value="zoom">Zoom</SelectItem>
                    <SelectItem value="discord">Discord</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="location">Location</Label>
                <Input
                  id="location"
                  value={form.location}
                  onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
                  placeholder="Location"
                  disabled={form.meeting_type !== 'IN_PERSON'}
                />
              </div>
            </div>
            <div>
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={form.title}
                onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                placeholder="Meeting title"
              />
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                placeholder="Description"
              />
            </div>
            <div>
              <Label htmlFor="meeting_link">Meeting Link</Label>
              <Input
                id="meeting_link"
                value={form.meeting_link}
                onChange={e => setForm(f => ({ ...f, meeting_link: e.target.value }))}
                placeholder="Meeting link (if online)"
                disabled={form.meeting_type !== 'VIRTUAL'}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="start_date">Start Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      className="w-full flex items-center justify-between border rounded-md px-3 py-2 bg-background text-left"
                    >
                      {form.start_time ? new Date(form.start_time).toLocaleDateString() : "Pick a date"}
                      <CalendarIcon className="ml-2 h-4 w-4 text-gray-400" />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="p-0">
                    <Calendar
                      mode="single"
                      selected={form.start_time ? new Date(form.start_time) : undefined}
                      onSelect={date => {
                        if (!date) return;
                        // Keep the time part if already set, else default to 09:00
                        const prev = form.start_time ? new Date(form.start_time) : null;
                        const hours = prev ? prev.getHours() : 9;
                        const minutes = prev ? prev.getMinutes() : 0;
                        date.setHours(hours, minutes, 0, 0);
                        setForm(f => ({ ...f, start_time: date.toISOString().slice(0, 16) }));
                      }}
                    />
                  </PopoverContent>
                </Popover>
                <Label htmlFor="start_time" className="mt-2 block">Start Time</Label>
                <Input
                  id="start_time"
                  type="time"
                  value={form.start_time ? new Date(form.start_time).toISOString().slice(11, 16) : "09:00"}
                  onChange={e => {
                    const date = form.start_time ? new Date(form.start_time) : new Date();
                    const [h, m] = e.target.value.split(":");
                    date.setHours(Number(h), Number(m), 0, 0);
                    setForm(f => ({ ...f, start_time: date.toISOString().slice(0, 16) }));
                  }}
                />
              </div>
              <div>
                <Label htmlFor="end_date">End Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      className="w-full flex items-center justify-between border rounded-md px-3 py-2 bg-background text-left"
                    >
                      {form.end_time ? new Date(form.end_time).toLocaleDateString() : "Pick a date"}
                      <CalendarIcon className="ml-2 h-4 w-4 text-gray-400" />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="p-0">
                    <Calendar
                      mode="single"
                      selected={form.end_time ? new Date(form.end_time) : undefined}
                      onSelect={date => {
                        if (!date) return;
                        // Keep the time part if already set, else default to 10:00
                        const prev = form.end_time ? new Date(form.end_time) : null;
                        const hours = prev ? prev.getHours() : 10;
                        const minutes = prev ? prev.getMinutes() : 0;
                        date.setHours(hours, minutes, 0, 0);
                        setForm(f => ({ ...f, end_time: date.toISOString().slice(0, 16) }));
                      }}
                    />
                  </PopoverContent>
                </Popover>
                <Label htmlFor="end_time" className="mt-2 block">End Time</Label>
                <Input
                  id="end_time"
                  type="time"
                  value={form.end_time ? new Date(form.end_time).toISOString().slice(11, 16) : "10:00"}
                  onChange={e => {
                    const date = form.end_time ? new Date(form.end_time) : new Date();
                    const [h, m] = e.target.value.split(":");
                    date.setHours(Number(h), Number(m), 0, 0);
                    setForm(f => ({ ...f, end_time: date.toISOString().slice(0, 16) }));
                  }}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={isSubmitting}>
              {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {editMeeting ? "Save Changes" : "Create Meeting"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* AlertDialog for delete confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Meeting</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this meeting? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-red-600 text-white dark:text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

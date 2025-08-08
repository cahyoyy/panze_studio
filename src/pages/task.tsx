import { useState, useEffect } from "react";
import { useAuth } from "@/context/authContext";
import { supabase } from "@/supabaseClient";
import {
  Plus,
  CalendarIcon,
  CheckCircle2,
  Clock,
  Filter,
  Search,
  Loader2,
  Edit2,
  Trash2,
  MoreHorizontal,
  AlertCircle,
  ArrowUpDown,
  ChevronDown,
  User,
  Folder,
  Calendar
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";

// Types
type Task = {
  id: number;
  title: string;
  description: string | null;
  status: 'TODO' | 'IN_PROGRESS' | 'COMPLETED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  due_date: string | null;
  created_at: string;
  updated_at: string;
  project_id: number;
  created_by: string;
  assignee: string | null;
};

type Project = {
  id: number;
  name: string;
};

type User = {
  id: string;
  email: string;
  full_name: string | null;
};

type TaskFormData = {
  title: string;
  description: string;
  status: 'TODO' | 'IN_PROGRESS' | 'COMPLETED';
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  due_date: string;
  project_id: number | null;
  assignee: string | null;
};

type TaskFilters = {
  status: string;
  priority: string;
  assignee: string;
  project: string;
  search: string;
};

// Define sort types
type SortColumn = 'title' | 'status' | 'priority' | 'due_date' | 'project';
type SortDirection = 'asc' | 'desc';

export default function TaskPage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);
  const [currentTask, setCurrentTask] = useState<Task | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [filters, setFilters] = useState<TaskFilters>({
    status: "all",
    priority: "all",
    assignee: "all",
    project: "all",
    search: "",
  });
  // Add sorting state
  const [sorting, setSorting] = useState<{ column: SortColumn; direction: SortDirection }>({
    column: 'title',
    direction: 'asc'
  });

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const tasksPerPage = 6;

  const [formData, setFormData] = useState<TaskFormData>({
    title: "",
    description: "",
    status: "TODO",
    priority: "MEDIUM",
    due_date: "",
    project_id: null,
    assignee: null,
  });

  // Add state to track which task is currently being updated
  const [updatingTaskId, setUpdatingTaskId] = useState<number | null>(null);
  
  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [filters]);

  // Fetch tasks, projects, and users
  useEffect(() => {
    if (!user) return;
    fetchTasks();
    fetchProjects();
    fetchUsers();
  }, [user]);

  const fetchTasks = async () => {
    try {
      setLoading(true);
      
      console.log('Fetching tasks for user:', user?.id);
      
      // Try auth.users if 'users' isn't working
      let query = supabase
        .from('tasks')
        .select('*');
      
      if (user?.id) {
        query = query.eq('created_by', user.id);
      }
      
      const { data, error } = await query;

      if (error) {
        console.error('Error in fetchTasks:', error);
        throw error;
      }

      console.log('Tasks fetched:', data);
      setTasks(data || []);
    } catch (error: any) {
      console.error('Error fetching tasks:', error.message);
      toast.error('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  const fetchProjects = async () => {
    try {
      // Get projects where user is a member
      const { data: memberProjects, error: memberError } = await supabase
        .from('project_members')
        .select('project_id')
        .eq('user_id', user?.id);

      if (memberError) throw memberError;

      const projectIds = memberProjects?.map(item => item.project_id) || [];
      
      // Get project details
      const { data, error } = await supabase
        .from('projects')
        .select('id, name')
        .or(`owner_id.eq.${user?.id},id.in.(${projectIds.join(',')})`);

      if (error) throw error;

      setProjects(data || []);
    } catch (error: any) {
      console.error('Error fetching projects:', error.message);
    }
  };

  const fetchUsers = async () => {
    try {
      // Get all projects where user is a member or owner
      const { data: memberProjects, error: memberError } = await supabase
        .from('project_members')
        .select('project_id')
        .eq('user_id', user?.id);

      if (memberError) throw memberError;

      const projectIds = memberProjects?.map(item => item.project_id) || [];
      
      // Get project details to find owner IDs
      const { data: projectsData, error: projectsError } = await supabase
        .from('projects')
        .select('id, owner_id')
        .or(`owner_id.eq.${user?.id},id.in.(${projectIds.join(',')})`);

      if (projectsError) throw projectsError;

      // Get all unique user IDs (members and owners)
      const allUserIds = new Set<string>();
      
      // Add project owners
      projectsData?.forEach(project => {
        if (project.owner_id) allUserIds.add(project.owner_id);
      });
      
      // Add project members
      const { data: allMembers, error: membersError } = await supabase
        .from('project_members')
        .select('user_id')
        .in('project_id', projectsData?.map(p => p.id) || []);

      if (membersError) throw membersError;
      
      allMembers?.forEach(member => {
        allUserIds.add(member.user_id);
      });

      // Fetch user details for all team members and owners
      const userIdsArray = Array.from(allUserIds);
      if (userIdsArray.length === 0) {
        setUsers([]);
        return;
      }

      const { data: usersData, error: usersError } = await supabase
        .from('users')
        .select('id, email')
        .in('id', userIdsArray);

      if (usersError) throw usersError;

      // Map the fields to match our User type
      const mappedUsers = usersData?.map(user => ({
        id: user.id,
        email: user.email,
        full_name: user.email.split('@')[0] // Use email as fallback for full_name
      })) || [];
      
      setUsers(mappedUsers);
      console.log('Team members and admins fetched:', mappedUsers);
    } catch (error: any) {
      console.error('Error fetching users:', error.message);
      // Fallback to just the current user if we can't get other users
      if (user) {
        setUsers([{
          id: user.id,
          email: user.email || '',
          full_name: user.email?.split('@')[0] || 'Current User'
        }]);
      }
    }
  };

  // Function to get available assignees for a specific project
  const getAvailableAssignees = (projectId: number | null) => {
    if (!projectId) return users;
    
    // For now, return all users. In a more complex implementation,
    // you might want to filter by project-specific members
    return users;
  };

  const handleCreateTask = async () => {
    if (!user) return;
    
    try {
      setIsSubmitting(true);
      
      // Validate form
      if (!formData.title) {
        toast.error('Task title is required');
        return;
      }
      
      if (!formData.project_id) {
        toast.error('Project is required');
        return;
      }

      // Show loading toast with enhanced visibility
      const loadingToast = toast.loading('Creating task...', {
        position: 'top-right',
        duration: 1000,
        style: {
          background: 'rgba(0, 0, 0, 0.8)',
          color: 'white',
          fontSize: '16px',
          padding: '16px',
        }
      });

      // Create task
      const { data: taskData, error: taskError } = await supabase
        .from('tasks')
        .insert({
          title: formData.title,
          description: formData.description || null,
          status: formData.status,
          priority: formData.priority,
          due_date: formData.due_date || null,
          project_id: formData.project_id,
          created_by: user.id,
          assignee: formData.assignee,
        })
        .select('*')
        .single();

      if (taskError) throw taskError;

      // Update tasks list
      if (taskData) {
        setTasks(prev => [...prev, taskData]);
        toast.dismiss(loadingToast);
        toast.success(`Task "${taskData.title}" created successfully`, {
          position: 'top-right',
          duration: 1000,
          style: {
            background: 'rgba(34, 197, 94, 0.9)',
            color: 'white',
            fontSize: '16px',
            padding: '16px',
          }
        });
        setCreateDialogOpen(false);
        resetForm();
      }
    } catch (error: any) {
      console.error('Error creating task:', error.message);
      toast.error(`Failed to create task: ${error.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateTask = async () => {
    if (!user || !currentTask) return;
    
    try {
      setIsSubmitting(true);
      
      // Validate form
      if (!formData.title) {
        toast.error('Task title is required');
        return;
      }

      // Show loading toast with enhanced visibility
      const loadingToast = toast.loading('Updating task...', {
        position: 'top-right',
        duration: 1000, 
        style: {
          background: 'rgba(0, 0, 0, 0.8)',
          color: 'white',
          fontSize: '16px',
          padding: '16px',
        }
      });

      // Update task
      const { data: taskData, error: taskError } = await supabase
        .from('tasks')
        .update({
          title: formData.title,
          description: formData.description || null,
          status: formData.status,
          priority: formData.priority,
          due_date: formData.due_date || null,
          project_id: formData.project_id,
          assignee: formData.assignee,
          updated_at: new Date().toISOString(),
        })
        .eq('id', currentTask.id)
        .select('*')
        .single();

      if (taskError) throw taskError;

      // Update tasks list
      if (taskData) {
        setTasks(prev => prev.map(t => t.id === taskData.id ? taskData : t));
        toast.dismiss(loadingToast);
        toast.success(`Task "${taskData.title}" updated successfully`, {
          position: 'top-right',
          duration: 1000,

          style: {
            background: 'rgba(34, 197, 94, 0.9)',
            color: 'white',
            fontSize: '16px',
            padding: '16px',
          }
        });
        setEditDialogOpen(false);
      }
    } catch (error: any) {
      console.error('Error updating task:', error.message);
      toast.error(`Failed to update task: ${error.message}`, {
        position: 'top-right',
        duration: 1000,
        style: {
          background: 'rgba(220, 38, 38, 0.9)',
          color: 'white',
          fontSize: '16px',
          padding: '16px',
        }
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDeleteTask = (task: Task) => {
    setTaskToDelete(task);
    setDeleteDialogOpen(true);
  };

  const handleDeleteTask = async () => {
    if (!user || !taskToDelete) return;
    
    try {
      // Show loading toast with enhanced visibility
      const loadingToast = toast.loading('Deleting task...', {
        position: 'top-right',
        duration: 1000,
        style: {
          background: 'rgba(0, 0, 0, 0.8)',
          color: 'white',
          fontSize: '16px',
          padding: '16px',
        }
      });

      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', taskToDelete.id);

      if (error) throw error;

      setTasks(prev => prev.filter(t => t.id !== taskToDelete.id));
      toast.dismiss(loadingToast);
      toast.success(`Task "${taskToDelete.title}" deleted successfully`, {
        position: 'top-right',
        duration: 1000,
        style: {
          background: 'rgba(239, 68, 68, 0.9)',
          color: 'white',
          fontSize: '16px',
          padding: '16px',
        }
      });
      setDeleteDialogOpen(false);
      setTaskToDelete(null);
    } catch (error: any) {
      console.error('Error deleting task:', error.message);
      toast.error(`Failed to delete task: ${error.message}`);
      setDeleteDialogOpen(false);
    }
  };

  const handleStatusChange = async (taskId: number, newStatus: Task['status']) => {
    try {
      // Set the updating task ID to show indicator
      setUpdatingTaskId(taskId);
      
      console.log(`Changing task ${taskId} status to: ${newStatus}`);
      
      // Find the current task
      const taskToUpdate = tasks.find(t => t.id === taskId);
      if (!taskToUpdate) {
        console.error('Task not found:', taskId);
        return;
      }
      
      console.log('Found task to update:', taskToUpdate);
      console.log('Current status:', taskToUpdate.status);
      console.log('New status:', newStatus);
      
      // Create a new task with updated status
      const updatedTask = {
        ...taskToUpdate,
        status: newStatus,
        updated_at: new Date().toISOString()
      };
      
      console.log('Updated task object:', updatedTask);
      
      // Update local state immediately for better UX
      setTasks(prev => 
        prev.map(t => t.id === taskId ? updatedTask : t)
      );
      
      // Show enhanced loading toast
      const loadingToast = toast.loading(`Updating task status...`, {
        position: 'top-right',
        duration: 1000,
        style: {
          background: 'rgba(0, 0, 0, 0.8)',
          color: 'white',
          fontSize: '16px',
          padding: '16px',
        }
      });
      
      // Then update the database
      const { data, error } = await supabase
        .from('tasks')
        .update({ 
          status: newStatus
        })
        .eq('id', taskId)
        .select();

      if (error) {
        console.error('Database error:', error);
        throw error;
      }

      console.log('Database response:', data);
      
      toast.dismiss(loadingToast);
      const statusMessage = newStatus === 'COMPLETED' ? 'completed' : newStatus.toLowerCase().replace('_', ' ');
      toast.success(`Task "${taskToUpdate.title}" marked as ${statusMessage}`, {
        position: 'top-right',
        duration: 1000,
        style: {
          background: newStatus === 'COMPLETED' 
            ? 'rgba(34, 197, 94, 0.9)' 
            : 'rgba(59, 130, 246, 0.9)',
          color: 'white',
          fontSize: '16px',
          padding: '16px',
        }
      });
      
    } catch (error: any) {
      console.error('Error updating task status:', error.message);
      toast.error(`Failed to update task status: ${error.message}`);
      
      // Revert the optimistic update on error by refetching
      fetchTasks();
    } finally {
      // Clear the updating task ID
      setUpdatingTaskId(null);
    }
  };

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      status: "TODO",
      priority: "MEDIUM",
      due_date: "",
      project_id: null,
      assignee: null,
    });
  };

  const handleEditClick = (task: Task) => {
    setCurrentTask(task);
    setFormData({
      title: task.title,
      description: task.description || "",
      status: task.status,
      priority: task.priority,
      due_date: task.due_date || "",
      project_id: task.project_id,
      assignee: task.assignee,
    });
    setEditDialogOpen(true);
  };

  // Handle sorting
  const handleSort = (column: SortColumn) => {
    setSorting(prev => ({
      column,
      direction: prev.column === column && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const getStatusBadge = (status: Task['status']) => {
    switch (status) {
      case 'TODO':
        return <Badge variant="outline" className="bg-slate-100 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-600">To Do</Badge>;
      case 'IN_PROGRESS':
        return <Badge variant="outline" className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 dark:border-blue-700">In Progress</Badge>;
      case 'COMPLETED':
        return <Badge variant="outline" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200 dark:border-green-700">Completed</Badge>;
      default:
        return <Badge variant="outline" className="dark:border-gray-600 dark:text-gray-300">Unknown</Badge>;
    }
  };

  const getPriorityBadge = (priority: Task['priority']) => {
    switch (priority) {
      case 'LOW':
        return <Badge variant="outline" className="bg-green-50 text-green-700 dark:bg-green-900 dark:text-green-200 dark:border-green-700">Low</Badge>;
      case 'MEDIUM':
        return <Badge variant="outline" className="bg-yellow-50 text-yellow-700 dark:bg-amber-900 dark:text-amber-200 dark:border-amber-700">Medium</Badge>;
      case 'HIGH':
        return <Badge variant="outline" className="bg-red-50 text-red-700 dark:bg-red-900 dark:text-red-200 dark:border-red-700">High</Badge>;
      default:
        return <Badge variant="outline" className="dark:border-gray-600 dark:text-gray-300">Unknown</Badge>;
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString();
  };

  const getAssigneeName = (taskCreatorId: string, taskAssigneeId?: string | null) => {
    // If no assignee, show "Unassigned"
    if (!taskAssigneeId) {
      return 'Unassigned';
    }
    // Use assignee if available
    const user = users.find(u => u.id === taskAssigneeId);
    return user ? (user.full_name || user.email) : 'Unknown User';
  };

  const getCreatorName = (taskCreatorId: string) => {
    const user = users.find(u => u.id === taskCreatorId);
    return user ? (user.full_name || user.email) : 'Unknown User';
  };

  const getProjectName = (projectId: number) => {
    const project = projects.find(p => p.id === projectId);
    return project ? project.name : 'Unknown Project';
  };

  // Filter tasks
  const filteredTasks = tasks.filter(task => {
    return (
      (filters.status === "all" || task.status === filters.status) &&
      (filters.priority === "all" || task.priority === filters.priority) &&
      (filters.assignee === "all" || task.assignee === filters.assignee) &&
      (filters.project === "all" || task.project_id.toString() === filters.project) &&
      (filters.search === "" ||
        task.title.toLowerCase().includes(filters.search.toLowerCase()) ||
        (task.description && task.description.toLowerCase().includes(filters.search.toLowerCase())))
    );
  });

  // Sort tasks
  const sortedTasks = [...filteredTasks].sort((a, b) => {
    const direction = sorting.direction === 'asc' ? 1 : -1;
    
    switch(sorting.column) {
      case 'title':
        return a.title.localeCompare(b.title) * direction;
      case 'status':
        return a.status.localeCompare(b.status) * direction;
      case 'priority':
        // Custom order for priority: HIGH > MEDIUM > LOW
        const priorityOrder = { HIGH: 3, MEDIUM: 2, LOW: 1 };
        const priorityA = priorityOrder[a.priority] || 0;
        const priorityB = priorityOrder[b.priority] || 0;
        return (priorityA - priorityB) * direction;
      case 'due_date':
        // Handle null dates
        if (!a.due_date && !b.due_date) return 0;
        if (!a.due_date) return 1 * direction;
        if (!b.due_date) return -1 * direction;
        return (new Date(a.due_date).getTime() - new Date(b.due_date).getTime()) * direction;
      case 'project':
        const projectA = getProjectName(a.project_id);
        const projectB = getProjectName(b.project_id);
        return projectA.localeCompare(projectB) * direction;
      default:
        return 0;
    }
  });

  // Pagination logic
  const totalPages = Math.ceil(sortedTasks.length / tasksPerPage);
  const indexOfLastTask = currentPage * tasksPerPage;
  const indexOfFirstTask = indexOfLastTask - tasksPerPage;
  const currentTasks = sortedTasks.slice(indexOfFirstTask, indexOfLastTask);
  
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo(0, 0); // Scroll to top when page changes
  };

  const [projectMembers, setProjectMembers] = useState<User[]>([]);

  // Fetch project members when project changes
  useEffect(() => {
    const fetchProjectMembers = async () => {
      console.log('Selected project_id:', formData.project_id);
      if (!formData.project_id) {
        setProjectMembers([]);
        return;
      }
      const { data, error } = await supabase
        .from('project_members')
        .select('user_id, role, user:users(id, full_name, email)')
        .eq('project_id', formData.project_id)
        .not('role', 'eq', 'VIEWER');

      console.log('Raw project_members data:', data);

      if (!error && data) {
        setProjectMembers(
          data
            .filter((m: any) => m.user && m.role !== 'VIEWER')
            .map((m: any) => ({
              id: m.user.id,
              email: m.user.email,
              full_name: m.user.full_name,
            }))
        );
      } else {
        setProjectMembers([]);
      }
    };
    fetchProjectMembers();
  }, [formData.project_id]);

  return (
    <div className="container px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Tasks</h1>
        <Button onClick={() => setCreateDialogOpen(true)}>
          <Plus className="mr-2 h-4 w-4" /> Create Task
        </Button>
      </div>

      {/* Filters */}
      <Card className="mb-6 dark:bg-black/10 rounded-xl">
        <CardContent className="p-4">
          <h2 className="text-xl font-semibold mb-4 mt-2">Filters</h2>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div>
              <Label htmlFor="search" className="mb-2">Search</Label>
              <div className="flex items-center border rounded-md dark:bg-black/20">
                <Search className="ml-2 h-4 w-4 text-gray-400" />
                <Input
                  id="search"
                  placeholder="Search tasks..."
                  value={filters.search}
                  onChange={(e) => setFilters({...filters, search: e.target.value})}
                  className="border-0"
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="status-filter" className="mb-2">Status</Label>
              <Select
                value={filters.status}
                onValueChange={(value) => setFilters({...filters, status: value})}
              >
                <SelectTrigger id="status-filter" className="dark:bg-black/20">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="TODO">To Do</SelectItem>
                  <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                  <SelectItem value="COMPLETED">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="priority-filter" className="mb-2">Priority</Label>
              <Select
                value={filters.priority}
                onValueChange={(value) => setFilters({...filters, priority: value})}
              >
                <SelectTrigger id="priority-filter" className="dark:bg-black/20">
                  <SelectValue placeholder="All Priorities" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priorities</SelectItem>
                  <SelectItem value="LOW">Low</SelectItem>
                  <SelectItem value="MEDIUM">Medium</SelectItem>
                  <SelectItem value="HIGH">High</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="assignee-filter" className="mb-2">Assignee</Label>
              <Select
                value={filters.assignee}
                onValueChange={(value) => setFilters({...filters, assignee: value})}
              >
                <SelectTrigger id="assignee-filter" className="dark:bg-black/20">
                  <SelectValue placeholder="All Assignees" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Assignees</SelectItem>
                  {users.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.full_name || user.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="project-filter" className="mb-2">Project</Label>
              <Select
                value={filters.project}
                onValueChange={(value) => setFilters({...filters, project: value})}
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
        </CardContent>
      </Card>

      {/* Tasks Table */}
      {loading ? (
        <div className="flex justify-center items-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
        </div>
      ) : filteredTasks.length === 0 ? (
        <div className="text-center py-12">
          <AlertCircle className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-4 text-lg font-medium">No tasks found</h3>
          <p className="mt-2 text-gray-500">
            {tasks.length > 0
              ? "Try adjusting your filters"
              : "Get started by creating your first task"}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden md:block rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[20%]">
                    <div className="flex items-center cursor-pointer" onClick={() => handleSort('title')}>
                      Title
                      <ArrowUpDown className="ml-2 h-4 w-4" />
                    </div>
                  </TableHead>
                  <TableHead className="w-[20%]">
                    <div className="flex items-center cursor-pointer">
                      Description
                    </div>
                  </TableHead>
                  <TableHead className="w-[12%]">
                    <div className="flex items-center cursor-pointer">
                      Assignee
                    </div>
                  </TableHead>
                  <TableHead className="w-[12%]">
                    <div className="flex items-center cursor-pointer">
                      Creator
                    </div>
                  </TableHead>
                  <TableHead className="w-[10%]">
                    <div className="flex items-center cursor-pointer" onClick={() => handleSort('status')}>
                      Status
                      <ArrowUpDown className="ml-2 h-4 w-4" />
                    </div>
                  </TableHead>
                  <TableHead className="w-[8%]">
                    <div className="flex items-center cursor-pointer" onClick={() => handleSort('priority')}>
                      Priority
                      <ArrowUpDown className="ml-2 h-4 w-4" />
                    </div>
                  </TableHead>
                  <TableHead className="w-[10%]">
                    <div className="flex items-center cursor-pointer" onClick={() => handleSort('due_date')}>
                      Due Date
                      <ArrowUpDown className="ml-2 h-4 w-4" />
                    </div>
                  </TableHead>
                  <TableHead className="w-[12%]">
                    <div className="flex items-center cursor-pointer" onClick={() => handleSort('project')}>
                      Project
                      <ArrowUpDown className="ml-2 h-4 w-4" />
                    </div>
                  </TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {currentTasks.map((task) => (
                  <TableRow key={task.id}>
                    <TableCell>
                      <div className="font-medium">{task.title}</div>
                    </TableCell>
                    <TableCell>
                      {task.description && (
                        <div className="text-sm text-muted-foreground line-clamp-2">
                          {task.description}
                        </div>
                      )}
                    </TableCell>
                    <TableCell>
                      {getAssigneeName(task.created_by, task.assignee)}
                    </TableCell>
                    <TableCell>
                      {getCreatorName(task.created_by)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        {updatingTaskId === task.id ? (
                          <div className="flex items-center">
                            <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            <span>Updating...</span>
                          </div>
                        ) : (
                          <>
                            {getStatusBadge(task.status)}
                            {task.status !== 'COMPLETED' && (
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="ml-2 hover:bg-green-100 dark:hover:bg-green-900"
                                onClick={() => {
                                  console.log('Direct button clicked to mark task as completed:', task.id);
                                  handleStatusChange(task.id, 'COMPLETED');
                                }}
                              >
                                <CheckCircle2 className="h-4 w-4" />
                              </Button>
                            )}
                          </>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>{getPriorityBadge(task.priority)}</TableCell>
                    <TableCell>{formatDate(task.due_date)}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="bg-gray-50 dark:bg-gray-800 dark:text-gray-200 dark:border-gray-600">
                        {getProjectName(task.project_id)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <span className="sr-only">Open menu</span>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          {task.status !== 'COMPLETED' && (
                            <DropdownMenuItem onClick={() => {
                              console.log('Mark as completed clicked for task:', task.id);
                              handleStatusChange(task.id, 'COMPLETED');
                            }}>
                              <CheckCircle2 className="mr-2 h-4 w-4" /> Mark as Completed
                            </DropdownMenuItem>
                          )}
                          {task.status === 'TODO' && (
                            <DropdownMenuItem onClick={() => handleStatusChange(task.id, 'IN_PROGRESS')}>
                              <Clock className="mr-2 h-4 w-4" /> Start Task
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem onClick={() => handleEditClick(task)}>
                            <Edit2 className="mr-2 h-4 w-4" /> Edit
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem 
                            onClick={() => confirmDeleteTask(task)}
                            className="text-red-600"
                          >
                            <Trash2 className="mr-2 h-4 w-4" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile Card View */}
          <div className="md:hidden space-y-4">
            {currentTasks.map((task) => (
              <Card key={task.id} className="p-4">
                <CardHeader className="p-0 pb-3">
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-lg">{task.title}</CardTitle>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        {task.status !== 'COMPLETED' && (
                          <DropdownMenuItem onClick={() => handleStatusChange(task.id, 'COMPLETED')}>
                            <CheckCircle2 className="mr-2 h-4 w-4" /> Mark as Completed
                          </DropdownMenuItem>
                        )}
                        {task.status === 'TODO' && (
                          <DropdownMenuItem onClick={() => handleStatusChange(task.id, 'IN_PROGRESS')}>
                            <Clock className="mr-2 h-4 w-4" /> Start Task
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={() => handleEditClick(task)}>
                          <Edit2 className="mr-2 h-4 w-4" /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem 
                          onClick={() => confirmDeleteTask(task)}
                          className="text-red-600"
                        >
                          <Trash2 className="mr-2 h-4 w-4" /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardHeader>
                <CardContent className="p-0 space-y-3">
                  {task.description && (
                    <div className="text-sm text-muted-foreground">
                      {task.description}
                    </div>
                  )}
                  
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <User className="h-4 w-4" />
                    <span>Assignee: {getAssigneeName(task.created_by, task.assignee)}</span>
                  </div>
                  
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <User className="h-4 w-4" />
                    <span>Creator: {getCreatorName(task.created_by)}</span>
                  </div>
                  
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Folder className="h-4 w-4" />
                    <span>{getProjectName(task.project_id)}</span>
                  </div>
                  
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    <span>Due: {formatDate(task.due_date)}</span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    {updatingTaskId === task.id ? (
                      <div className="flex items-center">
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        <span>Updating...</span>
                      </div>
                    ) : (
                      <>
                        {getStatusBadge(task.status)}
                        {getPriorityBadge(task.priority)}
                      </>
                    )}
                  </div>
                  
                  {task.status !== 'COMPLETED' && (
                    <div className="flex gap-2 pt-2">
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => handleStatusChange(task.id, 'COMPLETED')}
                        className="flex-1"
                      >
                        <CheckCircle2 className="h-4 w-4 mr-2" />
                        Mark Complete
                      </Button>
                      {task.status === 'TODO' && (
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleStatusChange(task.id, 'IN_PROGRESS')}
                          className="flex-1"
                        >
                          <Clock className="h-4 w-4 mr-2" />
                          Start Task
                        </Button>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
          
          {/* Pagination */}
          <div className="flex justify-center my-6">
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious 
                    onClick={() => currentPage > 1 && handlePageChange(currentPage - 1)}
                    className={currentPage === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                  />
                </PaginationItem>
                
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <PaginationItem key={page}>
                    <PaginationLink 
                      onClick={() => handlePageChange(page)}
                      isActive={page === currentPage}
                    >
                      {page}
                    </PaginationLink>
                  </PaginationItem>
                ))}
                
                <PaginationItem>
                  <PaginationNext 
                    onClick={() => currentPage < totalPages && handlePageChange(currentPage + 1)}
                    className={currentPage === totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        </>
      )}

      {/* Create Task Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Task</DialogTitle>
            <DialogDescription>
              Add task details and save to create a new task.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div>
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                placeholder="Task title"
                value={formData.title}
                onChange={(e) => setFormData({...formData, title: e.target.value})}
              />
            </div>
            
            <div>
              <Label htmlFor="project_id">Project</Label>
              <Select
                value={formData.project_id?.toString() || ""}
                onValueChange={(value) => setFormData({...formData, project_id: parseInt(value)})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a project" />
                </SelectTrigger>
                <SelectContent>
                  {projects.map((project) => (
                    <SelectItem key={project.id} value={project.id.toString()}>
                      {project.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="assignee">Assignee</Label>
              <Select
                value={formData.assignee || "unassigned"}
                onValueChange={(value) => setFormData({...formData, assignee: value === "unassigned" ? null : value})}
                disabled={!formData.project_id}
              >
                <SelectTrigger>
                  <SelectValue placeholder={formData.project_id ? "Select an assignee" : "Select a project first"} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unassigned">Unassigned</SelectItem>
                  {projectMembers.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.full_name || user.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Task description"
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="status">Status</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value: any) => setFormData({...formData, status: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TODO">To Do</SelectItem>
                    <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                    <SelectItem value="COMPLETED">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="priority">Priority</Label>
                <Select
                  value={formData.priority}
                  onValueChange={(value: any) => setFormData({...formData, priority: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select priority" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LOW">Low</SelectItem>
                    <SelectItem value="MEDIUM">Medium</SelectItem>
                    <SelectItem value="HIGH">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div>
              <Label htmlFor="due_date">Due Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !formData.due_date && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {formData.due_date ? format(new Date(formData.due_date), "PPP") : "Select date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <CalendarComponent
                    mode="single"
                    selected={formData.due_date ? new Date(formData.due_date) : undefined}
                    onSelect={(date) => 
                      setFormData({
                        ...formData, 
                        due_date: date ? format(date, "yyyy-MM-dd") : ""
                      })
                    }
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setCreateDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleCreateTask}
              disabled={isSubmitting}
            >
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Create Task
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Task Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Task</DialogTitle>
            <DialogDescription>
              Update task details.
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div>
              <Label htmlFor="edit-title">Title</Label>
              <Input
                id="edit-title"
                placeholder="Task title"
                value={formData.title}
                onChange={(e) => setFormData({...formData, title: e.target.value})}
              />
            </div>
            
            <div>
              <Label htmlFor="edit-project_id">Project</Label>
              <Select
                value={formData.project_id?.toString() || ""}
                onValueChange={(value) => setFormData({...formData, project_id: parseInt(value)})}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a project" />
                </SelectTrigger>
                <SelectContent>
                  {projects.map((project) => (
                    <SelectItem key={project.id} value={project.id.toString()}>
                      {project.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="edit-assignee">Assignee</Label>
              <Select
                value={formData.assignee || "unassigned"}
                onValueChange={(value) => setFormData({...formData, assignee: value === "unassigned" ? null : value})}
                disabled={!formData.project_id}
              >
                <SelectTrigger>
                  <SelectValue placeholder={formData.project_id ? "Select an assignee" : "Select a project first"} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unassigned">Unassigned</SelectItem>
                  {projectMembers.map((user) => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.full_name || user.email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                placeholder="Task description"
                value={formData.description}
                onChange={(e) => setFormData({...formData, description: e.target.value})}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="edit-status">Status</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value: any) => setFormData({...formData, status: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TODO">To Do</SelectItem>
                    <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                    <SelectItem value="COMPLETED">Completed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div>
                <Label htmlFor="edit-priority">Priority</Label>
                <Select
                  value={formData.priority}
                  onValueChange={(value: any) => setFormData({...formData, priority: value})}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select priority" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="LOW">Low</SelectItem>
                    <SelectItem value="MEDIUM">Medium</SelectItem>
                    <SelectItem value="HIGH">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div>
              <Label htmlFor="edit-due_date">Due Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !formData.due_date && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {formData.due_date ? format(new Date(formData.due_date), "PPP") : "Select date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <CalendarComponent
                    mode="single"
                    selected={formData.due_date ? new Date(formData.due_date) : undefined}
                    onSelect={(date) => 
                      setFormData({
                        ...formData, 
                        due_date: date ? format(date, "yyyy-MM-dd") : ""
                      })
                    }
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
          
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => setEditDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button 
              onClick={handleUpdateTask}
              disabled={isSubmitting}
            >
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Task Alert Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action will permanently delete the task "{taskToDelete?.title}". This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDeleteTask}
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

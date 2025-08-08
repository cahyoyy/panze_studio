import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription,
  } from "@/components/ui/card"
  import { Button } from "@/components/ui/button"
  import { Checkbox } from "@/components/ui/checkbox"
  import { Plus, RefreshCw } from "lucide-react"
  import { useState, useEffect } from "react"
  import { supabase } from "@/supabaseClient"
  import { useAuth } from "@/context/authContext"
  import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem } from "@/components/ui/dropdown-menu"
  import { ScrollArea } from "@/components/ui/scroll-area"
  import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select"
  import { Toggle } from "@/components/ui/toggle"
  
  interface Task {
    id: number;
    title: string;
    description: string;
    status: string;
    due_date: string;
    project_id?: number;
    project?: {
      id: number;
      name: string;
    }
  }
  
  const periodFilters = [
    { label: "Today", value: "today" },
    { label: "Tomorrow", value: "tomorrow" },
  ]
  
  // Function to determine background and icon color based on task ID or title
  function getTaskColors(task: Task) {
    // This creates consistent colors based on the task ID or first character of title
    const colors = [
      { bg: "bg-red-50 dark:bg-red-900/20", icon: "bg-red-500 dark:bg-red-500" },
      { bg: "bg-blue-50 dark:bg-blue-900/20", icon: "bg-blue-500 dark:bg-blue-500" },
      { bg: "bg-purple-50 dark:bg-purple-900/20", icon: "bg-purple-500 dark:bg-purple-500" },
      { bg: "bg-green-50 dark:bg-green-900/20", icon: "bg-green-500 dark:bg-green-500" },
      { bg: "bg-amber-50 dark:bg-amber-900/20", icon: "bg-amber-500 dark:bg-amber-500" },
      { bg: "bg-teal-50 dark:bg-teal-900/20", icon: "bg-teal-500 dark:bg-teal-500" },
    ]
    
    // Use task ID or first character of title to choose a color
    const index = task.id ? task.id % colors.length : task.title.charCodeAt(0) % colors.length
    return colors[index]
  }
  
  export default function TaskList() {
    const { user } = useAuth()
    const [tasks, setTasks] = useState<Task[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [periodFilter, setPeriodFilter] = useState<'today' | 'tomorrow'>('today')
    const [statusFilter, setStatusFilter] = useState<'ongoing' | 'finished'>('ongoing')
  
    // Function to fetch tasks from Supabase
    const fetchTasks = async () => {
      if (!user) {
        setError('You must be logged in to view tasks')
        setLoading(false)
        return
      }
  
      try {
        setLoading(true)
        setError(null)
  
        // Get today and tomorrow dates
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        
        const tomorrow = new Date(today)
        tomorrow.setDate(tomorrow.getDate() + 1)
        
        // Format dates for comparison
        const todayStr = today.toISOString().split('T')[0]
        const tomorrowStr = tomorrow.toISOString().split('T')[0]
  
        // Query tasks with project information
        const { data, error } = await supabase
          .from('tasks')
          .select(`
            id,
            title,
            description,
            status,
            due_date,
            project_id,
            project:projects(id, name)
          `)
          .eq('created_by', user.id)
          .order('due_date', { ascending: true })
  
        if (error) {
          throw error
        }
  
        // Process the data to match our Task interface
        const processedTasks: Task[] = data?.map(item => ({
          id: item.id,
          title: item.title,
          description: item.description,
          status: item.status,
          due_date: item.due_date,
          project_id: item.project_id,
          project: item.project && item.project.length > 0 ? {
            id: item.project[0].id,
            name: item.project[0].name
          } : undefined
        })) || []
  
        // Count for each status
        const ongoingTasksCount = processedTasks.filter(task => task.status !== 'completed').length
        const completedTasksCount = processedTasks.filter(task => task.status === 'completed').length
  
        setTasks(processedTasks)
      } catch (err: any) {
        console.error("Error fetching tasks:", err)
        setError(err.message || 'Failed to fetch tasks')
      } finally {
        setLoading(false)
      }
    }
  
    // Update task status
    const updateTaskStatus = async (taskId: number, completed: boolean) => {
      try {
        const newStatus = completed ? 'completed' : 'in_progress'
        
        // Optimistic update
        setTasks(prevTasks => 
          prevTasks.map(task => 
            task.id === taskId ? { ...task, status: newStatus } : task
          )
        )
        
        const { error } = await supabase
          .from('tasks')
          .update({ status: newStatus })
          .eq('id', taskId)
        
        if (error) {
          throw error
        }
        
        // Refresh task count
        const updatedOngoingCount = tasks.filter(
          task => task.id !== taskId && task.status !== 'completed' || 
          (task.id === taskId && !completed)
        ).length
        
      } catch (err: any) {
        console.error("Error updating task status:", err)
        // Revert optimistic update on error
        fetchTasks()
      }
    }
  
    // Load tasks on component mount
    useEffect(() => {
      fetchTasks()
    }, [user])
  
    // Filter tasks based on the selected period and status
    const filteredTasks = tasks.filter(task => {
      if (!task.due_date) return false
      const taskDate = new Date(task.due_date)
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const tomorrow = new Date(today)
      tomorrow.setDate(tomorrow.getDate() + 1)
      const taskDateStr = taskDate.toISOString().split('T')[0]
      const todayStr = today.toISOString().split('T')[0]
      const tomorrowStr = tomorrow.toISOString().split('T')[0]
      const isOngoing = task.status !== 'completed'
      const isFinished = task.status === 'completed'
      const statusMatch = statusFilter === 'ongoing' ? isOngoing : isFinished
      if (periodFilter === 'today') {
        return taskDateStr === todayStr && statusMatch
      } else {
        return taskDateStr === tomorrowStr && statusMatch
      }
    })
  
    // Remove these from fetchTasks and place here:
    const ongoingTasksCount = tasks.filter(task => task.status !== 'completed').length;
    const completedTasksCount = tasks.filter(task => task.status === 'completed').length;
  
    return (
      <Card className="h-full flex flex-col dark:bg-black/10">
        <CardHeader className="flex justify-between items-start">
          <div>
            <CardTitle className="text-xl font-semibold dark:text-white">My Tasks</CardTitle>
            <CardDescription className="mt-1">Manage and track your daily tasks</CardDescription>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="icon" className="h-8 w-8 rounded-full">
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col h-[calc(100%-110px)] overflow-hidden">
          {/* Filter for Today, Tomorrow */}
          <div className="mb-4">
            <div className="w-full grid grid-cols-2 gap-2">
              {periodFilters.map((filter) => (
                <Toggle
                  key={filter.value}
                  pressed={periodFilter === filter.value}
                  onPressedChange={() => setPeriodFilter(filter.value as 'today' | 'tomorrow')}
                  variant="outline"
                  className={`w-full px-5 py-2 rounded-full text-sm font-normal data-[state=on]:bg-[#0f172a] data-[state=on]:text-white shadow-none border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-zinc-800 data-[state=on]:hover:bg-[#0f172a] data-[state=on]:border-[#0f172a] dark:bg-zinc-900 dark:text-gray-100 first:rounded-full last:rounded-full ${periodFilter === filter.value ? 'bg-[#0f172a] text-white border-[#0f172a] dark:bg-[#0f172a] dark:text-white dark:border-[#0f172a]' : ''}`}
                >
                  {filter.label}
                </Toggle>
              ))}
            </div>
              </div>
          {/* On Going Tasks Dropdown */}
          <Select value={statusFilter} onValueChange={v => setStatusFilter(v as 'ongoing' | 'finished')}>
            <SelectTrigger className="w-full mb-4 p-3.5 rounded-full border bg-gray-50/50 hover:bg-gray-50 transition-colors focus:ring-0 focus:ring-offset-0 dark:bg-zinc-900 dark:border-gray-700 dark:text-gray-100 dark:hover:bg-zinc-800">
              <div className="flex items-center gap-2">
                <span className="text-lg font-semibold text-gray-900 dark:text-white">
                  {statusFilter === "ongoing" ? ongoingTasksCount : completedTasksCount}
                </span>
                <SelectValue>
                  {statusFilter === "ongoing" ? "On Going Tasks" : "Completed Tasks"}
                </SelectValue>
              </div>
            </SelectTrigger>
            <SelectContent className="w-full border rounded-xl p-1 dark:bg-zinc-900 dark:border-gray-700">
              <SelectItem value="ongoing" className="rounded-lg text-sm font-medium focus:bg-gray-100 dark:focus:bg-zinc-800 dark:text-gray-100">
                On Going Tasks
              </SelectItem>
              <SelectItem value="finished" className="rounded-lg text-sm font-medium focus:bg-gray-100 dark:focus:bg-zinc-800 dark:text-gray-100">
                Completed Tasks
              </SelectItem>
            </SelectContent>
          </Select>
          {/* Task List */}
          <ScrollArea className="h-96 w-full pr-2">
              <div className="space-y-4">
                {filteredTasks.map((task) => {
                  const { bg, icon } = getTaskColors(task)
                  const isCompleted = task.status === 'completed'
                  return (
                    <div
                      key={task.id}
                      className="p-4 border border-gray-100 dark:border-gray-800 rounded-lg hover:border-gray-200 dark:hover:border-gray-700 transition-colors dark:bg-black/5"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex">
                          <div className={`w-6 h-6 rounded flex items-center justify-center ${icon}`}>
                            {task.project_id && (
                              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white">
                                <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"></path>
                              </svg>
                            )}
                          </div>
                          <div className="ml-4">
                            <h3 className="font-medium text-gray-900 dark:text-white">{task.title}</h3>
                            <p className="text-sm text-gray-500 dark:text-gray-300 mt-1">{task.description}</p>
                          </div>
                        </div>
                        <Checkbox 
                          checked={isCompleted}
                          onCheckedChange={(checked) => updateTaskStatus(task.id, checked === true)}
                          className="h-5 w-5 rounded-full border border-gray-200 dark:border-gray-700 bg-white dark:bg-black/20 hover:bg-gray-100 dark:hover:bg-black/30"
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
          </ScrollArea>
        </CardContent>
      </Card>
    )
  }
  
import { useEffect, useState } from "react";
import { ChevronRight, ArrowUpRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { supabase } from "@/supabaseClient";
import { PieChart, Pie, Cell, Label, ResponsiveContainer } from 'recharts';
import { useAuth } from "@/context/authContext";
import { Button } from "@/components/ui/button";

interface ProjectStats {
  total: number;
  inProgress: number;
  completed: number;
  notStarted: number;
  ownedByUser: number;
}

const ProjectsOverview = () => {
  const { user } = useAuth();
  const [projectStats, setProjectStats] = useState<ProjectStats>({
    total: 0,
    inProgress: 0,
    completed: 0,
    notStarted: 0,
    ownedByUser: 0
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Fetch project statistics from Supabase
  useEffect(() => {
    const fetchProjectStats = async () => {
      try {
        setLoading(true);
        setError(null);
        if (!user) {
          setProjectStats({ total: 0, inProgress: 0, completed: 0, notStarted: 0, ownedByUser: 0 });
          setLoading(false);
          return;
        }
        // Get projects where user is a member
        const { data: memberProjects, error: memberError } = await supabase
          .from('project_members')
          .select('project_id')
          .eq('user_id', user.id);
        if (memberError) throw memberError;
        const memberProjectIds = memberProjects?.map((item: any) => item.project_id) || [];
        // Fetch projects where user is owner or member
        const { data: projects, error } = await supabase
          .from('projects')
          .select('id, status, owner_id')
          .or(`owner_id.eq.${user.id},id.in.(${memberProjectIds.join(',')})`);
        if (error) throw error;
        if (!projects || projects.length === 0) {
          setProjectStats({ total: 0, inProgress: 0, completed: 0, notStarted: 0, ownedByUser: 0 });
          return;
        }
        // Count projects by status
        const stats = projects.reduce((acc: ProjectStats, project: any) => {
          acc.total++;
          
          // Count projects owned by the user
          if (project.owner_id === user.id) {
            acc.ownedByUser++;
          }
          
          switch (project.status?.toLowerCase()) {
            case 'in_progress':
              acc.inProgress++;
              break;
            case 'completed':
              acc.completed++;
              break;
            case 'not_started':
            default:
              acc.notStarted++;
              break;
          }
          return acc;
        }, {
          total: 0,
          inProgress: 0,
          completed: 0,
          notStarted: 0,
          ownedByUser: 0
        });
        setProjectStats(stats);
      } catch (err: any) {
        console.error("Error fetching project stats:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    
    fetchProjectStats();
  }, []);
  
  // Prepare data for recharts
  const chartData = [
    { name: 'Completed', value: projectStats.completed, color: '#3b82f6' },
    { name: 'In Progress', value: projectStats.inProgress, color: '#f97316' },
    { name: 'Not Started', value: projectStats.notStarted, color: '#e2e8f0' },
  ].filter(item => item.value > 0);
  
  if (loading) {
    return (
      <Card className="h-full dark:bg-black/10">
        <CardHeader>
          <CardTitle className="text-xl font-semibold dark:text-white">Projects Overview</CardTitle>
          <CardDescription className="mt-1">Overview of your ongoing projects</CardDescription>
          <ChevronRight className="h-5 w-5 text-gray-500 dark:text-gray-300" />
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center p-6 pt-0">
          {/* Loading message removed */}
        </CardContent>
      </Card>
    );
  }
  
  if (error) {
    return (
      <Card className="h-full dark:bg-black/10">
        <CardHeader className="flex justify-between items-start">
          <div>
            <CardTitle className="text-xl font-semibold dark:text-white">Projects Overview</CardTitle>
            <CardDescription className="mt-1">Overview of your ongoing projects</CardDescription>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="icon" className="h-8 w-8 rounded-full">
              <ArrowUpRight className="h-4 w-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col items-center p-6 pt-0">
          <div className="text-red-500 dark:text-red-400 mb-4">Error: {error}</div>
          <div className="text-sm text-gray-500 dark:text-gray-300">Failed to load project data</div>
        </CardContent>
      </Card>
    );
  }
  
  return (
    <Card className="h-full dark:bg-black/10">
      <CardHeader className="flex justify-between items-start">
        <div>
          <CardTitle className="text-xl font-semibold dark:text-white">Projects Overview</CardTitle>
          <CardDescription className="mt-1">Overview of your ongoing projects</CardDescription>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="icon" className="h-8 w-8 rounded-full">
            <ArrowUpRight className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col items-center p-6 pt-0">
        {projectStats.total > 0 ? (
          <>
                        <div className="relative flex items-center justify-center" style={{ width: "100%", height: 200 }}>
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={0}
                    dataKey="value"
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} className={`${entry.name === 'Not Started' ? 'dark:fill-gray-700' : entry.name === 'Completed' ? 'dark:fill-blue-500' : 'dark:fill-orange-500'}`} />
                    ))}
                  </Pie>
                  <text
                    x="50%"
                    y="50%"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    className="fill-gray-900 dark:fill-white"
                    style={{ fontSize: '42px', fontWeight: 'bold' }}
                  >
                    {projectStats.total}
                  </text>
                </PieChart>
              </ResponsiveContainer>
            </div>
            
            {/* Project status legend */}
            <div className="grid grid-cols-3 gap-4 w-full mt-4">
              <div className="flex flex-col items-center">
                <div className="flex items-center mb-1">
                  <div className="h-3 w-3 rounded-full bg-orange-500 mr-2"></div>
                  <span className="text-sm text-gray-600 dark:text-gray-300">In Progress:</span>
                </div>
                <span className="font-bold text-lg dark:text-white">{projectStats.inProgress}</span>
              </div>
              
              <div className="flex flex-col items-center">
                <div className="flex items-center mb-1">
                  <div className="h-3 w-3 rounded-full bg-blue-500 mr-2"></div>
                  <span className="text-sm text-gray-600 dark:text-gray-300">Completed:</span>
                </div>
                <span className="font-bold text-lg dark:text-white">{projectStats.completed}</span>
              </div>
              
              <div className="flex flex-col items-center">
                <div className="flex items-center mb-1">
                  <div className="h-3 w-3 rounded-full bg-gray-300 dark:bg-gray-600 mr-2"></div>
                  <span className="text-sm text-gray-600 dark:text-gray-300">Not Started:</span>
                </div>
                <span className="font-bold text-lg dark:text-white">{projectStats.notStarted}</span>
              </div>
            </div>
          </>
        ) : (
          <div className="w-full text-center py-12">
            <span className="text-gray-500 dark:text-gray-300 text-base font-medium">You don't have any projects yet.<br/>Create a new project to start collaborating!  </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ProjectsOverview;

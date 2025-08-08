import { useState } from "react";
import { cn } from "@/lib/utils";
import DashboardLayout from "./layout";

const Dashboard = () => {
  const [activeTab, setActiveTab] = useState<'today' | 'week' | 'month' | 'reports'>('today');

  return (
    <div className="h-full dark:bg-gray">
      <div className="container mx-auto">
        {/* Tabs */}
        <div className="flex justify-center mb-8">
          <div className="inline-flex bg-white dark:bg-gray-900 rounded-lg p-1 shadow">
            <TabButton
              active={activeTab === 'today'}
              onClick={() => setActiveTab('today')}
            >
              Today
            </TabButton>
            <TabButton
              active={activeTab === 'week'}
              onClick={() => setActiveTab('week')}
            >
              This Week
            </TabButton>
            <TabButton
              active={activeTab === 'month'}
              onClick={() => setActiveTab('month')}
            >
              This Month
            </TabButton>
            <TabButton
              active={activeTab === 'reports'}
              onClick={() => setActiveTab('reports')}
            >
              Reports
            </TabButton>
          </div>
        </div>

        {/* Dashboard Content */}
        <DashboardLayout />
      </div>
    </div>
  );
};

interface TabButtonProps {
  children: React.ReactNode;
  active: boolean;
  onClick: () => void;
}

const TabButton = ({ children, active, onClick }: TabButtonProps) => {
  return (
    <button
      className={cn(
        "px-6 py-2 text-sm font-medium rounded-md transition-colors",
        active 
          ? "bg-gray-900 text-white dark:bg-gray-700" 
          : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
      )}
      onClick={onClick}
    >
      {children}
    </button>
  );
};

export default Dashboard; 
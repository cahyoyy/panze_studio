import { Search } from "lucide-react";
import { useState, useEffect } from "react";
import TaskList from "./part/mytask";
import MySettings from "./part/mySettings";
import InvoiceOverview from "./part/invoiceOverview";
import ProjectsOverview from "./part/projectsOverview";
import { IncomeExpenseChart } from "./part/incomeVsExpense";

export default function DashboardLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);

  useEffect(() => {
    // Initialize from localStorage
    const savedState = localStorage.getItem("sidebar-collapsed");
    setSidebarCollapsed(savedState === null ? true : savedState === "true");

    // Listen for sidebar state changes
    const handleStorageChange = () => {
      const currentState = localStorage.getItem("sidebar-collapsed");
      setSidebarCollapsed(currentState === "true");
    };

    window.addEventListener("storage-sidebar-changed", handleStorageChange);

    return () => {
      window.removeEventListener("storage-sidebar-changed", handleStorageChange);
    };
  }, []);

  return (
    <div className={`transition-all duration-300 ${sidebarCollapsed ? 'pl-0' : 'pl-0 md:pl-4'}`}>
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6 gap-4">
        <div>
          <p className="text-lg text-gray-600 mb-1">
            Manage and track your projects
          </p>
          <h1 className="text-3xl md:text-4xl font-bold">Project Dashboard</h1>
        </div>
        <div className="relative w-full md:w-auto">
          <input
            type="text"
            placeholder="Search Task, Meeting, Projects..."
            className="w-full md:w-[350px] h-10 px-4 pl-10 rounded-full bg-white border-0 text-sm placeholder:text-gray-400 focus:ring-0"
          />
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            size={18}
          />
        </div>
      </div>

      <div className="flex h-full w-full items-center justify-center">
        <div className={`grid h-full w-full gap-4 rounded-lg 
                        grid-cols-1 
                        sm:grid-cols-2 
                        lg:grid-cols-4 
                        grid-rows-auto 
                        sm:grid-rows-2
                        ${sidebarCollapsed ? '' : 'xl:grid-cols-4 lg:grid-cols-3'}`}>
          
          {/* Salmon - TaskList */}
          <div className="col-span-1 row-span-1 sm:row-span-2 rounded-lg overflow-hidden shadow-md">
            <TaskList />
          </div>
          
          {/* Broccoli - ProjectsOverview */}
          <div className="col-span-1 row-span-1 rounded-lg overflow-hidden shadow-md">
            <ProjectsOverview />
          </div>
          
          {/* Tamago - IncomeExpenseChart */}
          <div className="col-span-1 row-span-1 rounded-lg overflow-hidden shadow-md">
            <IncomeExpenseChart />
          </div>
          
          {/* Pork - MySettings */}
          <div className="col-span-1 row-span-1 sm:row-span-2 rounded-lg overflow-hidden shadow-md">
            <MySettings />
          </div>
          
          {/* Edamame - InvoiceOverview */}
          <div className="col-span-1 sm:col-span-2 row-span-1 rounded-lg overflow-hidden shadow-md">
            <InvoiceOverview />
          </div>
        </div>
      </div>
    </div>
  );
}

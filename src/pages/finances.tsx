import { useState, useEffect } from "react";
import { supabase } from "@/supabaseClient";
import { useAuth } from "@/context/authContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Loader2, Edit2, Trash2, Plus, Search, AlertCircle, DollarSign, Calendar, User, Folder } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { useIsMobile } from "@/hooks/use-mobile";
import { Pagination, PaginationContent, PaginationItem, PaginationPrevious, PaginationNext, PaginationLink } from "@/components/ui/pagination";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// ...types and categories...

const incomeCategories = ["PROJECT", "SERVICE", "PRODUCT", "INTEREST", "OTHER"];
const expenseCategories = ["EQUIPMENT", "SOFTWARE", "TRAVEL", "OFFICE", "SALARY", "MARKETING", "OTHER"];

interface Income {
  id: number;
  project_id: number | null;
  amount: number;
  category: string;
  description: string;
  received_at: string;
  received_by: string | null;
}
interface Expense {
  id: number;
  project_id: number | null;
  amount: number;
  category: string;
  description: string;
  spent_at: string;
  spent_by: string | null;
}
interface Project { id: number; name: string; }
interface User { id: string; email: string; full_name: string | null; }

// Add unified type

type FinanceRow =
  | (Income & { type: "INCOME"; date: string; user_id: string | null })
  | (Expense & { type: "EXPENSE"; date: string; user_id: string | null });

export default function FinancesPage() {
  const { user } = useAuth();
  const isMobile = useIsMobile();
  // Income states
  const [income, setIncome] = useState<Income[]>([]);
  const [incomeDialogOpen, setIncomeDialogOpen] = useState(false);
  const [editIncome, setEditIncome] = useState<Income | null>(null);
  const [incomeForm, setIncomeForm] = useState({
    project_id: "",
    amount: "",
    category: "",
    description: "",
    received_at: "",
  });
  const [incomeIsSubmitting, setIncomeIsSubmitting] = useState(false);
  const [incomeSearch, setIncomeSearch] = useState("");
  const [incomeFilterProject, setIncomeFilterProject] = useState("all");
  const [incomeFilterCategory, setIncomeFilterCategory] = useState("all");
  const [incomeDeleteDialogOpen, setIncomeDeleteDialogOpen] = useState(false);
  const [incomeToDelete, setIncomeToDelete] = useState<Income | null>(null);
  // Expense states
  const [expense, setExpense] = useState<Expense[]>([]);
  const [expenseDialogOpen, setExpenseDialogOpen] = useState(false);
  const [editExpense, setEditExpense] = useState<Expense | null>(null);
  const [expenseForm, setExpenseForm] = useState({
    project_id: "",
    amount: "",
    category: "",
    description: "",
    spent_at: "",
  });
  const [expenseIsSubmitting, setExpenseIsSubmitting] = useState(false);
  const [expenseSearch, setExpenseSearch] = useState("");
  const [expenseFilterProject, setExpenseFilterProject] = useState("all");
  const [expenseFilterCategory, setExpenseFilterCategory] = useState("all");
  const [expenseDeleteDialogOpen, setExpenseDeleteDialogOpen] = useState(false);
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);
  // Shared
  const [projects, setProjects] = useState<Project[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"all" | "income" | "expense">("all");
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 6;
  const [search, setSearch] = useState("");
  const [filterProject, setFilterProject] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");

  useEffect(() => {
    fetchIncome();
    fetchExpense();
    fetchProjects();
    fetchUsers();
  }, []);

  // Fetchers
  const fetchIncome = async () => {
    setLoading(true);
    const { data, error } = await supabase.from("income").select("*").order("received_at", { ascending: false });
    if (!error) setIncome(data || []);
    setLoading(false);
  };
  const fetchExpense = async () => {
    setLoading(true);
    const { data, error } = await supabase.from("expense").select("*").order("spent_at", { ascending: false });
    if (!error) setExpense(data || []);
    setLoading(false);
  };
  const fetchProjects = async () => {
    const { data } = await supabase.from("projects").select("id, name");
    setProjects(data || []);
  };
  const fetchUsers = async () => {
    const { data } = await supabase.from("users").select("id, email, full_name");
    setUsers(data || []);
  };

  // Combine and sort data for unified table
  const allFinance: FinanceRow[] = [
    ...income.map(i => ({ ...i, type: 'INCOME' as const, date: i.received_at, user_id: i.received_by })),
    ...expense.map(e => ({ ...e, type: 'EXPENSE' as const, date: e.spent_at, user_id: e.spent_by })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  // Add button handlers
  const handleAddIncome = () => {
    setEditIncome(null);
    setIncomeDialogOpen(true);
  };
  const handleAddExpense = () => {
    setEditExpense(null);
    setExpenseDialogOpen(true);
  };

  // Filtered data logic
  let filteredRows: FinanceRow[] = [];
  if (tab === "all") {
    filteredRows = allFinance;
  } else if (tab === "income") {
    filteredRows = allFinance.filter(row => row.type === "INCOME");
  } else {
    filteredRows = allFinance.filter(row => row.type === "EXPENSE");
  }
  filteredRows = filteredRows.filter(row => {
    const matchesSearch = search === "" || row.description.toLowerCase().includes(search.toLowerCase());
    const matchesProject = filterProject === "all" || (row.project_id && row.project_id.toString() === filterProject);
    const matchesCategory = filterCategory === "all" || row.category === filterCategory;
    return matchesSearch && matchesProject && matchesCategory;
  });
  const totalPages = Math.ceil(filteredRows.length / PAGE_SIZE) || 1;
  const pagedRows = filteredRows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Reset page when tab changes or data changes
  useEffect(() => { setPage(1); }, [tab, income, expense]);

  // Income handlers
  const resetIncomeForm = () => {
    setIncomeForm({ project_id: "", amount: "", category: "", description: "", received_at: "" });
    setEditIncome(null);
  };
  const handleOpenIncomeDialog = (income?: Income) => {
    if (income) {
      setEditIncome(income);
      setIncomeForm({
        project_id: income.project_id ? income.project_id.toString() : "",
        amount: income.amount.toString(),
        category: income.category,
        description: income.description,
        received_at: income.received_at ? income.received_at.slice(0, 16) : "",
      });
    } else {
      resetIncomeForm();
    }
    setIncomeDialogOpen(true);
  };
  const handleSubmitIncome = async () => {
    setIncomeIsSubmitting(true);
    if (!incomeForm.amount || !incomeForm.category || !incomeForm.received_at) {
      toast.error("Please fill all required fields");
      setIncomeIsSubmitting(false);
      return;
    }
    if (!user?.id) {
      toast.error("User not authenticated");
      setIncomeIsSubmitting(false);
      return;
    }
    if (editIncome) {
      // Update
      const { error } = await supabase.from("income").update({
        project_id: incomeForm.project_id ? Number(incomeForm.project_id) : null,
        amount: Number(incomeForm.amount),
        category: incomeForm.category,
        description: incomeForm.description,
        received_at: incomeForm.received_at,
      }).eq("id", editIncome.id);
      if (!error) {
        toast.success("Income updated");
        fetchIncome();
        setIncomeDialogOpen(false);
      } else {
        toast.error(error.message);
      }
    } else {
      // Create
      const { error } = await supabase.from("income").insert({
        project_id: incomeForm.project_id ? Number(incomeForm.project_id) : null,
        amount: Number(incomeForm.amount),
        category: incomeForm.category,
        description: incomeForm.description,
        received_at: incomeForm.received_at,
        received_by: user.id,
      });
      if (!error) {
        toast.success("Income created");
        fetchIncome();
        setIncomeDialogOpen(false);
      } else {
        toast.error(error.message);
      }
    }
    setIncomeIsSubmitting(false);
  };
  const handleDeleteIncome = async () => {
    if (!incomeToDelete) return;
    const { error } = await supabase.from("income").delete().eq("id", incomeToDelete.id);
    if (!error) {
      toast.success("Income deleted");
      fetchIncome();
      setIncomeDeleteDialogOpen(false);
      setIncomeToDelete(null);
    } else {
      toast.error(error.message);
    }
  };

  // Expense handlers
  const resetExpenseForm = () => {
    setExpenseForm({ project_id: "", amount: "", category: "", description: "", spent_at: "" });
    setEditExpense(null);
  };
  const handleOpenExpenseDialog = (expense?: Expense) => {
    if (expense) {
      setEditExpense(expense);
      setExpenseForm({
        project_id: expense.project_id ? expense.project_id.toString() : "",
        amount: expense.amount.toString(),
        category: expense.category,
        description: expense.description,
        spent_at: expense.spent_at ? expense.spent_at.slice(0, 16) : "",
      });
    } else {
      resetExpenseForm();
    }
    setExpenseDialogOpen(true);
  };
  const handleSubmitExpense = async () => {
    setExpenseIsSubmitting(true);
    if (!expenseForm.amount || !expenseForm.category || !expenseForm.spent_at) {
      toast.error("Please fill all required fields");
      setExpenseIsSubmitting(false);
      return;
    }
    if (!user?.id) {
      toast.error("User not authenticated");
      setExpenseIsSubmitting(false);
      return;
    }
    if (editExpense) {
      // Update
      const { error } = await supabase.from("expense").update({
        project_id: expenseForm.project_id ? Number(expenseForm.project_id) : null,
        amount: Number(expenseForm.amount),
        category: expenseForm.category,
        description: expenseForm.description,
        spent_at: expenseForm.spent_at,
      }).eq("id", editExpense.id);
      if (!error) {
        toast.success("Expense updated");
        fetchExpense();
        setExpenseDialogOpen(false);
      } else {
        toast.error(error.message);
      }
    } else {
      // Create
      const { error } = await supabase.from("expense").insert({
        project_id: expenseForm.project_id ? Number(expenseForm.project_id) : null,
        amount: Number(expenseForm.amount),
        category: expenseForm.category,
        description: expenseForm.description,
        spent_at: expenseForm.spent_at,
        spent_by: user.id,
      });
      if (!error) {
        toast.success("Expense created");
        fetchExpense();
        setExpenseDialogOpen(false);
      } else {
        toast.error(error.message);
      }
    }
    setExpenseIsSubmitting(false);
  };
  const handleDeleteExpense = async () => {
    if (!expenseToDelete) return;
    const { error } = await supabase.from("expense").delete().eq("id", expenseToDelete.id);
    if (!error) {
      toast.success("Expense deleted");
      fetchExpense();
      setExpenseDeleteDialogOpen(false);
      setExpenseToDelete(null);
    } else {
      toast.error(error.message);
    }
  };

  return (
    <div className={isMobile ? "w-full px-0 py-4" : "container px-4 py-8"}>
      <Tabs value={tab} onValueChange={v => setTab(v as any)} className="w-full">
        <TabsList className="mb-6">
          <TabsTrigger value="all">All Finance</TabsTrigger>
          <TabsTrigger value="income">Income</TabsTrigger>
          <TabsTrigger value="expense">Expense</TabsTrigger>
        </TabsList>
        <TabsContent value={tab} forceMount>
          <Card className="mb-6 dark:bg-black/10 rounded-xl">
            <CardContent className={isMobile ? "p-2 w-full" : "p-4"}>
              {/* Search/Add/Filter Row */}
              <div className={isMobile ? "flex flex-col gap-2 mb-4 w-full" : "flex flex-col md:flex-row md:items-end gap-4 mb-6"}>
                <div className={isMobile ? "flex flex-col gap-2 w-full" : "flex-1 flex gap-2"}>
                  <Input
                    placeholder="Search description..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className={isMobile ? "w-full" : "w-full md:w-64"}
                  />
                  <Select value={filterProject} onValueChange={setFilterProject}>
                    <SelectTrigger className={isMobile ? "w-full" : "w-32"}>
                      <SelectValue placeholder="All Projects" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Projects</SelectItem>
                      {projects.map((project) => (
                        <SelectItem key={project.id} value={project.id.toString()}>{project.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={filterCategory} onValueChange={setFilterCategory}>
                    <SelectTrigger className={isMobile ? "w-full" : "w-32"}>
                      <SelectValue placeholder="All Categories" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Categories</SelectItem>
                      {(tab === "income"
                        ? incomeCategories
                        : tab === "expense"
                        ? expenseCategories
                        : Array.from(new Set([...incomeCategories, ...expenseCategories]))
                      ).map(cat => (
                        <SelectItem key={cat} value={cat}>{cat.charAt(0) + cat.slice(1).toLowerCase()}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className={isMobile ? "flex flex-col gap-2 w-full" : "flex gap-2 items-center"}>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button>
                        <Plus className="mr-2 h-4 w-4" /> Add Finance
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuItem onClick={handleAddIncome}>Add Income</DropdownMenuItem>
                      <DropdownMenuItem onClick={handleAddExpense}>Add Expense</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
              {loading ? (
                <div className="flex justify-center items-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
                </div>
              ) : pagedRows.length === 0 ? (
                <div className="text-center py-12">
                  <AlertCircle className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-4 text-lg font-medium">No finance records</h3>
                  <p className="mt-2 text-gray-500">No data found for this tab.</p>
                </div>
              ) : (
                <>
                  {!isMobile ? (
                    <div className="rounded-md border overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Type</TableHead>
                            <TableHead>Description</TableHead>
                            <TableHead>Project</TableHead>
                            <TableHead>Category</TableHead>
                            <TableHead>Amount</TableHead>
                            <TableHead>Date</TableHead>
                            <TableHead>User</TableHead>
                            <TableHead>Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {pagedRows.map(row => (
                            <TableRow key={row.type + row.id}>
                              <TableCell>
                                {row.type === "INCOME" ? (
                                  <Badge className="bg-green-500 text-white dark:bg-green-600 dark:text-white">Income</Badge>
                                ) : (
                                  <Badge variant="destructive">Expense</Badge>
                                )}
                              </TableCell>
                              <TableCell>{row.description}</TableCell>
                              <TableCell>{projects.find(p => p.id === row.project_id)?.name || '-'}</TableCell>
                              <TableCell>{row.category.charAt(0) + row.category.slice(1).toLowerCase()}</TableCell>
                              <TableCell className="font-bold">{row.amount.toLocaleString()}</TableCell>
                              <TableCell>{format(new Date(row.date), "PPP p")}</TableCell>
                              <TableCell>{users.find(u => u.id === row.user_id)?.full_name || users.find(u => u.id === row.user_id)?.email || '-'}</TableCell>
                              <TableCell className="flex gap-2">
                                {row.type === "INCOME" ? (
                                  <>
                                    <Button size="sm" variant="outline" onClick={() => handleOpenIncomeDialog(row as Income)}><Edit2 className="h-4 w-4" /></Button>
                                    <Button size="sm" variant="destructive" onClick={() => { setIncomeToDelete(row as Income); setIncomeDeleteDialogOpen(true); }}><Trash2 className="h-4 w-4" /></Button>
                                  </>
                                ) : (
                                  <>
                                    <Button size="sm" variant="outline" onClick={() => handleOpenExpenseDialog(row as Expense)}><Edit2 className="h-4 w-4" /></Button>
                                    <Button size="sm" variant="destructive" onClick={() => { setExpenseToDelete(row as Expense); setExpenseDeleteDialogOpen(true); }}><Trash2 className="h-4 w-4" /></Button>
                                  </>
                                )}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-4">
                      {pagedRows.map(row => (
                        <Card key={row.type + row.id} className="border p-4 rounded-xl shadow-md">
                          <div className="flex justify-between items-center mb-2">
                            <div className="font-semibold text-lg">{row.description}</div>
                            <Badge variant="outline" className="text-xs px-2 py-1">
                              {projects.find(p => p.id === row.project_id)?.name || 'No Project'}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-2 mb-2">
                            <Badge className={
                              row.type === "INCOME"
                                ? "bg-green-500 text-white dark:bg-green-600 dark:text-white text-xs px-2 py-1"
                                : "bg-red-500 text-white dark:bg-red-600 dark:text-white text-xs px-2 py-1"
                            }>
                              {row.type.charAt(0) + row.type.slice(1).toLowerCase()}
                            </Badge>
                            <Badge variant="secondary" className="text-xs px-2 py-1">
                              {row.category.charAt(0) + row.category.slice(1).toLowerCase()}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-2xl font-bold">${row.amount.toLocaleString()}</span>
                          </div>
                          <div className="flex flex-col gap-1 text-sm text-gray-500 mb-2">
                            <div className="flex items-center gap-1 dark:text-white">
                              <Calendar className="h-4 w-4" />
                              {format(new Date(row.date), "PPP p")}
                            </div>
                            <div className="flex items-center gap-1 dark:text-white">
                              <User className="h-4 w-4" />
                              {users.find(u => u.id === row.user_id)?.full_name || users.find(u => u.id === row.user_id)?.email || '-'}
                            </div>
                          </div>
                          <div className="border-t pt-2 mt-2 flex gap-2 justify-end">
                            {row.type === "INCOME" ? (
                              <>
                                <Button size="icon" variant="outline" aria-label="Edit income" onClick={() => handleOpenIncomeDialog(row as Income)}>
                                  <Edit2 className="h-4 w-4" />
                                </Button>
                                <Button size="icon" variant="destructive" aria-label="Delete income" onClick={() => { setIncomeToDelete(row as Income); setIncomeDeleteDialogOpen(true); }}>
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </>
                            ) : (
                              <>
                                <Button size="icon" variant="outline" aria-label="Edit expense" onClick={() => handleOpenExpenseDialog(row as Expense)}>
                                  <Edit2 className="h-4 w-4" />
                                </Button>
                                <Button size="icon" variant="destructive" aria-label="Delete expense" onClick={() => { setExpenseToDelete(row as Expense); setExpenseDeleteDialogOpen(true); }}>
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </>
                            )}
                          </div>
                        </Card>
                      ))}
                    </div>
                  )}
                  {/* Pagination controls */}
                  <div className="flex justify-between items-center mt-6">
                    <div className="text-sm text-gray-500 dark:text-white">Page {page} of {totalPages}</div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
                      {[...Array(totalPages)].map((_, idx) => (
                        <PaginationLink key={idx} isActive={page === idx + 1} onClick={() => setPage(idx + 1)}>{idx + 1}</PaginationLink>
                      ))}
                      <Button size="sm" variant="outline" disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</Button>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
          {/* ...dialogs... */}
        </TabsContent>
      </Tabs>
      {/* Income Dialogs */}
      <Dialog open={incomeDialogOpen} onOpenChange={setIncomeDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{editIncome ? "Edit Income" : "Add Income"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div>
              <Label htmlFor="project">Project</Label>
              <Select
                value={incomeForm.project_id}
                onValueChange={v => setIncomeForm(f => ({ ...f, project_id: v }))}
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
              <Label htmlFor="category">Category</Label>
              <Select
                value={incomeForm.category}
                onValueChange={v => setIncomeForm(f => ({ ...f, category: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {incomeCategories.map(cat => (
                    <SelectItem key={cat} value={cat}>{cat.charAt(0) + cat.slice(1).toLowerCase()}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="amount">Amount</Label>
              <Input
                id="amount"
                type="number"
                value={incomeForm.amount}
                onChange={e => setIncomeForm(f => ({ ...f, amount: e.target.value }))}
                placeholder="Amount"
              />
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                value={incomeForm.description}
                onChange={e => setIncomeForm(f => ({ ...f, description: e.target.value }))}
                placeholder="Description"
              />
            </div>
            <div>
              <Label htmlFor="received_at">Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !incomeForm.received_at && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {incomeForm.received_at
                      ? format(new Date(incomeForm.received_at), "PPP")
                      : "Select date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <CalendarComponent
                    mode="single"
                    selected={incomeForm.received_at ? new Date(incomeForm.received_at) : undefined}
                    onSelect={(date) =>
                      setIncomeForm(f => ({
                        ...f,
                        received_at: date ? date.toISOString().slice(0, 16) : ""
                      }))
                    }
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIncomeDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSubmitIncome} disabled={incomeIsSubmitting}>
              {incomeIsSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {editIncome ? "Save Changes" : "Add Income"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <AlertDialog open={incomeDeleteDialogOpen} onOpenChange={setIncomeDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Income</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this income record? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteIncome}
              className="bg-red-600 text-white dark:text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Expense Dialogs */}
      <Dialog open={expenseDialogOpen} onOpenChange={setExpenseDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{editExpense ? "Edit Expense" : "Add Expense"}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div>
              <Label htmlFor="project-expense">Project</Label>
              <Select
                value={expenseForm.project_id}
                onValueChange={v => setExpenseForm(f => ({ ...f, project_id: v }))}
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
              <Label htmlFor="category-expense">Category</Label>
              <Select
                value={expenseForm.category}
                onValueChange={v => setExpenseForm(f => ({ ...f, category: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {expenseCategories.map(cat => (
                    <SelectItem key={cat} value={cat}>{cat.charAt(0) + cat.slice(1).toLowerCase()}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="amount-expense">Amount</Label>
              <Input
                id="amount-expense"
                type="number"
                value={expenseForm.amount}
                onChange={e => setExpenseForm(f => ({ ...f, amount: e.target.value }))}
                placeholder="Amount"
              />
            </div>
            <div>
              <Label htmlFor="description-expense">Description</Label>
              <Input
                id="description-expense"
                value={expenseForm.description}
                onChange={e => setExpenseForm(f => ({ ...f, description: e.target.value }))}
                placeholder="Description"
              />
            </div>
            <div>
              <Label htmlFor="spent_at">Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !expenseForm.spent_at && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {expenseForm.spent_at
                      ? format(new Date(expenseForm.spent_at), "PPP")
                      : "Select date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <CalendarComponent
                    mode="single"
                    selected={expenseForm.spent_at ? new Date(expenseForm.spent_at) : undefined}
                    onSelect={(date) =>
                      setExpenseForm(f => ({
                        ...f,
                        spent_at: date ? date.toISOString().slice(0, 16) : ""
                      }))
                    }
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setExpenseDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSubmitExpense} disabled={expenseIsSubmitting}>
              {expenseIsSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {editExpense ? "Save Changes" : "Add Expense"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <AlertDialog open={expenseDeleteDialogOpen} onOpenChange={setExpenseDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Expense</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this expense record? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteExpense}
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

import React, { useState, useEffect } from 'react';
import { useIsMobile } from '@/hooks/use-mobile';
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from '@/components/ui/card';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/supabaseClient';
import { 
  Edit, 
  Trash2, 
  Plus, 
  Search,
  RefreshCcw,
  FileDown,
  Calendar,
  CreditCard,
  Check,
  X,
  AlertTriangle,
  FileText
} from 'lucide-react';

// Define types
interface Invoice {
  id: number;
  invoice_number: string;
  client_id: string;
  issue_date: string;
  due_date: string;
  total_amount: number;
  status: string;
  notes?: string;
}

interface FormData {
  invoice_number: string;
  client_id: string;
  issue_date: string;
  due_date: string;
  total_amount: number;
  status: string;
  notes?: string;
}

const InvoicePage: React.FC = () => {
  const isMobile = useIsMobile();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [formData, setFormData] = useState<FormData>({
    invoice_number: '',
    client_id: '',
    issue_date: '',
    due_date: '',
    total_amount: 0,
    status: 'DRAFT',
    notes: '',
  });
  const [isEditing, setIsEditing] = useState(false);
  const [currentId, setCurrentId] = useState<number | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);

  // Status options with colors
  const statusOptions = [
    { value: 'DRAFT', label: 'Draft', color: 'bg-yellow-500' },
    { value: 'NOT PAID', label: 'Not Paid', color: 'bg-red-500' },
    { value: 'PARTIALLY PAID', label: 'Partially Paid', color: 'bg-blue-500' },
    { value: 'FULLY PAID', label: 'Fully Paid', color: 'bg-green-500' },
    { value: 'OVERDUE', label: 'Overdue', color: 'bg-gradient-to-r from-purple-600 to-pink-600' },
  ];

  // Function to get status badge
  const getStatusBadge = (status: string) => {
    const statusOption = statusOptions.find(opt => opt.value === status);
    if (!statusOption) return <span className="px-2 py-1 text-xs rounded-full bg-gray-300">Unknown</span>;
    
    return (
      <span className={`px-2 py-1 text-xs text-white rounded-full ${statusOption.color}`}>
        {statusOption.label}
      </span>
    );
  };

  // Fetch invoices
  const fetchInvoices = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const { data, error } = await supabase
        .from('invoices')
        .select('*')
        .order('issue_date', { ascending: false });
      
      if (error) {
        throw error;
      }
      
      console.log('Fetched invoices:', data);
      setInvoices(data || []);
    } catch (error) {
      console.error('Error fetching invoices:', error);
      setError(`Failed to fetch invoices: ${(error as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
  }, []);

  // Handle form input changes
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'total_amount' ? parseFloat(value) || 0 : value,
    }));
  };

  // Create or update invoice
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      setLoading(true);
      
      if (isEditing && currentId) {
        // Update existing invoice
        const { error } = await supabase
          .from('invoices')
          .update(formData)
          .eq('id', currentId);
          
        if (error) throw error;
      } else {
        // Create new invoice
        const { error } = await supabase
          .from('invoices')
          .insert([formData]);
          
        if (error) throw error;
      }
      
      // Reset form and refetch data
      setFormData({
        invoice_number: '',
        client_id: '',
        issue_date: '',
        due_date: '',
        total_amount: 0,
        status: 'DRAFT',
        notes: '',
      });
      setIsEditing(false);
      setCurrentId(null);
      setDialogOpen(false);
      await fetchInvoices();
    } catch (error) {
      console.error('Error saving invoice:', error);
      setError(`Failed to save invoice: ${(error as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  // Edit invoice
  const handleEdit = (invoice: Invoice) => {
    setFormData({
      invoice_number: invoice.invoice_number,
      client_id: invoice.client_id,
      issue_date: invoice.issue_date,
      due_date: invoice.due_date,
      total_amount: invoice.total_amount,
      status: invoice.status,
      notes: invoice.notes || '',
    });
    setIsEditing(true);
    setCurrentId(invoice.id);
    setDialogOpen(true);
  };

  // Delete invoice
  const handleDelete = async (id: number) => {
    if (!confirm('Are you sure you want to delete this invoice?')) return;
    
    try {
      setLoading(true);
      
      const { error } = await supabase
        .from('invoices')
        .delete()
        .eq('id', id);
        
      if (error) throw error;
      
      await fetchInvoices();
    } catch (error) {
      console.error('Error deleting invoice:', error);
      setError(`Failed to delete invoice: ${(error as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  // Filter invoices based on search query
  const filteredInvoices = invoices.filter(invoice => 
    invoice.invoice_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
    String(invoice.total_amount).includes(searchQuery) ||
    invoice.status.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Reset form for new invoice
  const handleAddNew = () => {
    setFormData({
      invoice_number: '',
      client_id: '',
      issue_date: '',
      due_date: '',
      total_amount: 0,
      status: 'DRAFT',
      notes: '',
    });
    setIsEditing(false);
    setCurrentId(null);
    setDialogOpen(true);
  };

  return (
    <div className="container mx-auto py-8 px-4 md:px-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Invoices</h1>
          <p className="text-muted-foreground">Manage your customer invoices</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3 mt-4 md:mt-0 w-full md:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search invoices..."
              className="pl-8 w-full"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              size="icon" 
              onClick={fetchInvoices}
              disabled={loading}
              title="Refresh"
            >
              <RefreshCcw className="h-4 w-4" />
            </Button>
            
            <Button
              onClick={handleAddNew}
              className="whitespace-nowrap"
            >
              <Plus className="h-4 w-4 mr-2" /> New Invoice
            </Button>
          </div>
        </div>
      </div>
      
      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4 flex items-center">
          <AlertTriangle className="h-5 w-5 mr-2" />
          <span>{error}</span>
          <Button 
            variant="ghost" 
            size="sm" 
            className="ml-auto" 
            onClick={() => setError(null)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}
      
      {loading && invoices.length === 0 ? (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      ) : (
        <>
          {filteredInvoices.length === 0 ? (
            <div className="text-center py-12 border rounded-lg">
              <FileText className="mx-auto h-12 w-12 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-medium">No invoices found</h3>
              <p className="text-muted-foreground mt-2">
                {searchQuery ? 'Try adjusting your search term' : 'Get started by creating a new invoice'}
              </p>
              {!searchQuery && (
                <Button onClick={handleAddNew} className="mt-4">
                  <Plus className="h-4 w-4 mr-2" /> New Invoice
                </Button>
              )}
            </div>
          ) : (
            <>
              {/* Desktop Table View */}
              {!isMobile && (
                <div className="rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Invoice #</TableHead>
                        <TableHead>Issue Date</TableHead>
                        <TableHead>Due Date</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredInvoices.map((invoice) => (
                        <TableRow key={invoice.id}>
                          <TableCell className="font-medium">{invoice.invoice_number}</TableCell>
                          <TableCell>{new Date(invoice.issue_date).toLocaleDateString()}</TableCell>
                          <TableCell>{new Date(invoice.due_date).toLocaleDateString()}</TableCell>
                          <TableCell>{formatCurrency(invoice.total_amount)}</TableCell>
                          <TableCell>{getStatusBadge(invoice.status)}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button 
                                variant="outline" 
                                size="icon" 
                                onClick={() => handleEdit(invoice)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button 
                                variant="outline" 
                                size="icon"
                                className="text-red-500 border-red-200 hover:text-red-600 hover:bg-red-50"
                                onClick={() => handleDelete(invoice.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
              
              {/* Mobile Card View */}
              {isMobile && (
                <div className="space-y-4">
                  {filteredInvoices.map((invoice) => (
                    <Card key={invoice.id}>
                      <CardHeader className="pb-2">
                        <div className="flex justify-between items-center">
                          <CardTitle>{invoice.invoice_number}</CardTitle>
                          {getStatusBadge(invoice.status)}
                        </div>
                        <CardDescription>Client ID: {invoice.client_id}</CardDescription>
                      </CardHeader>
                      <CardContent className="pb-2">
                        <div className="space-y-3">
                          <div className="flex items-center">
                            <Calendar className="h-4 w-4 mr-2 opacity-70" />
                            <div className="grid grid-cols-2 w-full">
                              <span className="text-sm">Issue Date:</span>
                              <span className="text-sm font-medium">
                                {new Date(invoice.issue_date).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center">
                            <Calendar className="h-4 w-4 mr-2 opacity-70" />
                            <div className="grid grid-cols-2 w-full">
                              <span className="text-sm">Due Date:</span>
                              <span className="text-sm font-medium">
                                {new Date(invoice.due_date).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center">
                            <CreditCard className="h-4 w-4 mr-2 opacity-70" />
                            <div className="grid grid-cols-2 w-full">
                              <span className="text-sm">Amount:</span>
                              <span className="text-sm font-medium">
                                {formatCurrency(invoice.total_amount)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                      <CardFooter className="flex justify-between pt-2">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={() => handleEdit(invoice)}
                        >
                          <Edit className="h-3.5 w-3.5 mr-1.5" /> Edit
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          className="text-red-500 border-red-200"
                          onClick={() => handleDelete(invoice.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5 mr-1.5" /> Delete
                        </Button>
                      </CardFooter>
                    </Card>
                  ))}
                </div>
              )}
            </>
          )}
        </>
      )}
      
      {/* Invoice Form Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{isEditing ? 'Edit Invoice' : 'Create New Invoice'}</DialogTitle>
            <DialogDescription>
              {isEditing 
                ? 'Update the invoice details below'
                : 'Fill in the information for the new invoice'
              }
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="invoice_number">Invoice Number</Label>
                <Input
                  id="invoice_number"
                  name="invoice_number"
                  placeholder="INV-001"
                  value={formData.invoice_number}
                  onChange={handleInputChange}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="client_id">Client ID</Label>
                <Input
                  id="client_id"
                  name="client_id"
                  placeholder="Client ID"
                  value={formData.client_id}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="issue_date">Issue Date</Label>
                <Input
                  id="issue_date"
                  name="issue_date"
                  type="date"
                  value={formData.issue_date}
                  onChange={handleInputChange}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="due_date">Due Date</Label>
                <Input
                  id="due_date"
                  name="due_date"
                  type="date"
                  value={formData.due_date}
                  onChange={handleInputChange}
                  required
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="total_amount">Total Amount</Label>
                <Input
                  id="total_amount"
                  name="total_amount"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={formData.total_amount || ''}
                  onChange={handleInputChange}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="status">Status</Label>
                <select
                  id="status"
                  name="status"
                  value={formData.status}
                  onChange={handleInputChange}
                  required
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  {statusOptions.map(option => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Input
                id="notes"
                name="notes"
                placeholder="Additional notes..."
                value={formData.notes || ''}
                onChange={handleInputChange}
              />
            </div>
            
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? (
                  <>
                    <span className="animate-spin mr-2">⌛</span>
                    Saving...
                  </>
                ) : (
                  <>
                    {isEditing ? 'Update' : 'Create'} Invoice
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default InvoicePage;

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { fetchFromSupabase } from "@/config/api";
import { supabase } from "@/supabaseClient";

// Define types for our data
interface Invoice {
  id: string;
  status: string;
  total_amount: number;
  client_id?: string;
  invoice_number?: string;
  issue_date?: string;
  due_date?: string;
}

interface InvoiceGroup {
  status: string;
  count: number;
  amount: number;
  percentage: number;
  color: string;
}

type StatusGroupsType = {
  [key: string]: Invoice[];
}

const InvoiceOverview = () => {
  const [invoiceData, setInvoiceData] = useState<InvoiceGroup[]>([
    {
      status: "Overdue",
      count: 0,
      amount: 0,
      percentage: 0,
      color: "bg-gradient-to-r from-purple-600 to-pink-600"
    },
    {
      status: "Not Paid",
      count: 0,
      amount: 0,
      percentage: 0,
      color: "bg-red-500"
    },
    {
      status: "Partially Paid",
      count: 0,
      amount: 0,
      percentage: 0,
      color: "bg-blue-500"
    },
    {
      status: "Fully Paid",
      count: 0,
      amount: 0,
      percentage: 0,
      color: "bg-green-500"
    },
    {
      status: "Draft",
      count: 0,
      amount: 0,
      percentage: 0,
      color: "bg-yellow-500"
    }
  ]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rawData, setRawData] = useState<any[]>([]);
  
  useEffect(() => {
    async function fetchInvoiceData() {
      try {
        setLoading(true);
        setError(null);
        
        // Try direct Supabase query for debugging
        const { data, error } = await supabase
          .from('invoices')
          .select('*');
        
        if (error) {
          console.error("Supabase error:", error);
          setError(`Supabase error: ${error.message}`);
          setLoading(false);
          return;
        }
        
        console.log('Raw data from direct Supabase query:', data);
        setRawData(data || []);
        
        if (!data || data.length === 0) {
          console.log('No invoices found or empty array returned');
          setError('No invoice data found');
          setLoading(false);
          return;
        }
        
        // Group invoices by status
        const statusGroups: StatusGroupsType = {
          "Overdue": [],
          "Not Paid": [],
          "Partially Paid": [],
          "Fully Paid": [],
          "Draft": []
        };
        
        // Map the exact status values from the database with case-insensitive comparison
        data.forEach(invoice => {
          const status = String(invoice.status || '').toUpperCase();
          console.log(`Processing invoice ID: ${invoice.id}, status: ${status}, amount: ${invoice.total_amount}`);
          
          if (status === 'OVERDUE') {
            statusGroups["Overdue"].push(invoice as Invoice);
          } else if (status === 'NOT PAID') {
            statusGroups["Not Paid"].push(invoice as Invoice);
          } else if (status === 'PARTIALLY PAID') {
            statusGroups["Partially Paid"].push(invoice as Invoice);
          } else if (status === 'FULLY PAID') {
            statusGroups["Fully Paid"].push(invoice as Invoice);
          } else if (status === 'DRAFT') {
            statusGroups["Draft"].push(invoice as Invoice);
          } else {
            console.log(`Unhandled invoice status: ${status}`);
          }
        });
        
        console.log('Status groups after processing:', statusGroups);
        
        // Calculate totals for each status
        const totalAmount = data.reduce((sum: number, invoice) => {
          const amount = invoice.total_amount ? parseFloat(String(invoice.total_amount)) : 0;
          console.log(`Invoice ${invoice.id} amount: ${amount}`);
          return sum + amount;
        }, 0);
        
        console.log(`Total amount of all invoices: ${totalAmount}`);
        
        const updatedData = Object.keys(statusGroups).map(status => {
          const invoicesInGroup = statusGroups[status];
          const amount = invoicesInGroup.reduce((sum: number, invoice: Invoice) => {
            const amt = invoice.total_amount ? parseFloat(String(invoice.total_amount)) : 0;
            return sum + amt;
          }, 0);
          const percentage = totalAmount > 0 ? (amount / totalAmount) * 100 : 0;
          
          let color;
          switch (status) {
            case "Overdue":
              color = "bg-gradient-to-r from-purple-600 to-pink-600";
              break;
            case "Not Paid":
              color = "bg-red-500";
              break;
            case "Partially Paid":
              color = "bg-blue-500";
              break;
            case "Fully Paid":
              color = "bg-green-500";
              break;
            case "Draft":
              color = "bg-yellow-500";
              break;
            default:
              color = "bg-gray-500";
          }
          
          return {
            status,
            count: invoicesInGroup.length,
            amount,
            percentage,
            color
          };
        });
        
        console.log('Final updated invoice data:', updatedData);
        setInvoiceData(updatedData);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching invoice data:", error);
        setError(`Error fetching data: ${(error as Error).message}`);
        setLoading(false);
      }
    }
    
    fetchInvoiceData();
  }, []);

  return (
    <Card className="h-full dark:bg-black/10">
      <CardHeader className="flex justify-between items-start">
        <div>
          <CardTitle className="text-xl font-semibold dark:text-white">Invoice Overview</CardTitle>
          <CardDescription className="mt-1">Summary of your invoice status</CardDescription>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="icon" className="h-8 w-8 rounded-full">
            <Settings2 className="h-4 w-4 text-gray-500 dark:text-gray-300" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-6">
        {loading ? (
          <div className="space-y-6">
            <p className="text-center text-sm text-gray-500">Loading invoice data...</p>
          </div>
        ) : error ? (
          <div className="space-y-6">
            <p className="text-center text-sm text-red-500">{error}</p>
            {rawData.length > 0 && (
              <div>
                <p className="text-sm font-medium mb-2">Debug Info - Raw Data:</p>
                <pre className="text-xs overflow-auto max-h-40 p-2 bg-gray-100 dark:bg-black/20 rounded">
                  {JSON.stringify(rawData.slice(0, 2), null, 2)}
                </pre>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {invoiceData.map((invoice, index) => (
              <div key={index}>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-medium text-gray-800 dark:text-white">{invoice.status}</h3>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-600 dark:text-gray-300">{invoice.count}</span>
                    <span className="text-sm text-gray-400 dark:text-gray-500">|</span>
                    <span className="font-semibold dark:text-white">USD {invoice.amount.toLocaleString()}$</span>
                  </div>
                </div>
                
                <div className="w-full h-2 bg-gray-100 dark:bg-black/20 rounded-full">
                  <div 
                    className={`h-full ${invoice.color} rounded-full`}
                    style={{ width: `${invoice.percentage}%` }}
                  />
                </div>
              </div>
            ))}

            {/* Debug data section */}
            {rawData.length > 0 && invoiceData.every(d => d.count === 0) && (
              <div className="mt-6 pt-4 border-t">
                <p className="text-sm font-medium mb-2">Debug Info - Status Distribution:</p>
                <pre className="text-xs overflow-auto max-h-40 p-2 bg-gray-100 dark:bg-black/20 rounded">
                  {JSON.stringify(rawData.reduce((acc: any, inv) => {
                    acc[inv.status] = (acc[inv.status] || 0) + 1;
                    return acc;
                  }, {}), null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default InvoiceOverview;

"use client"

import { useState, useEffect } from "react"
import { ArrowUpRight, Settings2 } from "lucide-react"
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from "recharts"
import { supabase } from "@/supabaseClient"

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import { Button } from "@/components/ui/button"

// Data type for chart
type FinancialData = {
  month: string
  income: number
  expense: number
}

export function IncomeExpenseChart() {
  const [chartData, setChartData] = useState<FinancialData[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [totalIncome, setTotalIncome] = useState(0)
  const [totalExpense, setTotalExpense] = useState(0)
  const [incomeChange, setIncomeChange] = useState("0%")
  const [expenseChange, setExpenseChange] = useState("0%")

  useEffect(() => {
    const fetchFinancialData = async () => {
      setIsLoading(true)
      try {
        // Fetch all income with project_id
        const { data: incomeData, error: incomeError } = await supabase
          .from("income")
          .select("amount, received_at, project_id")
        
        // Fetch all expense with project_id
        const { data: expenseData, error: expenseError } = await supabase
          .from("expense")
          .select("amount, spent_at, project_id")

        if (incomeError || expenseError) throw incomeError || expenseError

        // Process the data to group by month
        const monthlyData = processMonthlyData(incomeData || [], expenseData || [])

        // Calculate totals
        const currentTotalIncome = (incomeData || []).reduce((sum, item) => sum + item.amount, 0)
        const currentTotalExpense = (expenseData || []).reduce((sum, item) => sum + item.amount, 0)

        setTotalIncome(currentTotalIncome)
        setTotalExpense(currentTotalExpense)

        // Calculate percentage changes
        if (monthlyData.length >= 2) {
          const lastMonth = monthlyData[monthlyData.length - 1]
          const prevMonth = monthlyData[monthlyData.length - 2]

          const incomeChangePercent = prevMonth.income > 0
            ? (((lastMonth.income - prevMonth.income) / prevMonth.income) * 100).toFixed(1)
            : "0"

          const expenseChangePercent = prevMonth.expense > 0
            ? (((lastMonth.expense - prevMonth.expense) / prevMonth.expense) * 100).toFixed(1)
            : "0"

          setIncomeChange(`${Number(incomeChangePercent) >= 0 ? '+' : ''}${incomeChangePercent}%`)
          setExpenseChange(`${Number(expenseChangePercent) >= 0 ? '+' : ''}${expenseChangePercent}%`)
        }

        setChartData(monthlyData)
        setIsLoading(false)
      } catch (error: any) {
        setError(error.message || "Failed to load financial data")
        setIsLoading(false)
      }
    }
    fetchFinancialData()
  }, [])

  // Group and sum by month (Jan-Jun)
  const processMonthlyData = (incomeData: any[], expenseData: any[]): FinancialData[] => {
    console.log('Raw income data:', incomeData)
    console.log('Raw expense data:', expenseData)
    
    const monthMap = new Map<string, { income: number, expense: number }>()
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    months.forEach(month => {
      monthMap.set(month, { income: 0, expense: 0 })
    })
    
    // Process income data
    incomeData.forEach(income => {
      const date = new Date(income.received_at)
      console.log('Processing income date:', income.received_at, 'Parsed month:', date.getMonth(), 'Month name:', months[date.getMonth()])
      const monthName = months[date.getMonth()]
      const currentData = monthMap.get(monthName) || { income: 0, expense: 0 }
      monthMap.set(monthName, {
        ...currentData,
        income: currentData.income + income.amount
      })
    })
    
    // Process expense data
    expenseData.forEach(expense => {
      const date = new Date(expense.spent_at)
      console.log('Processing expense date:', expense.spent_at, 'Parsed month:', date.getMonth(), 'Month name:', months[date.getMonth()])
      const monthName = months[date.getMonth()]
      const currentData = monthMap.get(monthName) || { income: 0, expense: 0 }
      monthMap.set(monthName, {
        ...currentData,
        expense: currentData.expense + expense.amount
      })
    })
    
    // Always return Jan-Jun data, even if some months have zero values
    const result: FinancialData[] = []
    for (let i = 0; i < 6; i++) {
      const monthName = months[i]
      const data = monthMap.get(monthName) || { income: 0, expense: 0 }
      result.push({
        month: monthName,
        income: data.income,
        expense: data.expense
      })
    }
    
    console.log('Processed chart data:', result)
    return result
  }

  if (isLoading) {
    return (
      <Card className="w-full h-full">
        <CardHeader>
          <CardTitle className="text-xl font-semibold">Income VS Expense</CardTitle>
          <CardDescription className="mt-1">Loading financial data...</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-[300px]">
          <div className="animate-pulse text-gray-400">Loading...</div>
        </CardContent>
      </Card>
    )
  }

  if (error && chartData.length === 0) {
    return (
      <Card className="w-full h-full">
        <CardHeader>
          <CardTitle className="text-xl font-semibold">Income VS Expense</CardTitle>
          <CardDescription className="mt-1">Error loading data</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center h-[300px]">
          <div className="text-red-500 mb-4">{error}</div>
          <div className="text-sm text-gray-500">Check your backend connection and API endpoints</div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="w-full h-full dark:bg-black/10">
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-xl font-semibold dark:text-white">Income VS Expense</CardTitle>
            <CardDescription className="mt-1">Track your financial flow</CardDescription>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="icon" className="h-8 w-8 rounded-full">
              <Settings2 className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" className="h-8 w-8 rounded-full">
              <ArrowUpRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-5 mb-8">
          <div className="flex flex-col items-center justify-center">
            <div className="text-2xl font-bold text-white dark:text-white">{totalIncome.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })}</div>
            <div className="text-sm text-gray-400 dark:text-gray-400">Total Income</div>
          </div>
          <div className="flex flex-col items-center justify-center">
            <div className="text-2xl font-bold text-white dark:text-white">{totalExpense.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })}</div>
            <div className="text-sm text-gray-400 dark:text-gray-400">Total Expense</div>
          </div>
        </div>
        <div className="h-[200px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              margin={{
                top: 5,
                right: 10,
                left: 10,
                bottom: 0,
              }}
            >
              <defs>
                <linearGradient id="income" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563eb" stopOpacity={0.1} />
                  <stop offset="95%" stopColor="#2563eb" stopOpacity={0.01} />
                </linearGradient>
                <linearGradient id="expense" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f97316" stopOpacity={0.1} />
                  <stop offset="95%" stopColor="#f97316" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="month"
                stroke="#888"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                interval={0}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length >= 2) {
                    return (
                      <div className="rounded-lg border p-3 shadow-lg bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-black dark:text-white">
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="flex h-2 w-2 rounded-full bg-blue-500" />
                            <span className="text-sm">
                              Income: {payload[0]?.value?.toLocaleString('en-US', { style: 'currency', currency: 'USD' }) || 0}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="flex h-2 w-2 rounded-full bg-orange-500" />
                            <span className="text-sm">
                              Expense: {payload[1]?.value?.toLocaleString('en-US', { style: 'currency', currency: 'USD' }) || 0}
                            </span>
                          </div>
                        </div>
                      </div>
                    )
                  }
                  return null
                }}
              />
              <Area
                type="monotone"
                dataKey="income"
                stroke="#2563eb"
                strokeWidth={2}
                fill="url(#income)"
                dot={false}
              />
              <Area
                type="monotone"
                dataKey="expense"
                stroke="#f97316"
                strokeWidth={2}
                fill="url(#expense)"
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}

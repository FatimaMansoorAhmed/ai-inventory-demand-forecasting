
import {
  LayoutDashboard,
  Package,
  TrendingUp,
  Boxes,
  BarChart3,
  Settings,
  Search,
  Bell,
  Menu,
    Bot,
} from 'lucide-react'

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'

import { useEffect, useState } from 'react'


import {
  getHealth,
  getProducts,
  getStores,
  getProductStoreForecastInput,
  getCompleteRecommendation,
  getDashboardSummary,
  getDashboardDemand,
} from './services/api'


import Products from './pages/Products'
import DemandForecast from './pages/DemandForecast'
import Inventory from './pages/Inventory'
import AIChat from './pages/AIChat'
import AIChatPopup from './components/AIChatPopup'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'


const navigation = [
  { name: 'Dashboard', icon: LayoutDashboard },
   { name: 'AI Business Analyst', icon: Bot },
  { name: 'Products', icon: Package },
  { name: 'Demand Forecast', icon: TrendingUp },
  { name: 'Inventory', icon: Boxes },
  { name: 'Reports', icon: BarChart3 },
 
]

function App() {
  const [backendStatus, setBackendStatus] = useState('Checking...')
  const [predictedDemand, setPredictedDemand] = useState(null)
const [forecastLoading, setForecastLoading] = useState(false)
const [products, setProducts] = useState([])
const [selectedProduct, setSelectedProduct] = useState('')
const [productInput, setProductInput] = useState(null)
const [stores, setStores] = useState([])
const [selectedStore, setSelectedStore] = useState('')
const [inventoryRecommendation, setInventoryRecommendation] = useState(null)
const [dashboardSummary, setDashboardSummary] = useState(null)
const [demandData, setDemandData] = useState([])
const [selectedDays, setSelectedDays] = useState(7)
const [activePage, setActivePage] = useState('Dashboard')

const stats = [
 {
  title: 'Total Products',
  value: dashboardSummary?.total_products?.toString() ?? '0',
  change: '+12.5%',
  icon: Package,
},
  {   
    title: 'Predicted Demand',
    value: dashboardSummary?.total_predicted_demand?.toLocaleString() ?? '0',
    change: '+8.2%',
  
    icon: TrendingUp,
  },
  {
    title: 'Low Stock Items',
   value: dashboardSummary?.low_stock_items?.toString() ?? '0', 
    change: '-4.3%',

    icon: Boxes,
  },
  {
    title: 'Reorder Point',
    value: inventoryRecommendation?.reorder_point?.toString() ?? '—',
    change: '+2.4%',
  
    icon: BarChart3,
  },
]

useEffect(() => {
  getHealth()
    .then(() => setBackendStatus('Connected'))
    .catch(() => setBackendStatus('Disconnected'))

  getProducts()
    .then((data) => {
      setProducts(data.products)

      if (data.products.length > 0) {
        setSelectedProduct(data.products[0])
      
      }
    })
    .catch((error) => {
      console.error('Products error:', error)
    })

  getStores()
    .then((data) => {
      setStores(data.stores)

      if (data.stores.length > 0) {
        setSelectedStore(data.stores[0])
      }
    })
    .catch((error) => {
      console.error('Stores error:', error)
    })

    getDashboardSummary()
  .then((data) => {
    setDashboardSummary(data)
  })
  .catch((error) => {
    console.error('Dashboard summary error:', error)
  })

  
}, [])



useEffect(() => {
  if (!selectedProduct || !selectedStore) return

  let ignore = false

  const loadSelection = async () => {
    try {
      const data = await getProductStoreForecastInput(
        selectedProduct,
        selectedStore
      )
      if (!ignore) setProductInput(data)
    } catch (error) {
      console.error('Product-store input error:', error)
      if (!ignore) setProductInput(null)
    }
  }

  const loadDemand = async () => {
    try {
      const data = await getDashboardDemand(
        selectedProduct,
        selectedStore,
        selectedDays
      )

      if (!ignore) {
        setDemandData(
          data.demand.map((item) => ({
            day: new Date(item.date).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
            }),
            actual: item.actual,
          }))
        )
      }
    } catch (error) {
      console.error('Dashboard demand error:', error)
      if (!ignore) setDemandData([])
    }
  }

  loadSelection()
  loadDemand()

  return () => {
    ignore = true
  }
}, [selectedProduct, selectedStore, selectedDays])

const handleForecast = async (input) => {
  try {
    setForecastLoading(true)
    setInventoryRecommendation(null)

    const result = await getCompleteRecommendation({
      forecast_input: input,
      daily_demand: input.daily_demand,
      service_level_z: 1.65,
    })
    console.log('Complete recommendation:', result)
    setPredictedDemand(result.predicted_demand)
    setInventoryRecommendation(result.inventory_recommendation)

  } catch (error) {
    console.error('Forecast error:', error)
    setPredictedDemand(null)
    setInventoryRecommendation(null)
  } finally {
    setForecastLoading(false)
  }
}


  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="flex min-h-screen">

        {/* Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white p-6 lg:flex lg:flex-col">
          <div className="mb-10 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
              <Boxes size={23} />
            </div>

            <div>
              <h1 className="text-lg font-bold tracking-tight">
                StockAI
              </h1>
              <p className="text-xs text-slate-500">
                Inventory Intelligence
              </p>
            </div>
          </div>

          <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Workspace
          </p>

          <nav className="space-y-2">
            {navigation.map((item) => {
              const Icon = item.icon

              return (
              <button
  key={item.name}
  onClick={() => setActivePage(item.name)}
  className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
    activePage === item.name
      ? 'bg-blue-50 text-blue-700'
      : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
  }`}
>
                  <Icon size={19} />
                  {item.name}
                </button>
              )
            })}
          </nav>

          <div className="mt-auto">
            <button className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-slate-500 hover:bg-slate-50">
              <Settings size={19} />
              Settings
            </button>

            <div className="mt-5 rounded-2xl bg-slate-50 p-4">
              <p className="text-sm font-semibold">StockAI Pro</p>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                AI-powered inventory decisions in one place.
              </p>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="min-w-0 flex-1">

          {/* Header */}
          <header className="flex h-20 items-center justify-between border-b border-slate-200 bg-white px-5 sm:px-8">
            <div className="flex items-center gap-3">
              <button className="text-slate-500 lg:hidden">
                <Menu size={23} />
              </button>

              <div>
                <h2 className="text-lg font-bold">{activePage}</h2>
                <p className="hidden text-xs text-slate-500 sm:block">
                  Welcome back! Here's your inventory overview.
                </p>

                <AIChatPopup />
              </div>
            </div>

            <div className="flex items-center gap-3">

              <button className="hidden items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-500 sm:flex">
                <Search size={17} />
                Search
              </button>

              {/* Backend Status */}
              <div className="flex items-center gap-2 text-xs font-medium">
                <span
                  className={`h-2 w-2 rounded-full ${
                    backendStatus === 'Connected'
                      ? 'bg-green-500'
                      : backendStatus === 'Disconnected'
                      ? 'bg-red-500'
                      : 'bg-amber-400'
                  }`}
                />

                <span>{backendStatus}</span>
              </div>

              <button className="relative rounded-xl border border-slate-200 p-2.5 text-slate-600">
                <Bell size={19} />
                <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />
              </button>

              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                SA
              </div>
            </div>
          </header>

          <div className="space-y-8 p-5 sm:p-8">

{activePage === 'AI Business Analyst' ? (
  <AIChat />
) : activePage === 'Products' ? (
  <Products />
) : activePage === 'Demand Forecast' ? (
  <DemandForecast />
) : activePage === 'Inventory' ? (
  <Inventory />
) : (

  <>
            {/* Page Heading and Filters */}
            <section className="space-y-4">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight">
                    Overview
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Monitor your products, demand and stock levels.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {/* Product Dropdown */}
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="product"
                      className="text-sm font-medium text-slate-500"
                    >
                      Product
                    </label>
                    <select
                      id="product"
                      value={selectedProduct}
                     onChange={(e) => setSelectedProduct(e.target.value)} 
                      className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 outline-none focus:border-blue-500"
                    >
                      {products.map((product) => (
                        <option key={product} value={product}>
                          {product}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Store Dropdown */}
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="store"
                      className="text-sm font-medium text-slate-500"
                    >
                      Store
                    </label>
                    <select
                      id="store"
                      value={selectedStore}
                      onChange={(e) => setSelectedStore(e.target.value)}
                      className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 outline-none focus:border-blue-500"
                    >
                      {stores.map((store) => (
                        <option key={store} value={store}>
                          {store}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Forecast Button */}
                 <button
  onClick={() => handleForecast(productInput)}
  disabled={forecastLoading || !productInput}
  className="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
>
  <TrendingUp size={18} />
  {forecastLoading ? 'Predicting...' : 'Run Forecast'}
</button>
                </div>
              </div>

              {/* Selected Product Details */}
              {productInput && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-xs text-slate-500">Price</p>
                    <p className="mt-1 font-bold">${productInput.price}</p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-xs text-slate-500">Promotion</p>
                    <p className="mt-1 font-bold">
                      {productInput.promotion ? 'Yes' : 'No'}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-xs text-slate-500">Inventory</p>
                    <p className="mt-1 font-bold">{productInput.inventory}</p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-xs text-slate-500">Lead Time</p>
                    <p className="mt-1 font-bold">
                      {productInput.lead_time_days} days
                    </p>
                  </div>
                </div>
              )}
            </section>

            {/* KPI Cards */}
            <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {stats.map((stat) => {
                const Icon = stat.icon

                return (
                  <div
                    key={stat.title}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-slate-500">
                        {stat.title}
                      </p>

                      <div className="rounded-xl bg-blue-50 p-2.5 text-blue-600">
                        <Icon size={20} />
                      </div>
                    </div>

                    <div className="mt-5 flex items-end justify-between">
                      <h3 className="text-3xl font-bold tracking-tight">
                        {stat.value}
                      </h3>

                 
                    </div>

                   
                  </div>
                )
              })}
            </section>

{predictedDemand !== null && (
  <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
    <p className="text-sm font-medium text-emerald-700">
      XGBoost Forecast Result
    </p>

    <div className="mt-2 flex items-center gap-3">
      <h3 className="text-3xl font-bold text-emerald-800">
        {predictedDemand.toFixed(2)}
      </h3>

      <span className="text-sm text-emerald-700">
        Predicted Demand
      </span>
    </div>
  </div>
)}


{inventoryRecommendation !== null && (
  <div className="mt-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
    <h3 className="mb-4 text-lg font-semibold text-gray-800">
      Inventory Recommendation
    </h3>

    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      <div className="rounded-lg bg-gray-50 p-4">
        <p className="text-sm text-gray-500">Average Daily Demand</p>
        <p className="mt-1 text-2xl font-bold text-gray-800">
          {inventoryRecommendation.average_daily_demand}
        </p>
      </div>

      <div className="rounded-lg bg-gray-50 p-4">
        <p className="text-sm text-gray-500">Safety Stock</p>
        <p className="mt-1 text-2xl font-bold text-gray-800">
          {inventoryRecommendation.safety_stock}
        </p>
      </div>

      <div className="rounded-lg bg-gray-50 p-4">
        <p className="text-sm text-gray-500">Lead Time</p>
        <p className="mt-1 text-2xl font-bold text-gray-800">
          {inventoryRecommendation.lead_time_days} days
        </p>
      </div>

      <div className="rounded-lg bg-blue-50 p-4">
        <p className="text-sm text-blue-600">Reorder Point</p>
        <p className="mt-1 text-2xl font-bold text-blue-700">
          {inventoryRecommendation.reorder_point}
        </p>
      </div>
          
<div className={`mt-4 rounded-lg p-4 ${
  Number(productInput?.inventory ?? 0) <
  inventoryRecommendation.reorder_point
    ? 'bg-red-50'
    : 'bg-green-50'
}`}>
  <p className="text-sm font-medium text-gray-600">
    Inventory Status
  </p>

  <p className={`mt-1 text-xl font-bold ${
    Number(productInput?.inventory ?? 0) <
    inventoryRecommendation.reorder_point
      ? 'text-red-700'
      : 'text-green-700'
  }`}>
    {Number(productInput?.inventory ?? 0) <
    inventoryRecommendation.reorder_point
      ? 'Reorder Required'
      : 'Stock Sufficient'}
  </p>

  <p className="mt-1 text-sm text-gray-600">
    Current Stock: {productInput?.inventory ?? 0} units
    {' | '}
    Reorder Point: {inventoryRecommendation.reorder_point} units
  </p>
</div>


    </div>
  </div>
)}

            {/* Analytics Section */}
            <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">

              {/* Demand Analytics Chart */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold">
                      Demand Analytics
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      Demand overview and forecasting
                    </p>
                  </div>

               <select
  value={selectedDays}
  onChange={(e) => setSelectedDays(Number(e.target.value))}
  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 outline-none"
>
  <option value={7}>Last 7 days</option>
  <option value={30}>Last 30 days</option>
  <option value={90}>Last 90 days</option>
</select>
                </div>

                <div
                  className="mt-8 w-full"
                  style={{ height: 280, minWidth: 0 }}
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={demandData}
                      margin={{
                        top: 10,
                        right: 15,
                        left: 0,
                        bottom: 0,
                      }}
                    >
                      <defs>
                        <linearGradient
                          id="actualGradient"
                          x1="0"
                          y1="0"
                          x2="0"
                          y2="1"
                        >
                          <stop
                            offset="5%"
                            stopColor="#2563eb"
                            stopOpacity={0.25}
                          />

                          <stop
                            offset="95%"
                            stopColor="#2563eb"
                            stopOpacity={0}
                          />
                        </linearGradient>
                      </defs>

                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#e2e8f0"
                      />

                      <XAxis
                        dataKey="day"
                        axisLine={false}
                        tickLine={false}
                      />

                      <YAxis
                        axisLine={false}
                        tickLine={false}
                      />

                      <Tooltip />

                      <Legend
                        verticalAlign="bottom"
                        height={36}
                      />

                      <Area
                        type="monotone"
                        dataKey="actual"
                        name="Actual Demand"
                        stroke="#2563eb"
                        fill="url(#actualGradient)"
                        strokeWidth={3}
                      />

                  
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Inventory Health */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h3 className="font-bold">
                  Inventory Health
                </h3>

                <p className="mt-1 text-sm text-slate-500">
                  Current stock overview
                </p>

                <div className="mt-8 space-y-6">
                 {[
  {
    label: 'Healthy Stock',
    value: `${dashboardSummary?.healthy_stock_percentage ?? 0}%`,
    width: `${dashboardSummary?.healthy_stock_percentage ?? 0}%`,
    color: 'bg-emerald-500',
  },
  {
    label: 'Low Stock',
    value: `${dashboardSummary?.low_stock_percentage ?? 0}%`,
    width: `${dashboardSummary?.low_stock_percentage ?? 0}%`,
    color: 'bg-amber-500',
  },
  {
    label: 'Out of Stock',
    value: `${dashboardSummary?.out_of_stock_percentage ?? 0}%`,
    width: `${dashboardSummary?.out_of_stock_percentage ?? 0}%`,
    color: 'bg-red-500',
  },
                  ].map((item) => (
                    <div key={item.label}>
                      <div className="mb-2 flex justify-between text-sm">
                        <span className="text-slate-600">
                          {item.label}
                        </span>

                        <span className="font-semibold">
                          {item.value}
                        </span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${item.color}`}
                          style={{ width: item.width }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-8 rounded-xl bg-amber-50 p-4">
                  <p className="text-sm font-semibold text-amber-800">
                    Attention Required
                  </p>

                  <p className="mt-1 text-xs leading-5 text-amber-700">
  {(dashboardSummary?.low_stock_items ?? 0) +
    (dashboardSummary?.out_of_stock_items ?? 0)} product-store combinations need attention.
</p>
                </div>
              </div>
            </section>

            {/* Footer */}
            <footer className="border-t border-slate-200 pt-5 text-center text-xs text-slate-400">
              StockAI · AI Inventory & Demand Forecasting Platform
            </footer>
  </>
)}

          </div>
        </main>
      </div>
    </div>
  )
}

export default App


import { useEffect, useState } from 'react'
import {
  Boxes,
  AlertTriangle,
  XCircle,
  CheckCircle,
} from 'lucide-react'
import {
  getDashboardSummary,
  getInventoryStockLevels,
} from '../services/api'

function Inventory() {
  const [summary, setSummary] = useState(null)
const [stockLevels, setStockLevels] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
const itemsPerPage = 10
const [selectedStatus, setSelectedStatus] = useState('All')
const [selectedStore, setSelectedStore] = useState('All')

useEffect(() => {
  setCurrentPage(1)
}, [searchTerm , selectedStatus,selectedStore])


useEffect(() => {
  const loadInventoryData = async () => {
    try {
      const [summaryData, stockData] = await Promise.all([
        getDashboardSummary(),
        getInventoryStockLevels(),
      ])

      setSummary(summaryData)
      setStockLevels(stockData.stock_levels)
    } catch (err) {
      console.error(err)
      setError('Failed to load inventory data.')
    } finally {
      setLoading(false)
    }
  }

  loadInventoryData()
}, [])


  if (loading) {
    return (
      <p className="p-6 text-sm text-slate-500">
        Loading inventory data...
      </p>
    )
  }

  if (error) {
    return (
      <p className="p-6 text-sm text-red-600">{error}</p>
    )
  }

  const stockMetrics = [
    {
      title: 'Total Inventory',
      value: summary.total_inventory_units.toLocaleString(),
      description: 'Units currently in stock',
      icon: Boxes,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
    },
    {
      title: 'Healthy Stock Items',
      value: summary.healthy_stock_items,
      description: 'Items above 50 units',
      icon: CheckCircle,
      color: 'text-green-600',
      bg: 'bg-green-50',
    },
    {
      title: 'Low Stock Items',
      value: summary.low_stock_items,
      description: 'Items with 1–50 units',
      icon: AlertTriangle,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
    },
    {
      title: 'Out of Stock',
      value: summary.out_of_stock_items,
      description: 'Items with zero inventory',
      icon: XCircle,
      color: 'text-red-600',
      bg: 'bg-red-50',
    },
  ]


const filteredStockLevels = stockLevels.filter((item) => {
  const search = searchTerm.toLowerCase()

  const matchesSearch =
    item.product_id.toLowerCase().includes(search) ||
    item.category.toLowerCase().includes(search) ||
    item.store_id.toLowerCase().includes(search)

  const matchesStatus =
    selectedStatus === 'All' ||
    item.stock_status === selectedStatus

  const matchesStore =
    selectedStore === 'All' ||
    item.store_id === selectedStore

  return matchesSearch && matchesStatus && matchesStore
})



const totalPages = Math.ceil(
  filteredStockLevels.length / itemsPerPage
)

const startIndex = (currentPage - 1) * itemsPerPage

const currentStockLevels = filteredStockLevels.slice(
  startIndex,
  startIndex + itemsPerPage
)
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          Inventory Management
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Monitor stock levels and identify inventory risks.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stockMetrics.map((metric) => {
          const Icon = metric.icon

          return (
            <div
              key={metric.title}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-slate-500">
                    {metric.title}
                  </p>
                  <p className="mt-2 text-3xl font-bold text-slate-900">
                    {metric.value}
                  </p>
                </div>

                <div className={`rounded-xl p-3 ${metric.bg}`}>
                  <Icon size={22} className={metric.color} />
                </div>
              </div>

              <p className="mt-3 text-xs text-slate-500">
                {metric.description}
              </p>
            </div>
          )
        })}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900">
          Inventory Health Overview
        </h3>

        <p className="mt-1 text-sm text-slate-500">
          Distribution of product-store inventory status.
        </p>

        <div className="mt-6 flex h-4 overflow-hidden rounded-full bg-slate-100">
          <div
            className="bg-green-500"
            style={{
              width: `${summary.healthy_stock_percentage}%`,
            }}
          />
          <div
            className="bg-amber-400"
            style={{
              width: `${summary.low_stock_percentage}%`,
            }}
          />
          <div
            className="bg-red-500"
            style={{
              width: `${summary.out_of_stock_percentage}%`,
            }}
          />
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <div>
            <p className="text-sm text-slate-500">Healthy</p>
            <p className="mt-1 font-semibold text-green-600">
              {summary.healthy_stock_percentage}%
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Low Stock</p>
            <p className="mt-1 font-semibold text-amber-600">
              {summary.low_stock_percentage}%
            </p>
          </div>

          <div>
            <p className="text-sm text-slate-500">Out of Stock</p>
            <p className="mt-1 font-semibold text-red-600">
              {summary.out_of_stock_percentage}%
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900">
          Product Inventory Catalog
        </h3>
        
<div className="mb-5">
  <input
    type="text"
    value={searchTerm}
    onChange={(e) => setSearchTerm(e.target.value)}
    placeholder="Search product, category or store..."
    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:max-w-md"
  />
</div>

        <p className="mt-1 text-sm text-slate-500">
          Overview of products included in the inventory dataset.
        </p>



<div className="mt-3">
  <select
    value={selectedStatus}
    onChange={(e) => setSelectedStatus(e.target.value)}
    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 sm:max-w-xs"
  >
    <option value="All">All Statuses</option>
    <option value="Healthy">Healthy</option>
    <option value="Low Stock">Low Stock</option>
    <option value="Out of Stock">Out of Stock</option>
  </select>
</div>

<div className="mt-3">
  <select
    value={selectedStore}
    onChange={(e) => setSelectedStore(e.target.value)}
    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 sm:max-w-xs"
  >
    <option value="All">All Stores</option>
    <option value="S01">Store S01</option>
    <option value="S02">Store S02</option>
    <option value="S03">Store S03</option>
  </select>
</div>


<div className="overflow-x-auto">
  <table className="w-full text-left text-sm">
    <thead className="border-b border-slate-100 bg-slate-50 text-slate-500">
      <tr>
        <th className="px-6 py-4 font-medium">Product</th>
        <th className="px-6 py-4 font-medium">Category</th>
        <th className="px-6 py-4 font-medium">Store</th>
        <th className="px-6 py-4 font-medium">Current Stock</th>
        <th className="px-6 py-4 font-medium">Stock Status</th>
      </tr>
    </thead>

    <tbody className="divide-y divide-slate-100">
      {currentStockLevels.map((item) => (
        <tr
          key={`${item.product_id}-${item.store_id}`}
          className="hover:bg-slate-50"
        >
          <td className="px-6 py-4 font-medium text-slate-800">
            {item.product_id}
          </td>
          <td className="px-6 py-4 text-slate-600">
  {item.category}
</td>

          <td className="px-6 py-4 text-slate-600">
            {item.store_id}
          </td>

          <td className="px-6 py-4 font-semibold text-slate-800">
            {item.current_stock}
          </td>

          <td className="px-6 py-4">
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                item.stock_status === 'Healthy'
                  ? 'bg-green-50 text-green-700'
                  : item.stock_status === 'Low Stock'
                  ? 'bg-amber-50 text-amber-700'
                  : 'bg-red-50 text-red-700'
              }`}
            >
              {item.stock_status}
            </span>
          </td>
        </tr>
      ))}
    </tbody>
  </table>
</div>



<div className="flex flex-col items-center justify-between gap-4 border-t border-slate-100 px-6 py-4 sm:flex-row">
  <p className="text-sm text-slate-500">
    Showing {filteredStockLevels.length === 0 ? 0 : startIndex + 1}
    {' '}to{' '}
    {Math.min(startIndex + itemsPerPage, filteredStockLevels.length)}
    {' '}of {filteredStockLevels.length} records
  </p>

  <div className="flex items-center gap-2">
    <button
      onClick={() => setCurrentPage((prev) => prev - 1)}
      disabled={currentPage === 1}
      className="rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
    >
      Previous
    </button>

    <span className="px-3 text-sm font-medium text-slate-700">
      Page {totalPages === 0 ? 0 : currentPage} of {totalPages}
    </span>

    <button
      onClick={() => setCurrentPage((prev) => prev + 1)}
      disabled={currentPage >= totalPages}
      className="rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
    >
      Next
    </button>
  </div>
</div>


      </div>
    </div>
  )
}

export default Inventory

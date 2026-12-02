import { useEffect, useState } from 'react'
import { getProductStorePerformance } from '../services/api'
function ProductDetails({ product, onBack }) {


 const [storePerformance, setStorePerformance] = useState([])
const [loading, setLoading] = useState(true)
const [error, setError] = useState('')

useEffect(() => {
  const loadStorePerformance = async () => {
    try {
      setLoading(true)
      setError('')

      const data = await getProductStorePerformance(
        product.product_id
      )

      setStorePerformance(data.store_performance)
    } catch (err) {
      console.error(err)
      setError('Failed to load store performance.')
    } finally {
      setLoading(false)
    }
  }

  loadStorePerformance()
}, [product.product_id])
  if (!product) return null

  return (
    <div className="space-y-6">
      <button
        onClick={onBack}
        className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
      >
        ← Back to Products
      </button>

      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          Product Details
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Performance overview for {product.product_id}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Product ID</p>
          <h3 className="mt-3 text-2xl font-bold">{product.product_id}</h3>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Category</p>
          <h3 className="mt-3 text-2xl font-bold">{product.category}</h3>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Average Price</p>
          <h3 className="mt-3 text-2xl font-bold">
            ${product.average_price.toFixed(2)}
          </h3>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total Demand</p>
          <h3 className="mt-3 text-2xl font-bold">
            {product.total_demand.toLocaleString()}
          </h3>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900">
          Store Coverage
        </h3>

        <p className="mt-2 text-3xl font-bold text-blue-600">
          {product.number_of_stores} Stores
        </p>

        <p className="mt-1 text-sm text-slate-500">
          Number of stores currently carrying this product in the dataset.
        </p>
      </div>


<div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
  <div className="border-b border-slate-200 p-6">
    <h3 className="text-lg font-semibold text-slate-900">
      Store-wise Performance
    </h3>
    <p className="mt-1 text-sm text-slate-500">
      Demand and inventory breakdown across stores.
    </p>
  </div>

  {loading ? (
    <p className="p-6 text-sm text-slate-500">
      Loading store performance...
    </p>
  ) : error ? (
    <p className="p-6 text-sm text-red-600">
      {error}
    </p>
  ) : (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead className="bg-slate-50">
          <tr>
            <th className="px-6 py-4 text-xs font-semibold uppercase text-slate-500">
              Store
            </th>
            <th className="px-6 py-4 text-xs font-semibold uppercase text-slate-500">
              Total Demand
            </th>
            <th className="px-6 py-4 text-xs font-semibold uppercase text-slate-500">
              Avg Daily Demand
            </th>
            <th className="px-6 py-4 text-xs font-semibold uppercase text-slate-500">
              Latest Inventory
            </th>
            <th className="px-6 py-4 text-xs font-semibold uppercase text-slate-500">
              Average Price
            </th>
          </tr>
        </thead>

        <tbody>
          {storePerformance.map((store) => (
            <tr
              key={store.store_id}
              className="border-t border-slate-100"
            >
              <td className="px-6 py-4 text-sm font-semibold text-slate-700">
                {store.store_id}
              </td>
              <td className="px-6 py-4 text-sm text-slate-600">
                {store.total_demand.toLocaleString()}
              </td>
              <td className="px-6 py-4 text-sm text-slate-600">
                {store.average_daily_demand}
              </td>
              <td className="px-6 py-4 text-sm text-slate-600">
                {store.latest_inventory}
              </td>
              <td className="px-6 py-4 text-sm text-slate-600">
                ${store.average_price.toFixed(2)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )}
</div>

    </div>
  )
}

export default ProductDetails

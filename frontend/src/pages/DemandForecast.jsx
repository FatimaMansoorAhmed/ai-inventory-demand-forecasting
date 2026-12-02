
import { useEffect, useState } from 'react'
import { TrendingUp, Play, Loader2 } from 'lucide-react'
import {
  getProducts,
  getStores,
  getProductStoreForecastInput,
  getCompleteRecommendation,
} from '../services/api'

function DemandForecast() {
  const [products, setProducts] = useState([])
  const [stores, setStores] = useState([])
  const [selectedProduct, setSelectedProduct] = useState('')
  const [selectedStore, setSelectedStore] = useState('')
  const [forecast, setForecast] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const loadData = async () => {
      try {
        const [productData, storeData] = await Promise.all([
          getProducts(),
          getStores(),
        ])

        setProducts(productData.products)
        setStores(storeData.stores)
      } catch (err) {
        console.error(err)
        setError('Failed to load products and stores.')
      }
    }

    loadData()
  }, [])

  const handleForecast = async () => {
    if (!selectedProduct || !selectedStore) {
      setError('Please select both a product and a store.')
      return
    }

    try {
      setLoading(true)
      setError('')
      setForecast(null)

      const input = await getProductStoreForecastInput(
        selectedProduct,
        selectedStore
      )

      const forecastInput = { ...input }
      const daily_demand = forecastInput.daily_demand
      delete forecastInput.product_id
      delete forecastInput.store_id
      delete forecastInput.daily_demand

const result = await getCompleteRecommendation({
  forecast_input: forecastInput,
  daily_demand: daily_demand,
  service_level_z: 1.65,
})

setForecast(result)
    } catch (err) {
      console.error('Forecast error:', err)
      setError('Failed to generate the demand forecast.')
      setForecast(null)
    } finally {
      setLoading(false)
    }
  }
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">
          Demand Forecast
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Predict future product demand using AI-powered forecasting.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-slate-900">
          Generate Demand Forecast  
        </h3>
         
        <p className="mt-1 text-sm text-slate-500">
          Select a product and store to generate its next-day demand prediction.
        </p>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Select Product
            </label>

            <select
              value={selectedProduct}
              onChange={(e) => setSelectedProduct(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
            >
              <option value="">Choose a product</option>
              {products.map((product) => (
                <option key={product} value={product}>
                  {product}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-slate-700">
              Select Store
            </label>

            <select
              value={selectedStore}
              onChange={(e) => setSelectedStore(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none focus:border-blue-500"
            >
              <option value="">Choose a store</option>
              {stores.map((store) => (
                <option key={store} value={store}>
                  {store}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          onClick={handleForecast}
          disabled={loading}
          className="mt-6 flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <Play size={18} />
          )}
          {loading ? 'Generating...' : 'Generate Forecast'}
        </button>

        {error && (
          <p className="mt-4 text-sm text-red-600">{error}</p>
        )}
      </div>

      {forecast && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2">
            <TrendingUp className="text-blue-600" size={22} />
            <h3 className="text-lg font-semibold text-slate-900">
              Forecast Results
            </h3>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-blue-50 p-5">
              <p className="text-sm text-slate-600">
                Predicted Demand
              </p>
              <p className="mt-2 text-3xl font-bold text-blue-700">
                {Number(forecast.predicted_demand).toFixed(2)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Units for the next day
              </p>
            </div>

            <div className="rounded-xl bg-slate-50 p-5">
              <p className="text-sm text-slate-600">
                Reorder Point
              </p>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {Number(
                  forecast.inventory_recommendation.reorder_point
                ).toFixed(2)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Recommended stock threshold
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default DemandForecast

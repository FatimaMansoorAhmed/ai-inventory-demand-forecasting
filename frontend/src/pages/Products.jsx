
import { useEffect, useState } from 'react'
import { getProducts } from '../services/api'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import ProductDetails from './ProductDetails'
function Products() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [currentPage, setCurrentPage] = useState(1)
  const [searchTerm, setSearchTerm] = useState('')
const [selectedCategory, setSelectedCategory] = useState('All')
  const itemsPerPage = 10
const [selectedProduct, setSelectedProduct] = useState(null)    

  useEffect(() => {
    getProducts()
      .then((data) => {
        setProducts(data.product_details)
      })
      .catch((error) => {
        console.error('Products error:', error)
      })
      .finally(() => {
        setLoading(false)
      })
  }, [])

  const categories = [
  'All',
  ...new Set(products.map((product) => product.category)),
].sort((a, b) => a === 'All' ? -1 : b === 'All' ? 1 : a.localeCompare(b))

const filteredProducts = products.filter((product) => {
  const matchesSearch =
    String(product.product_id)
      .toLowerCase()
      .includes(searchTerm.toLowerCase())

  const matchesCategory =
    selectedCategory === 'All' ||
    product.category === selectedCategory

  return matchesSearch && matchesCategory
})

const totalPages = Math.ceil(filteredProducts.length / itemsPerPage)

const startIndex = (currentPage - 1) * itemsPerPage

const currentProducts = filteredProducts.slice(
  startIndex,
  startIndex + itemsPerPage
)

const totalCategories = new Set(
  products.map((product) => product.category)
).size

const totalDemand = products.reduce(
  (sum, product) => sum + product.total_demand,
  0
)

if (selectedProduct) {
  return (
    <ProductDetails
      product={selectedProduct}
      onBack={() => setSelectedProduct(null)}
    />
  )
}
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">
          Products
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Manage products and monitor product performance.
        </p>
      </div>
      
{/* Product Summary Cards */}
<div className="grid grid-cols-1 gap-5 sm:grid-cols-3">

  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <p className="text-sm font-medium text-slate-500">
      Total Products
    </p>
    <h3 className="mt-3 text-3xl font-bold text-slate-900">
      {products.length}
    </h3>
  </div>

  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <p className="text-sm font-medium text-slate-500">
      Total Categories
    </p>
    <h3 className="mt-3 text-3xl font-bold text-slate-900">
      {totalCategories}
    </h3>
  </div>

  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <p className="text-sm font-medium text-slate-500">
      Total Product Demand
    </p>
    <h3 className="mt-3 text-3xl font-bold text-slate-900">
      {totalDemand.toLocaleString()}
    </h3>
  </div>

</div>

      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row">
          <input
            type="search"
            value={searchTerm}
            onChange={(event) => {
              setSearchTerm(event.target.value)
              setCurrentPage(1)
            }}
            placeholder="Search product ID"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-500 sm:max-w-xs"
          />

          <select
            value={selectedCategory}
            onChange={(event) => {
              setSelectedCategory(event.target.value)
              setCurrentPage(1)
            }}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 outline-none focus:border-blue-500"
          >
            {categories.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="p-6 text-sm text-slate-500">
            Loading products...
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="border-b border-slate-200 bg-slate-50">
                  <tr>
                    <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Product ID
                    </th>

                    <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Category
                    </th>

                    <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Average Price
                    </th>

                    <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Total Demand
                    </th>

                    <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Stores
                    </th>
<th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Action
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {currentProducts.map((product) => (
                    <tr
                      key={product.product_id}
                      className="border-b border-slate-100 last:border-0 hover:bg-slate-50"
                    >
                      <td className="px-6 py-4 text-sm font-semibold text-slate-700">
                        {product.product_id}
                      </td>

                      <td className="px-6 py-4 text-sm text-slate-600">
                        {product.category}
                      </td>

                      <td className="px-6 py-4 text-sm text-slate-600">
                        ${product.average_price.toFixed(2)}
                      </td>

                      <td className="px-6 py-4 text-sm text-slate-600">
                        {product.total_demand.toLocaleString()}
                      </td>

                      <td className="px-6 py-4 text-sm text-slate-600">
                        {product.number_of_stores}
                      </td>

                      <td className="px-6 py-4">
 <button
  onClick={() => setSelectedProduct(product)}
  className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-medium text-blue-600 hover:bg-blue-100"
>
  View Details
</button>
</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-col gap-4 border-t border-slate-200 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">

              <p className="text-sm text-slate-500">
                Showing {filteredProducts.length === 0 ? 0 : startIndex + 1}
                {' - '}
                {Math.min(startIndex + itemsPerPage, filteredProducts.length)}
                {' of '}
                {filteredProducts.length} products
              </p>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage((page) => page - 1)}
                  disabled={currentPage === 1}
                  className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <ChevronLeft size={16} />
                  Previous
                </button>

                {Array.from(
                  { length: totalPages },
                  (_, index) => index + 1
                ).map((page) => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`h-9 w-9 rounded-lg text-sm font-medium ${
                      currentPage === page
                        ? 'bg-blue-600 text-white'
                        : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {page}
                  </button>
                ))}

                <button
                  onClick={() => setCurrentPage((page) => page + 1)}
                  disabled={currentPage === totalPages || totalPages === 0}
                  className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default Products


const API_BASE_URL = 'http://127.0.0.1:8000'

export async function getHealth() {
  const response = await fetch(`${API_BASE_URL}/health`)

  if (!response.ok) {
    throw new Error('Backend connection failed')
  }

  return response.json()
}

export async function getForecast(input) {
  const response = await fetch(`${API_BASE_URL}/forecast`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  })

  if (!response.ok) {
    throw new Error('Forecast request failed')
  }

  return response.json()
}

export async function getProducts() {
  const response = await fetch(`${API_BASE_URL}/products`)

  if (!response.ok) {
    throw new Error('Products request failed')
  }

  return response.json()
}

export async function getProductForecastInput(productId) {
  const response = await fetch(
    `${API_BASE_URL}/products/${productId}/forecast-input`
  )

  if (!response.ok) {
    throw new Error('Product forecast input request failed')
  }

  return response.json()
}

export async function getStores() {
  const response = await fetch(`${API_BASE_URL}/stores`)

  if (!response.ok) {
    throw new Error('Stores request failed')
  }

  return response.json()
}


export async function getProductStoreForecastInput(productId, storeId) {
  const response = await fetch(
    `${API_BASE_URL}/products/${productId}/stores/${storeId}/forecast-input`
  )

  if (!response.ok) {
    throw new Error('Product and store forecast input request failed')
  }

  return response.json()
}


export async function getCompleteRecommendation(payload) {
  const response = await fetch(
    `${API_BASE_URL}/inventory/complete-recommendation`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    }
  )

  if (!response.ok) {
    throw new Error('Inventory recommendation request failed')
  }

  return response.json()
}


export async function getDashboardSummary() {
  const response = await fetch(
    `${API_BASE_URL}/dashboard/summary`
  )

  if (!response.ok) {
    throw new Error('Dashboard summary request failed')
  }

  return response.json()
}

export async function getDashboardDemand(productId, storeId, days = 7) {
  const response = await fetch(
    `http://127.0.0.1:8000/dashboard/demand?product_id=${productId}&store_id=${storeId}&days=${days}`
  )

  if (!response.ok) {
    throw new Error('Failed to fetch dashboard demand')
  }

  return response.json()
}


export async function getProductStorePerformance(productId) {
  const response = await fetch(
    `${API_BASE_URL}/products/${productId}/store-performance`
  )

  if (!response.ok) {
    throw new Error('Failed to fetch product store performance')
  }

  return response.json()
}


export async function getInventoryStockLevels() {
  const response = await fetch(
    `${API_BASE_URL}/inventory/stock-levels`
  )

  if (!response.ok) {
    throw new Error('Failed to fetch inventory stock levels')
  }

  return response.json()
}

import { request } from './http'

const statusValues = {
  Available: 'Available',
  '上架中': 'Available',
  '已上架': 'Available',
  PendingPayment: 'PendingPayment',
  '付款中': 'PendingPayment',
  Reserved: 'Reserved',
  '已保留': 'Reserved',
  Sold: 'Sold',
  '已售出': 'Sold',
  '已刪除': 'Sold',
}

const fuelValues = {
  Gasoline: 'Gasoline',
  '汽油': 'Gasoline',
  Diesel: 'Diesel',
  '柴油': 'Diesel',
  Hybrid: 'Hybrid',
  '油電': 'Hybrid',
  Electric: 'Electric',
  '電動': 'Electric',
}

const transmissionValues = {
  Manual: 'Manual',
  '手排': 'Manual',
  Automatic: 'Automatic',
  '自排': 'Automatic',
  CVT: 'Automatic',
}

export function normalizeCar(car) {
  const data = { ...car }
  delete data.costPrice
  const branch = car.branch ?? (car.branchName ? {
    id: car.branchId,
    name: car.branchName,
    address: car.branchAddress ?? '',
    phone: car.branchPhone ?? '',
  } : null)

  return {
    ...data,
    status: car.status == null ? 'Available' : statusValues[car.status] ?? 'Sold',
    fuelType: fuelValues[car.fuelType] ?? car.fuelType,
    transmission: transmissionValues[car.transmission] ?? car.transmission,
    seats: Number.parseInt(car.seats ?? car.seatCapacity, 10) || 0,
    branch,
    images: (car.images ?? car.carImages ?? []).map((image) => ({
      imageUrl: image.imageUrl ?? image.url,
      isPrimary: image.isPrimary ?? image.isMain ?? false,
    })).filter((image) => image.imageUrl).sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary)),
  }
}

export const getCars = () => request('/api/cars')
export const getCarCards = (query = {}) => request('/api/cars/cards', { query })
export const getCarDetail = (id) => request(`/api/cars/${id}`)
export const createCar = (carData) => request('/api/cars', { method: 'POST', json: carData })
export const updateCar = (id, carData) => request(`/api/cars/${id}`, { method: 'PUT', json: carData })
export const deleteCar = (id) => request(`/api/cars/${id}`, { method: 'DELETE' })

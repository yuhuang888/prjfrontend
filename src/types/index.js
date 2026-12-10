// 資料格式說明（只是註解，不影響程式執行）
// 對應 database/schema.sql；屬性名稱用後端 API 的 camelCase

/** @typedef {'Available' | 'PendingPayment' | 'Reserved' | 'Sold'} CarStatus */
/** @typedef {'Gasoline' | 'Diesel' | 'Hybrid' | 'Electric'} FuelType */
/** @typedef {'Manual' | 'Automatic'} Transmission */
/** @typedef {'Question' | 'Review' | 'Discussion' | 'Maintenance'} PostCategory */
/** @typedef {'Pending' | 'Paid' | 'Failed' | 'Expired'} PaymentStatus */

/**
 * @typedef {Object} Branch
 * @property {number} id
 * @property {string} name
 * @property {string} address
 * @property {string} phone 只存數字，顯示時用 formatPhone 加連字號
 */

/**
 * @typedef {Object} CarImage
 * @property {string} imageUrl
 * @property {boolean} isPrimary
 */

/**
 * 前台 API 絕不回傳 CostPrice
 * @typedef {Object} Car
 * @property {number} id
 * @property {number} branchId
 * @property {string} brand
 * @property {string} model
 * @property {string} color
 * @property {number} productionYear
 * @property {number} mileage
 * @property {number} displacement 電動車為 0，顯示「不適用」
 * @property {FuelType} fuelType
 * @property {Transmission} transmission
 * @property {number} seats
 * @property {number} sellingPrice
 * @property {CarStatus} status
 * @property {string} description
 * @property {CarImage[]} images
 * @property {string} createdAt
 */

/**
 * @typedef {Object} Member
 * @property {number} id
 * @property {string} email
 * @property {string} name
 * @property {string} phone
 * @property {string} identityNumberMasked
 * @property {string} address
 * @property {'Local' | 'Google'} authProvider
 * @property {string} createdAt
 */

/** @typedef {{ carId: number, createdAt: string }} Favorite */
/** @typedef {{ id: number, carId: number, reservationDate: string, status: 'Pending', createdAt: string }} Reservation */
/** @typedef {{ id: number, carId: number, offerPrice: number, status: 'Pending', createdAt: string }} Offer */

/**
 * @typedef {Object} TradeIn
 * @property {number} id
 * @property {string} brand
 * @property {string} model
 * @property {number} productionYear
 * @property {number} mileage
 * @property {number} expectedPrice
 * @property {'Pending'} status
 * @property {string[]} imageUrls
 * @property {string} createdAt
 */

/**
 * @typedef {Object} Order
 * @property {string} orderNo
 * @property {number} carId
 * @property {number} depositAmount
 * @property {PaymentStatus} paymentStatus
 * @property {string | null} paymentMethod
 * @property {string} createdAt
 * @property {string} expiresAt
 * @property {string | null} paidAt
 */

// 論壇：對應後端 Dtos/Post

/**
 * @typedef {Object} CommentItem
 * @property {number} id
 * @property {number | null} parentId
 * @property {string} content
 * @property {string} createdAt
 * @property {number} authorId
 * @property {string} authorName
 * @property {CommentItem[]} replies
 */

/**
 * @typedef {Object} PostListItem
 * @property {number} id
 * @property {string} title
 * @property {PostCategory} category
 * @property {string} createdAt
 * @property {string} authorName
 * @property {number} carId
 * @property {string} carName
 * @property {number} commentCount
 */

/**
 * @typedef {Object} PostDetail
 * @property {number} id
 * @property {string} title
 * @property {string} content
 * @property {PostCategory} category
 * @property {string} createdAt
 * @property {number} authorId
 * @property {string} authorName
 * @property {number} carId              後端 CarPosts.CarId 必填，文章一定有關聯車輛
 * @property {string} carName            「品牌 車型」
 * @property {string | null} carImageUrl 車輛主圖
 * @property {number} carPrice           售價
 * @property {string} carStatus          車輛狀態：上架中／付款中／已保留／已售出
 * @property {CommentItem[]} comments    第一層留言，回覆放在各留言的 replies
 */

export {}

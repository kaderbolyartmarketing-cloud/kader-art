export {
  prodigiCreateOrder,
  prodigiGetOrderById,
  prodigiGetOrderActions,
  ProdigiApiError,
} from './client'
export { getProdigiApiKey, getProdigiEnvironment, getProdigiBaseUrl } from './config'
export { submitProdigiFulfillment, type SubmitProdigiFulfillmentInput } from './fulfillment'
export {
  buildProdigiCreateOrderRequest,
  buildRecipient,
  resolvePrintAssetUrl,
  type DeliverySnapshot,
  type OrderCartItemSnapshot,
  type VariantFulfillmentMappingRow,
} from './mapper'
export type {
  ProdigiCreateOrderRequest,
  ProdigiEnvironment,
  ProdigiGetOrderResponse,
  ProdigiOrderActionsResponse,
  ProdigiShippingMethod,
} from './types'

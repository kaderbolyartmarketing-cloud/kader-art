/** Prodigi Print API v4 — minimal types used by our integration. */

export type ProdigiEnvironment = 'sandbox' | 'live'

export type ProdigiShippingMethod =
  | 'Budget'
  | 'Standard'
  | 'StandardPlus'
  | 'Express'
  | 'Overnight'

export type ProdigiSizingMode = 'fillPrintArea' | 'fitPrintArea' | 'stretchToPrintArea'

export interface ProdigiAddress {
  line1: string
  line2?: string | null
  postalOrZipCode: string
  countryCode: string
  townOrCity: string
  stateOrCounty?: string | null
}

export interface ProdigiRecipient {
  name: string
  email?: string | null
  phoneNumber?: string | null
  address: ProdigiAddress
}

export interface ProdigiAssetInput {
  printArea: string
  url: string
}

export interface ProdigiOrderItemInput {
  merchantReference?: string
  sku: string
  copies: number
  sizing: ProdigiSizingMode
  attributes?: Record<string, string>
  recipientCost?: {
    amount: string
    currency: string
  }
  assets: ProdigiAssetInput[]
}

export interface ProdigiCreateOrderRequest {
  merchantReference?: string
  shippingMethod: ProdigiShippingMethod
  idempotencyKey: string
  recipient: ProdigiRecipient
  items: ProdigiOrderItemInput[]
  metadata?: Record<string, unknown>
}

export interface ProdigiCreateOrderResponse {
  outcome: string
  order?: {
    id: string
    status?: {
      stage?: string
      issues?: unknown[]
    }
  }
  traceParent?: string
}

export interface ProdigiErrorBody {
  statusText?: string
  statusCode?: number
  data?: unknown
  traceParent?: string
}

/** GET /v4.0/Orders/{id} */
export interface ProdigiGetOrderResponse {
  outcome: string
  order?: Record<string, unknown>
  traceParent?: string
}

/** GET /v4.0/Orders/{id}/actions */
export interface ProdigiOrderActionsResponse {
  outcome: string
  cancel?: { isAvailable: string }
  changeRecipientDetails?: { isAvailable: string }
  changeShippingMethod?: { isAvailable: string }
  changeMetaData?: { isAvailable: string }
  traceParent?: string
}

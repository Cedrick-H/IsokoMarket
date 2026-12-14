export const UNITS = [
  { value: 'kg', label: 'Kilogram (kg)' },
  { value: 'g', label: 'Gram (g)' },
  { value: 'l', label: 'Litre (L)' },
  { value: 'ml', label: 'Millilitre (ml)' },
  { value: 'piece', label: 'Piece' },
  { value: 'pack', label: 'Pack' },
  { value: 'bottle', label: 'Bottle' },
  { value: 'box', label: 'Box' },
]
export const unitShort = (u) => ({ kg: 'kg', g: 'g', l: 'L', ml: 'ml', piece: 'piece', pack: 'pack', bottle: 'bottle', box: 'box' }[u] || u)

export const ORDER_STATUS = {
  pending_payment: { label: 'Pending Payment', tone: 'amber' },
  payment_verification: { label: 'Payment Verification', tone: 'blue' },
  confirmed: { label: 'Confirmed', tone: 'green' },
  processing: { label: 'Processing', tone: 'green' },
  ready_for_delivery: { label: 'Ready for Delivery', tone: 'green' },
  out_for_delivery: { label: 'Out for Delivery', tone: 'blue' },
  delivered: { label: 'Delivered', tone: 'darkgreen' },
  cancelled: { label: 'Cancelled', tone: 'red' },
}
export const ORDER_FLOW = ['pending_payment', 'payment_verification', 'confirmed', 'processing', 'ready_for_delivery', 'out_for_delivery', 'delivered']

export const PAYMENT_STATUS = {
  pending_payment: { label: 'Pending Payment', tone: 'amber' },
  submitted: { label: 'Submitted for Verification', tone: 'blue' },
  paid: { label: 'Paid', tone: 'darkgreen' },
  rejected: { label: 'Rejected', tone: 'red' },
  refunded: { label: 'Refunded', tone: 'gray' },
}
export const DELIVERY_STATUS = {
  pending: { label: 'Not assigned', tone: 'gray' },
  assigned: { label: 'Assigned', tone: 'blue' },
  out_for_delivery: { label: 'Out for delivery', tone: 'blue' },
  delivered: { label: 'Delivered', tone: 'darkgreen' },
}

export const DEFAULT_PAYMENT_STEPS = [
  'Open MTN Mobile Money on your phone.',
  'Select the merchant payment option.',
  'Enter merchant code: 003080.',
  'Enter the exact order amount.',
  'Confirm the payment using your MTN MoMo PIN.',
  'Return to ISOKO FRESH MARKET.',
  'Enter the transaction reference in the payment confirmation form.',
]
export const DEFAULT_MERCHANT_CODE = '003080'
export const PAGE_SIZE = 12
export const RW_PHONE_RE = /^(\+?250|0)?7[0-9]{8}$/

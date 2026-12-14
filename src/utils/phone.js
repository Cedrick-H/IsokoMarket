import { RW_PHONE_RE } from '../lib/constants'
export const cleanPhone = (v) => String(v || '').replace(/[\s-]/g, '')
export const isValidRwPhone = (v) => RW_PHONE_RE.test(cleanPhone(v))
export const isEmail = (v) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(v || '').trim())

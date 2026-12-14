import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import useSeo from '../hooks/useSeo'
import Shop from './Shop'
import Button from '../components/common/Button'
import { Input, Textarea } from '../components/common/Fields'
import { FormError } from '../components/common/Feedback'
import { useSettings } from '../context/SettingsContext'
import { useToast } from '../context/ToastContext'
import { sendContactMessage } from '../services/catalog'
import freshImg from '../assets/images/fruits-vegetables.jpg'

export const Offers = () => <Shop presetOnSale />

const Doc = ({ title, children, updated }) => (
  <div className="container-x max-w-3xl py-10">
    <h1 className="text-3xl font-extrabold">{title}</h1>
    {updated && <p className="mt-1 text-xs text-gray-500">Last updated: {updated}</p>}
    <div className="prose-sm mt-6 space-y-4 text-sm leading-relaxed text-gray-700 [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-ink [&_ul]:list-disc [&_ul]:pl-5">{children}</div>
  </div>
)

export function About() {
  useSeo({ title: 'About us', description: 'ISOKO FRESH MARKET is an online supermarket delivering fresh groceries across Rwanda.' })
  const { storeName } = useSettings()
  return (
    <div>
      <section className="bg-brand-dark text-white"><div className="container-x grid items-center gap-8 py-14 md:grid-cols-2">
        <div><h1 className="text-3xl font-extrabold sm:text-4xl">About {storeName}</h1>
          <p className="mt-4 text-white/85">We are an online supermarket bringing fresh fruits, vegetables, groceries and everyday essentials from our shelves to your door in Rwanda, at fair prices.</p></div>
        <img src={freshImg} alt="Fresh fruits and vegetables" className="rounded-3xl shadow-lift" loading="lazy" />
      </div></section>
      <div className="container-x grid max-w-5xl gap-5 py-12 md:grid-cols-3">
        {[['Our mission', 'Make fresh, quality food easy and affordable to buy online for every household.'],
          ['How we work', 'You order online, pay with MTN MoMoPay, our team verifies your payment, packs your order and delivers it.'],
          ['Our promise', 'Honest prices, careful handling and clear communication about your order at every step.']].map(([t, d]) => (
          <div key={t} className="card p-6"><h2 className="font-extrabold text-brand-dark">{t}</h2><p className="mt-2 text-sm text-gray-600">{d}</p></div>))}
      </div>
      <div className="pb-12 text-center"><Button to="/shop" size="lg">Start shopping</Button></div>
    </div>
  )
}

export function Contact() {
  useSeo({ title: 'Contact us', description: 'Contact ISOKO FRESH MARKET for help with orders, payments and deliveries.' })
  const s = useSettings()
  const toast = useToast()
  const [f, setF] = useState({ name: '', email: '', phone: '', subject: '', message: '' })
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [sent, setSent] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const submit = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try { await sendContactMessage(f); setSent(true); toast.success('Message sent. We will get back to you.') } catch (x) { setErr(x.message) } finally { setBusy(false) }
  }
  return (
    <div className="container-x py-10">
      <h1 className="text-3xl font-extrabold">Contact us</h1><p className="mt-1 text-sm text-gray-600">We're here to help with orders, payments and deliveries.</p>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_24rem]">
        <form onSubmit={submit} className="card space-y-4 p-5 sm:p-6">
          {sent ? <p className="rounded-xl bg-brand/10 p-4 text-sm font-semibold text-brand-dark">Thank you. Your message was received.</p> : <>
            <FormError>{err}</FormError>
            <div className="grid gap-4 sm:grid-cols-2"><Input label="Your name *" value={f.name} onChange={set('name')} required /><Input label="Phone" type="tel" value={f.phone} onChange={set('phone')} /></div>
            <Input label="Email" type="email" value={f.email} onChange={set('email')} hint="Give an email or phone so we can reply." />
            <Input label="Subject" value={f.subject} onChange={set('subject')} placeholder="e.g. Question about order ISOKO-…" />
            <Textarea label="Message *" rows={5} value={f.message} onChange={set('message')} required maxLength={3000} />
            <Button loading={busy}>Send message</Button></>}
        </form>
        <aside className="card h-fit space-y-4 p-5 text-sm">
          {s.address && <p className="flex gap-3"><MapPin className="shrink-0 text-brand" size={18} />{s.address}</p>}
          {s.phone && <p className="flex gap-3"><Phone className="shrink-0 text-brand" size={18} /><a href={`tel:${s.phone.replace(/\s/g, '')}`}>{s.phone}</a></p>}
          {s.email && <p className="flex gap-3"><Mail className="shrink-0 text-brand" size={18} /><a className="break-all" href={`mailto:${s.email}`}>{s.email}</a></p>}
          {s.hours && <p className="flex gap-3"><Clock className="shrink-0 text-brand" size={18} />{s.hours}</p>}
          {s.whatsapp && <a className="btn btn-primary w-full" target="_blank" rel="noreferrer" href={`https://wa.me/${s.whatsapp.replace(/\D/g, '')}`}><MessageCircle size={16} /> Chat on WhatsApp</a>}
        </aside>
      </div>
    </div>
  )
}

const FAQS = [
  ['How do I pay?', 'We accept MTN Mobile Money (MoMoPay). After placing your order you will see our merchant code and your exact amount. Pay from your phone, then enter the MoMo transaction ID on the payment page.'],
  ['When is my order confirmed?', 'Your order is confirmed after our team verifies your MoMo payment. We never mark an order as paid automatically, so verification can take a little time.'],
  ['What if my payment is rejected?', 'You will see the reason in your order and notifications, and you can submit corrected payment details.'],
  ['Do I need an account?', 'No. You can check out as a guest. Keep your order link (it contains your private tracking code) to track the order. An account lets you see all your orders and save addresses.'],
  ['How much is delivery?', 'Delivery fees and estimated times depend on your area and are shown at checkout before you place the order.'],
  ['Can I cancel an order?', 'You can cancel online while payment has not been submitted. After that, please contact us.'],
  ['What if an item is out of stock?', 'Stock is checked when you place the order. If something sells out, you will be told which item to adjust.'],
]
export function FAQ() {
  useSeo({ title: 'FAQ', description: 'Answers about ordering, MTN MoMo payment and delivery at ISOKO FRESH MARKET.' })
  const [open, setOpen] = useState(0)
  return (
    <div className="container-x max-w-3xl py-10">
      <h1 className="text-3xl font-extrabold">Frequently asked questions</h1>
      <div className="mt-6 space-y-3">
        {FAQS.map(([q, a], i) => (
          <div key={q} className="card">
            <button className="flex w-full items-center justify-between gap-3 p-4 text-left font-bold" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>{q}<ChevronDown className={`shrink-0 transition ${open === i ? 'rotate-180' : ''}`} /></button>
            {open === i && <p className="px-4 pb-4 text-sm text-gray-700">{a}</p>}
          </div>
        ))}
      </div>
      <p className="mt-8 text-sm">Still need help? <Link to="/contact" className="font-bold text-brand">Contact us</Link></p>
    </div>
  )
}

export function Privacy() {
  useSeo({ title: 'Privacy policy' })
  const { storeName, email } = useSettings()
  return (
    <Doc title="Privacy Policy" updated="Review and update before launch">
      <p>{storeName} respects your privacy. This policy explains what we collect and why. It is a general template: please have it reviewed against Rwanda's data protection law (Law N° 058/2021) before going live.</p>
      <h2>Information we collect</h2>
      <ul><li>Account details: name, phone number, email and delivery addresses.</li><li>Order details: items, amounts, delivery information and order status.</li><li>Payment confirmation details you submit: MoMo transaction ID, phone number, amount and an optional screenshot.</li></ul>
      <h2>How we use it</h2><p>To process and deliver orders, verify payments, contact you about your order, and improve our service. We send promotional email only to people who subscribe.</p>
      <h2>Sharing</h2><p>We do not sell your personal data. Information is shared only with delivery staff who need it to deliver your order, and with service providers that host our systems.</p>
      <h2>Security</h2><p>Payment screenshots are stored privately and are visible only to you and authorised staff. We never see your MoMo PIN.</p>
      <h2>Your rights</h2><p>You can view and update your profile, and request deletion of your data by contacting us{email ? ` at ${email}` : ''}.</p>
    </Doc>
  )
}

export function Terms() {
  useSeo({ title: 'Terms and conditions' })
  const { storeName, merchantCode } = useSettings()
  return (
    <Doc title="Terms and Conditions" updated="Review and update before launch">
      <p>By using {storeName} you agree to these terms. This is a general template: please have it reviewed by a legal professional before launch.</p>
      <h2>Orders</h2><p>An order is accepted once payment has been verified by our team. Prices are in Rwandan Francs (RWF) and include no hidden fees: the delivery fee is shown before you order. Products are subject to availability.</p>
      <h2>Payment</h2><p>Payments are made via MTN Mobile Money to merchant code {merchantCode}. Always verify the merchant name and exact amount before confirming. Submitting a transaction reference does not guarantee confirmation; payments are verified manually and may be rejected if details do not match.</p>
      <h2>Delivery</h2><p>Estimated delivery times are not guarantees. Please provide an accurate address and phone number and be reachable at delivery.</p>
      <h2>Cancellations and refunds</h2><p>Unpaid orders can be cancelled online. Paid orders are cancelled and refunded by contacting us; refunds are processed manually.</p>
      <h2>Fresh products</h2><p>Please inspect fresh goods on delivery and report any quality issue promptly.</p>
    </Doc>
  )
}

export function NotFound() {
  useSeo({ title: 'Page not found' })
  return (
    <div className="container-x flex min-h-[55vh] flex-col items-center justify-center text-center">
      <p className="text-7xl font-black text-brand">404</p><h1 className="mt-2 text-2xl font-extrabold">Page not found</h1>
      <p className="mt-2 text-sm text-gray-600">The page you're looking for doesn't exist or has moved.</p>
      <Button to="/" className="mt-6">Back to home</Button>
    </div>
  )
}

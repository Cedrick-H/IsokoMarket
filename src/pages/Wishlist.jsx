import { Heart } from 'lucide-react'
import ProductGrid from '../components/products/ProductGrid'
import { EmptyState, ErrorBox, ProductGridSkeleton } from '../components/common/Feedback'
import Button from '../components/common/Button'
import { useWishlist } from '../context/WishlistContext'
import useAsync from '../hooks/useAsync'
import useSeo from '../hooks/useSeo'
import { getProductsByIds } from '../services/catalog'

export default function Wishlist() {
  useSeo({ title: 'Wishlist' })
  const { ids } = useWishlist()
  const { data, loading, error, reload } = useAsync(() => getProductsByIds(ids).then((r) => r.filter((p) => p.is_active)), [ids.join(',')])
  return (
    <div className="container-x py-8">
      <h1 className="text-2xl font-extrabold sm:text-3xl">My wishlist</h1>
      <div className="mt-6">
        {!ids.length ? <EmptyState icon={Heart} title="Your wishlist is empty" text="Tap the heart on any product to save it here." action={<Button to="/shop">Browse products</Button>} />
          : loading ? <ProductGridSkeleton count={4} /> : error ? <ErrorBox message={error} onRetry={reload} /> : <ProductGrid products={data} />}
      </div>
    </div>
  )
}

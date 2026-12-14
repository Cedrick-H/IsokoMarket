import { categoryImg } from './images'
import bananas from '../assets/images/fresh-bananas.jpg'
import veg from '../assets/images/fruits-vegetables.jpg'
import juice from '../assets/images/sugarcane-juice.jpg'
import bread from '../assets/images/wheat-bread.jpg'
import soy from '../assets/images/soy-milk.jpg'
import tofu from '../assets/images/homemade-tofu.jpg'
import salad from '../assets/images/fruit-salad.jpg'

// Local fallback photos (from the supplied assets) used until an admin uploads a category image.
const FALLBACK = {
  'fresh-fruits': bananas, 'fresh-vegetables': veg, beverages: juice, 'bakery-products': bread,
  'dairy-products': soy, 'packaged-foods': tofu, snacks: salad, 'grains-cereals': bread,
}
export const categoryVisual = (c) => categoryImg(c.image_path) || FALLBACK[c.slug] || null

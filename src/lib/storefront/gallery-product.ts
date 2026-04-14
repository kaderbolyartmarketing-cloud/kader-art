/** Gallery grid card — `id` may be numeric (legacy mocks) or string slug (database). */
export type GalleryProduct = {
  id: string | number
  slug?: string
  name: string
  price: string
  mainImage: string
  hoverImages: string[]
  dimensions: string
  medium: string
  year: string
  description: string
  interval?: ReturnType<typeof setInterval>
}

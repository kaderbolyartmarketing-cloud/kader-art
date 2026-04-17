import { createServiceClient } from '@/lib/supabase/service'

const DEFAULT_BUCKET = 'product-images'

function sanitizePathSegment(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}

export function getProductImagesBucket() {
  return process.env.SUPABASE_PRODUCT_IMAGES_BUCKET || DEFAULT_BUCKET
}

export async function uploadProductImage(params: {
  file: File
  slug: string
}): Promise<{ publicUrl: string; objectPath: string }> {
  const { file, slug } = params
  const bucket = getProductImagesBucket()
  const safeSlug = sanitizePathSegment(slug || 'product')
  const safeFileName = sanitizePathSegment(file.name || 'image')
  const objectPath = `products/${safeSlug}/${Date.now()}-${safeFileName}`
  const bytes = Buffer.from(await file.arrayBuffer())

  const supabase = createServiceClient()
  const { error } = await supabase.storage.from(bucket).upload(objectPath, bytes, {
    contentType: file.type || undefined,
    upsert: false,
  })

  if (error) {
    throw new Error(
      `Failed to upload image to bucket "${bucket}" at "${objectPath}": ${error.message}`
    )
  }

  const { data } = supabase.storage.from(bucket).getPublicUrl(objectPath)
  if (!data.publicUrl) {
    throw new Error('Failed to resolve public URL for uploaded image')
  }

  return { publicUrl: data.publicUrl, objectPath }
}


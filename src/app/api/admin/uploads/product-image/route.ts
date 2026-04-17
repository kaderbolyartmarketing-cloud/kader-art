import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/auth/admin'
import { uploadProductImage } from '@/lib/storage/product-images'

export async function POST(request: NextRequest) {
  try {
    await requireAdmin()
    const formData = await request.formData()
    const file = formData.get('file')
    const slug = String(formData.get('slug') || '').trim()

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Image file is required' }, { status: 400 })
    }

    if (!slug) {
      return NextResponse.json({ error: 'Product slug is required' }, { status: 400 })
    }

    const uploaded = await uploadProductImage({ file, slug })
    return NextResponse.json({ success: true, imageUrl: uploaded.publicUrl, objectPath: uploaded.objectPath })
  } catch (error) {
    if (error instanceof Error && error.message === 'Admin access required') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const message = error instanceof Error ? error.message : 'Upload failed'
    const isMissingServiceKey = message.includes('SUPABASE_SERVICE_ROLE_KEY')
    const isStorageBucketIssue =
      message.includes('bucket') ||
      message.includes('Bucket not found') ||
      message.includes('not found')

    return NextResponse.json(
      {
        error: message,
        hint: isMissingServiceKey
          ? 'Set SUPABASE_SERVICE_ROLE_KEY in runtime environment variables (local + deploy).'
          : isStorageBucketIssue
            ? 'Verify storage bucket exists (default: product-images) or set SUPABASE_PRODUCT_IMAGES_BUCKET.'
            : undefined,
      },
      { status: 500 }
    )
  }
}


import Link from 'next/link'
import Image from 'next/image'
import { createClient } from '../../../../lib/supabase/server'

// Force dynamic rendering - admin pages require authentication
export const dynamic = 'force-dynamic'

export default async function ProductsPage() {
  const supabase = await createClient()
  
  const { data: products, error } = await supabase
    .from('products')
    .select(`
      *,
      product_categories (
        categories (
          name,
          slug
        )
      ),
      product_images (
        file_path,
        alt,
        sort_order
      ),
      variants (
        sku,
        prices (
          amount_cents,
          currency
        ),
        inventory (
          quantity
        )
      )
    `)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching products:', error)
  }

  return (
    <div className="admin-products">
      <div className="admin-products-header">
        <div className="admin-products-title-section">
          <h1 className="admin-products-title">Products</h1>
          <p className="admin-products-subtitle">
            Manage your product inventory
          </p>
        </div>
        <div className="admin-products-actions">
          <Link
            href="/admin/import"
            className="admin-button secondary"
          >
            Import CSV
          </Link>
          <Link
            href="/admin/products/new"
            className="admin-button primary"
          >
            Add Product
          </Link>
        </div>
      </div>

      <div className="admin-products-list">
        {!products || products.length === 0 ? (
          <div className="admin-products-empty">
            <svg
              className="admin-products-empty-icon"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"
              />
            </svg>
            <h3 className="admin-products-empty-title">No products</h3>
            <p className="admin-products-empty-description">
              Get started by creating a new product or importing from CSV.
            </p>
            <div className="admin-products-empty-actions">
              <Link
                href="/admin/products/new"
                className="admin-button primary"
              >
                Add Product
              </Link>
            </div>
          </div>
        ) : (
          <ul className="admin-products-list-items">
            {products.map((product) => (
              <li key={product.id} className="admin-products-list-item">
                <div className="admin-product-item">
                  <div className="admin-product-content">
                    <div className="admin-product-image">
                      {product.product_images && product.product_images.length > 0 ? (
                        <Image
                          src={product.product_images[0].file_path}
                          alt={product.product_images[0].alt || product.title}
                          width={80}
                          height={80}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="admin-product-image-placeholder">
                          <svg
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                            />
                          </svg>
                        </div>
                      )}
                    </div>
                    <div className="admin-product-details">
                      <div className="admin-product-header">
                        <h3 className="admin-product-title">
                          {product.title}
                        </h3>
                        <span className={`admin-product-status ${
                          product.status === 'published' ? 'published' : 'draft'
                        }`}>
                          {product.status}
                        </span>
                      </div>
                      <p className="admin-product-meta">
                        {product.product_categories?.map((pc: { categories?: { name: string } }) => pc.categories?.name).join(', ') || 'No categories'}
                      </p>
                      <p className="admin-product-meta">
                        SKU: {product.variants?.[0]?.sku || 'No SKU'} | 
                        Price: ${product.variants?.[0]?.prices?.[0]?.amount_cents ? (product.variants[0].prices[0].amount_cents / 100).toFixed(2) : 'N/A'} | 
                        Stock: {product.variants?.[0]?.inventory?.[0]?.quantity || 0}
                      </p>
                    </div>
                  </div>
                  <div className="admin-product-actions">
                    <Link
                      href={`/admin/products/${product.id}/edit`}
                      className="admin-product-link primary"
                    >
                      Edit
                    </Link>
                    <Link
                      href={`/artwork/${product.slug}`}
                      target="_blank"
                      className="admin-product-link secondary"
                    >
                      View
                    </Link>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

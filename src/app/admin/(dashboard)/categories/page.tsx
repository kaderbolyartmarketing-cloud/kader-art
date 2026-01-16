import Link from 'next/link'
import { createClient } from '../../../../lib/supabase/server'

// Force dynamic rendering - admin pages require authentication
export const dynamic = 'force-dynamic'

export default async function CategoriesPage() {
  const supabase = await createClient()
  
  const { data: categories, error } = await supabase
    .from('categories')
    .select(`
      *,
      product_categories (
        products (
          title
        )
      )
    `)
    .order('name', { ascending: true })

  if (error) {
    console.error('Error fetching categories:', error)
  }

  return (
    <div className="admin-categories">
      <div className="admin-categories-header">
        <div className="admin-categories-title-section">
          <h1 className="admin-categories-title">Categories</h1>
          <p className="admin-categories-subtitle">
            Manage product categories
          </p>
        </div>
        <div className="admin-products-actions">
          <Link
            href="/admin"
            className="admin-button secondary"
          >
            Back to Dashboard
          </Link>
          <Link
            href="/admin/categories/new"
            className="admin-button primary"
          >
            Add Category
          </Link>
        </div>
      </div>

      <div className="admin-categories-list">
        {!categories || categories.length === 0 ? (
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
                d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"
              />
            </svg>
            <h3 className="admin-products-empty-title">No categories</h3>
            <p className="admin-products-empty-description">
              Get started by creating a new category.
            </p>
            <div className="admin-products-empty-actions">
              <Link
                href="/admin/categories/new"
                className="admin-button primary"
              >
                Add Category
              </Link>
            </div>
          </div>
        ) : (
          <ul className="admin-categories-list-items">
            {categories.map((category) => (
              <li key={category.id} className="admin-categories-list-item">
                <div className="admin-category-item">
                  <div className="admin-category-content">
                    <div className="admin-category-info">
                      <h3 className="admin-category-name">
                        {category.name}
                      </h3>
                      <p className="admin-category-description">
                        {category.description || 'No description'}
                      </p>
                      <p className="admin-category-description">
                        Slug: {category.slug} | 
                        Products: {category.product_categories?.length || 0}
                      </p>
                    </div>
                  </div>
                  <div className="admin-category-actions">
                    <Link
                      href={`/admin/categories/${category.id}/edit`}
                      className="admin-category-link"
                    >
                      Edit
                    </Link>
                    <Link
                      href={`/artwork/${category.slug}`}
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

# CSV Product Import Guide

This guide explains how to bulk import products into the Kader Boly Art website using CSV files.

## Quick Start

1. Navigate to `/admin/import` in your admin dashboard
2. Download the CSV template
3. Fill in your product data
4. Upload the completed CSV file

## CSV Column Reference

### Required Fields

| Column | Description | Example |
|--------|-------------|---------|
| `product_slug` | URL-friendly unique identifier | `abstract-painting-1` |
| `product_title` | Product display name | `Abstract Expression #1` |
| `sku` | Unique stock keeping unit | `ABS-001` |
| `price` | Price in dollars | `250.00` |
| `inventory_quantity` | Stock quantity | `1` |

### Product Information Fields

| Column | Description | Example |
|--------|-------------|---------|
| `product_description` | Detailed product description | `A vibrant abstract painting...` |
| `product_status` | Publication status | `published` or `draft` |
| `dimensions` | Physical dimensions | `24 x 36 inches` |
| `medium` | Art medium/materials | `Oil on Canvas` |
| `year` | Year created | `2024` |

### Categorization & Images

| Column | Description | Example |
|--------|-------------|---------|
| `category_slugs` | Pipe-separated categories | `abstracts\|paintings` |
| `image_urls` | Pipe-separated image paths | `/images/img1.jpg\|/images/img2.jpg` |

### Pricing & Inventory

| Column | Description | Example |
|--------|-------------|---------|
| `currency` | Currency code | `USD` (default) |
| `price` | Base price in dollars | `250.00` |
| `compare_at_price` | Original price (optional) | `300.00` |
| `inventory_quantity` | Stock count | `1` |

### Variant Options (Optional)

| Column | Description | Example |
|--------|-------------|---------|
| `option1` | First variant option | `Size` |
| `option2` | Second variant option | `Color` |
| `option3` | Third variant option | `Frame` |

### Print Products

For products that are available as prints, set `is_print` to `true` and configure print options:

| Column | Description | Example |
|--------|-------------|---------|
| `is_print` | Is this a print product? | `true` or `false` |
| `print_canvas_full_frame` | Canvas print sizes with full frame | `Small (16x20)\|Medium (24x32)\|Large (36x48)` |
| `print_canvas_scroll_frame` | Canvas print sizes with scroll frame | `Small (16x20)\|Medium (24x32)` |
| `print_canvas_no_frame` | Canvas print sizes without frame | `Small (16x20)\|Medium (24x32)\|Large (36x48)` |
| `print_paper_full_frame` | Paper print sizes with full frame | `Small (16x20)\|Medium (24x32)` |
| `print_paper_scroll_frame` | Paper print sizes with scroll frame | `Small (16x20)` |
| `print_paper_no_frame` | Paper print sizes without frame | `Small (16x20)\|Medium (24x32)\|Large (36x48)` |

## Examples

### Example 1: Original Painting

```csv
product_slug,product_title,product_description,product_status,category_slugs,image_urls,sku,currency,price,compare_at_price,inventory_quantity,dimensions,medium,year,is_print
abstract-1,"Abstract Expression","A vibrant painting",published,abstracts|paintings,/images/abstract.jpg,ABS-001,USD,2500.00,3000.00,1,"24 x 36 inches","Oil on Canvas",2024,false
```

### Example 2: Print Product with Multiple Options

```csv
product_slug,product_title,product_description,product_status,category_slugs,image_urls,sku,currency,price,inventory_quantity,dimensions,medium,year,is_print,print_canvas_full_frame,print_paper_no_frame
landscape-print-1,"Sunset Landscape Print","Beautiful landscape",published,prints|landscapes,/images/landscape.jpg,PRINT-001,USD,50.00,100,"16 x 20 inches","Digital Print",2024,true,"Small (16x20)|Medium (24x32)|Large (36x48)","Small (16x20)|Medium (24x32)"
```

## Important Notes

### Data Format Rules

1. **Pipe Separator**: Use `|` to separate multiple values in:
   - category_slugs
   - image_urls  
   - All print option fields

2. **Prices**: Always use dollars with decimals (e.g., `25.00` not `2500`)

3. **Slugs**: Must be:
   - Unique across all products
   - URL-friendly (lowercase, hyphens only)
   - No spaces or special characters

4. **SKUs**: Must be unique across all products

5. **Boolean Values**: For `is_print`, use:
   - `true`, `1`, or `yes` for true
   - `false`, `0`, or `no` for false

### Print Options

When `is_print` is true:
- At least one print option should be provided
- Size format: `Label (WIDTHxHEIGHT)` e.g., `Small (16x20)`
- The product show page will use these options for the configurator
- Leave print option columns empty for original artworks

### Image Paths

- Images should be relative to the public directory
- Example: `/images/artwork/painting1.jpg`
- First image in the list becomes the main product image
- Additional images appear in the gallery

### Categories

- Categories will be auto-created if they don't exist
- Category names are auto-generated from slugs
- Example: `animal-migrations` → `Animal Migrations`

## Workflow

1. **Prepare Images**: Upload artwork images to `/public/images/`
2. **Fill CSV**: Use the template and follow the format
3. **Test Import**: Start with a few products to verify
4. **Review**: Check imported products in the admin dashboard
5. **Adjust**: Make corrections and re-import if needed

## Troubleshooting

### Common Errors

**"SKU must be unique"**
- Check for duplicate SKUs in your CSV
- Search existing products for conflicts

**"Invalid price format"**
- Ensure prices use decimal format: `250.00`
- Don't include currency symbols

**"Product slug is required"**
- Every row must have a slug
- Check for empty cells

**"Failed to create product"**
- Check all required fields are filled
- Verify data types match expectations

### Update vs Create

The import system automatically:
- **Creates** products with new slugs
- **Updates** products with existing slugs
- Replaces categories and images on update
- Updates pricing and inventory

## Best Practices

1. **Backup First**: Export existing products before bulk updates
2. **Small Batches**: Import 10-20 products at a time for easier troubleshooting
3. **Consistent Naming**: Use clear, consistent naming conventions
4. **Test Data**: Try with test products first
5. **Version Control**: Keep copies of your import CSVs

## Support

For issues or questions:
- Check the import results for specific error messages
- Review the CSV format instructions in the import page
- Verify your data matches the template format


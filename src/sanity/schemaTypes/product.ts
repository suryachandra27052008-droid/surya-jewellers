import { defineField, defineType } from 'sanity';

export const product = defineType({
  name: 'product',
  title: 'Product',
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      title: 'Product Name',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: {
        source: 'name',
        maxLength: 96,
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'sku',
      title: 'SKU',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'price',
      title: 'Price (INR)',
      type: 'number',
      validation: (Rule) => Rule.required().positive(),
    }),
    defineField({
      name: 'category',
      title: 'Category',
      type: 'reference',
      to: [{ type: 'category' }],
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'silverWeight',
      title: 'Silver Weight (grams)',
      type: 'number',
      validation: (Rule) => Rule.positive(),
    }),
    defineField({
      name: 'mainStoneType',
      title: 'Main Stone Type',
      type: 'string',
      options: {
        list: [
          { title: 'Diamond', value: 'Diamond' },
          { title: 'Ruby', value: 'Ruby' },
          { title: 'Emerald', value: 'Emerald' },
          { title: 'Sapphire', value: 'Sapphire' },
          { title: 'None', value: 'None' },
        ],
      },
    }),
    defineField({
      name: 'totalCaratWeight',
      title: 'Total Carat Weight',
      type: 'number',
      validation: (Rule) => Rule.positive(),
    }),
    defineField({
      name: 'diamondColorClarity',
      title: 'Diamond Color & Clarity',
      type: 'string',
      description: 'e.g., G/VS1, F/VVS2',
    }),
    defineField({
      name: 'secondaryStoneType',
      title: 'Secondary Stone Type',
      type: 'string',
      description: 'e.g., Yellow Sapphire, Coral',
    }),
    defineField({
      name: 'csWeight',
      title: 'Colored Stone Weight (ct)',
      type: 'number',
      validation: (Rule) => Rule.positive(),
    }),
    defineField({
      name: 'diamondWeight',
      title: 'Diamond Weight (ct)',
      type: 'number',
      validation: (Rule) => Rule.positive(),
    }),
    defineField({
      name: 'grossWeight',
      title: 'Gross Weight (g)',
      type: 'number',
      validation: (Rule) => Rule.positive(),
    }),
    defineField({
      name: 'allStones',
      title: 'All Stones',
      type: 'array',
      of: [{ type: 'string' }],
      description: 'All gemstones present in this piece',
    }),
    defineField({
      name: 'stoneColour',
      title: 'Verified gemstone colour',
      type: 'string',
      description: 'Actual colour of this piece. Separate additional colours with / (up to three).',
      validation: Rule => Rule.max(100),
    }),
    defineField({
      name: 'productColour',
      title: 'Visible colours (including metal tone)',
      type: 'string',
      description: 'Main colour first. Use / between colours. Describe appearance, not metal composition.',
      validation: Rule => Rule.max(100).regex(/^[^/]+(?:\/[^/]+){0,2}$/),
    }),
    defineField({
      name: 'designStyle',
      title: 'Design or silhouette',
      type: 'string',
      description: 'For example, Floral or Halo. Do not include the product category.',
      validation: Rule => Rule.max(40),
    }),
    defineField({
      name: 'centreShape',
      title: 'Centre stone outline',
      description: 'Visible shape only, not a cut grade or treatment.',
      type: 'string',
      validation: Rule => Rule.max(30),
    }),
    defineField({
      name: 'shoppingPhotoUrl',
      title: 'Preferred Shopping photo',
      description: 'URL of a current gallery photo. Leave blank to use the first photo.',
      type: 'url',
      validation: Rule => Rule.uri({ scheme: ['https'] }),
    }),
    defineField({
      name: 'manufacturerPartNumber',
      title: 'Manufacturer part number (MPN)',
      description: 'Only if assigned by the manufacturer. Do not enter an internal inventory code.',
      type: 'string',
      validation: Rule => Rule.max(70),
    }),
    defineField({
      name: 'gtin',
      title: 'Verified GS1 GTIN',
      description: 'Only enter an official GTIN assigned to this item. Leave blank otherwise.',
      type: 'string',
      validation: Rule => Rule.regex(/^(?:\d{8}|\d{12,14})$/),
    }),
    defineField({
      name: 'barcode',
      title: 'Barcode',
      type: 'string',
    }),
    defineField({
      name: 'images',
      title: 'Product Images',
      type: 'array',
      of: [
        {
          type: 'image',
          options: {
            hotspot: true,
          },
        },
      ],
      validation: (Rule) => Rule.min(1).max(5),
    }),
    defineField({
      name: 'description',
      title: 'Description',
      type: 'text',
      rows: 4,
    }),
    defineField({
      name: 'stockQuantity',
      title: 'Stock Quantity',
      type: 'number',
      description: 'Maximum number of pieces a customer can buy. Default is 1.',
      initialValue: 1,
      validation: (Rule) => Rule.required().integer().min(0),
    }),
    defineField({
      name: 'featured',
      title: 'Featured Product',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'inStock',
      title: 'In Stock',
      type: 'boolean',
      initialValue: true,
    }),
  ],
  preview: {
    select: {
      title: 'name',
      subtitle: 'price',
      media: 'images.0',
    },
    prepare({ title, subtitle, media }) {
      return {
        title,
        subtitle: subtitle ? `₹${subtitle.toLocaleString('en-IN')}` : '',
        media,
      };
    },
  },
});

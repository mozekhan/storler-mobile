// constants/fieldHelp.js
/**
 * Centralized contextual field help registry for Storler Mobile.
 * Each entry explains what the field means, how it affects calculations or
 * platform behaviour, and provides a clear business example.
 */
export const FIELD_HELP = {
  productName: {
    title: 'Product Name',
    description: 'The display name customers and staff see in POS, catalogues, quotations, and receipts.',
    example: 'e.g. Premium Basmati Rice 50kg',
  },
  sku: {
    title: 'SKU (Stock Keeping Unit)',
    description: 'A unique internal product code used to track inventory, variants, and stock movements accurately.',
    example: 'e.g. RICE-BAS-50KG',
  },
  barcode: {
    title: 'Barcode',
    description: 'EAN, UPC, or custom barcode scanned by the mobile POS camera for instant checkout.',
    example: 'e.g. 6151100045123',
  },
  costPrice: {
    title: 'Cost Price',
    description: 'Your purchase or landed cost per base unit. Used to calculate profit margins and enforce below-cost selling blocks. Hidden from staff without cost-view permission.',
    example: 'e.g. 42,000',
  },
  sellingPrice: {
    title: 'Standard Selling Price',
    description: 'The default retail selling price per base unit when no price list, quantity tier, promotion, or customer agreement applies.',
    example: 'e.g. 50,000',
  },
  minSellingPrice: {
    title: 'Minimum Selling Price',
    description: 'The lowest price staff may charge during negotiation. Prices below this floor require manager approval when minimum-price protection is enabled.',
    example: 'e.g. 46,500',
  },
  maxDiscountPercent: {
    title: 'Maximum Discount (%)',
    description: 'Caps the percentage discount a salesperson can give on this product before manager approval is triggered.',
    example: 'e.g. 10 (max 10% off)',
  },
  pricingMode: {
    title: 'Product Pricing Mode',
    description: 'Controls whether this product inherits business pricing rules or uses a dedicated pricing behaviour (e.g. strictly Fixed, Negotiable, Multi-List, or Tiered).',
    example: 'Choose "Inherit Business Default" for standard items or "Fixed" to lock a price.',
  },
  defaultPricingMethod: {
    title: 'Default Pricing Method',
    description: 'Sets the primary pricing model for your business or store. Individual products can still override this setting.',
    example: 'e.g. Hybrid (all enabled methods) or Fixed (retail only).',
  },
  negotiationMode: {
    title: 'Negotiation Mode',
    description: 'Controls whether cashiers/sales staff can bargain or adjust unit prices at POS.',
    example: 'Disabled = locked prices; Controlled = within role limits; Flexible = allows manager override approvals.',
  },
  allowPriceIncrease: {
    title: 'Allow Price Increase',
    description: 'When enabled, staff may sell above the standard resolved price. When disabled, any price increase triggers an approval violation.',
    example: 'Disable for strict regulated pricing (e.g. pharmacies).',
  },
  enforceMinSellingPrice: {
    title: 'Enforce Minimum Selling Price',
    description: 'Blocks or requires manager approval whenever a negotiated price falls below a product’s configured minimum selling price.',
    example: 'Recommended ON to protect target profit margins.',
  },
  blockBelowCost: {
    title: 'Block Sales Below Cost',
    description: 'Prevents staff from selling any item below its recorded cost price unless they hold explicit below-cost permission or manager approval.',
    example: 'Recommended ON to stop accidental losses.',
  },
  taxInclusive: {
    title: 'Tax-Inclusive Pricing',
    description: 'When enabled, product prices already include tax (tax is extracted for receipts rather than added on top). When off, tax is added at checkout.',
    example: 'ON: ₦10,000 item with 7.5% VAT charges ₦10,000 total. OFF: charges ₦10,750.',
  },
  taxRate: {
    title: 'Tax Rate (%)',
    description: 'Percentage tax applied to this product or store at checkout and recorded permanently on the transaction snapshot.',
    example: 'e.g. 7.5 for 7.5% VAT',
  },
  discountStacking: {
    title: 'Discount Stacking Policy',
    description: 'Defines what happens when multiple discounts apply (e.g. customer agreement + quantity tier + promotion).',
    example: 'Priority First = top rule wins; Best Price = lowest price for customer; Stack All = combine stackable rules.',
  },
  roundingMode: {
    title: 'Monetary Rounding Mode',
    description: 'Controls decimal-safe rounding for tax, discounts, and totals across POS, quotations, and receipts.',
    example: 'HALF_UP is standard commercial rounding.',
  },
  priceList: {
    title: 'Price List',
    description: 'A named tier of prices such as Retail, Wholesale, Distributor, or VIP. Selecting a price list recalculates all cart prices automatically.',
    example: 'e.g. Wholesale Price List',
  },
  quantityTier: {
    title: 'Quantity Tier',
    description: 'Automatically lowers the unit price when a customer buys within a minimum–maximum quantity bracket.',
    example: 'e.g. 10–49 units at ₦4,500 each; 50+ units at ₦4,200 each.',
  },
  unitConversion: {
    title: 'Selling Unit & Conversion Factor',
    description: 'Sell the same inventory in alternative packaging (Pack, Box, Carton). Conversion factor is how many base units are deducted from stock per unit sold.',
    example: 'e.g. Carton with conversion factor 24 deducts 24 bottles from inventory.',
  },
  promotionalPrice: {
    title: 'Promotional Price',
    description: 'Temporary discounted price active between optional start and end dates. Automatically reverts to normal pricing once expired.',
    example: 'e.g. Weekend Flash Sale — ₦4,200',
  },
  customerGroup: {
    title: 'Customer Group',
    description: 'Groups customers (e.g. Retail, Wholesale, Corporate) to automatically apply a default price list and group discount at POS.',
    example: 'e.g. Wholesale Buyers',
  },
  assignedPriceList: {
    title: 'Assigned Price List',
    description: 'Automatically applies this price list whenever the customer is selected in POS or Quotations.',
    example: 'e.g. Distributor Tier A',
  },
  stockQuantity: {
    title: 'Stock Quantity',
    description: 'Current on-hand inventory in base units for the active store/warehouse.',
    example: 'e.g. 120',
  },
  reorderLevel: {
    title: 'Reorder Point / Low-Stock Level',
    description: 'Triggers low-stock alerts when available stock drops to or below this threshold.',
    example: 'e.g. 15',
  },
  paymentMethod: {
    title: 'Payment Method',
    description: 'How the customer pays for the sale (Cash, Card, Bank Transfer, Mobile Money). Recorded on the payment and receipt.',
    example: 'e.g. Transfer',
  },
  documentDiscount: {
    title: 'Order-Level Discount',
    description: 'An optional discount applied across the whole cart subtotal (fixed amount or percentage), validated against business pricing rules.',
    example: 'e.g. 5% or ₦1,000 off order',
  },
  deliveryFee: {
    title: 'Delivery / Additional Charges',
    description: 'Extra shipping, delivery, or handling charges added to the final payable total and displayed on the receipt.',
    example: 'e.g. ₦2,500 delivery fee',
  },
  overrideReason: {
    title: 'Override / Negotiation Reason',
    description: 'Required audit note explaining why a unit price was adjusted from the system price. Saved in the Pricing Audit Log.',
    example: 'e.g. Regular bulk buyer price match',
  },
};

export const OPTION_HELP = {
  negotiationMode: {
    DISABLED: 'Prices are strictly locked; cashiers cannot negotiate at POS.',
    CONTROLLED: 'Staff can discount up to their role limit; deeper discounts require manager approval.',
    FLEXIBLE_WITH_APPROVAL: 'Open bargaining with mandatory manager approval whenever limits or floors are exceeded.',
  },
  pricingMode: {
    INHERIT: 'Follows your business-wide Pricing Settings.',
    FIXED: 'Always sells at the fixed standard price (no lists, tiers, or promos).',
    NEGOTIABLE: 'Allows bargaining within configured role & floor limits.',
    MULTI_LIST: 'Uses Retail, Wholesale, or custom price list entries.',
    TIERED: 'Applies volume-based quantity tiers automatically.',
    HYBRID: 'Combines price lists, quantity tiers, customer agreements, and promotions.',
  },
  stackingMode: {
    PRIORITY_FIRST: 'Applies only the highest-priority eligible rule.',
    BEST_PRICE: 'Automatically gives the customer the lowest eligible price.',
    STACK_ALL: 'Combines all eligible stackable discounts up to the max cap.',
    EXCLUSIVE: 'Strictly applies one single discount source with no stacking.',
  },
  roundingMode: {
    HALF_UP: 'Standard commercial rounding (0.5 rounds up).',
    HALF_EVEN: 'Banker’s rounding (reduces cumulative rounding bias).',
    UP: 'Always rounds up to the nearest currency unit.',
    DOWN: 'Always rounds down to the nearest currency unit.',
  },
};

export default FIELD_HELP;

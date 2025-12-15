import {
  ShoppingCart,
  Package,
  Heart,
  Eye,
  Search,
  Filter,
  CreditCard,
  Truck,
  Users,
  BarChart3,
  Tag,
  Image,
  MessageSquare,
  ArrowRight,
  CheckCircle,
  Zap,
  Gift
} from 'lucide-react';
import { ComponentElement } from './BasicComponents';

export const productComponents: ComponentElement[] = [
  {
    id: 'wc-products',
    name: 'Products',
    icon: Package,
    category: 'Product Elements',
    description: 'Product grid/list display',
    defaultContent: {
      productsPerPage: 12,
      columns: 4,
      layout: 'grid', // grid, list, carousel
      orderBy: 'date', // date, title, menu_order, popularity, rating, price
      order: 'desc',
      showImage: true,
      showTitle: true,
      showPrice: true,
      showRating: true,
      showAddToCart: true,
      showSale: true,
      showCategories: false,
      onSale: false,
      featured: false,
      category: '',
      tag: '',
      ids: '',
      skus: ''
    },
    defaultSettings: {
      columnGap: '2rem',
      rowGap: '2rem',
      cardBackground: '#ffffff',
      cardBorder: '1px solid #e5e7eb',
      cardBorderRadius: '8px',
      cardPadding: '1rem',
      imageRatio: '1:1',
      titleColor: '#333333',
      titleSize: '1rem',
      priceColor: '#3b82f6',
      priceSize: '1.125rem',
      saleBadgeColor: '#ef4444',
      ratingColor: '#fbbf24',
      buttonStyle: 'primary'
    }
  },
  {
    id: 'wc-product-categories',
    name: 'Product Categories',
    icon: Tag,
    category: 'Product Elements',
    description: 'Product category grid',
    defaultContent: {
      number: 12,
      columns: 4,
      orderBy: 'name', // name, slug, count, menu_order
      order: 'asc',
      showImage: true,
      showCount: true,
      showDescription: false,
      hideEmpty: true,
      parent: '',
      ids: '',
      layout: 'grid' // grid, list
    },
    defaultSettings: {
      columnGap: '2rem',
      rowGap: '2rem',
      cardBackground: '#ffffff',
      cardBorder: '1px solid #e5e7eb',
      cardBorderRadius: '8px',
      imageRatio: '1:1',
      titleColor: '#333333',
      titleSize: '1.125rem',
      countColor: '#666666',
      countSize: '0.875rem',
      hoverEffect: 'lift'
    }
  },
  {
    id: 'wc-single-product',
    name: 'Single Product',
    icon: Package,
    category: 'Product Elements',
    description: 'Product detail layout',
    defaultContent: {
      showGallery: true,
      showTitle: true,
      showPrice: true,
      showRating: true,
      showDescription: true,
      showShortDescription: true,
      showMeta: true,
      showTabs: true,
      showRelated: true,
      showUpsells: true,
      galleryLayout: 'thumbnails', // thumbnails, slider, grid
      galleryPosition: 'left' // left, right, top, bottom
    },
    defaultSettings: {
      galleryWidth: '50%',
      contentWidth: '48%',
      spacing: '2rem',
      titleSize: '2rem',
      titleColor: '#333333',
      priceSize: '1.5rem',
      priceColor: '#3b82f6',
      buttonStyle: 'primary',
      buttonSize: 'large',
      tabsStyle: 'horizontal' // horizontal, vertical, accordion
    }
  },
  {
    id: 'wc-add-to-cart',
    name: 'Add to Cart',
    icon: ShoppingCart,
    category: 'Product Elements',
    description: 'Add to cart button',
    defaultContent: {
      productId: '',
      showQuantity: true,
      showPrice: true,
      showStock: true,
      showVariations: true,
      style: 'button', // button, form, quick-view
      text: 'Add to Cart',
      successMessage: 'Product added to cart!',
      redirect: false,
      redirectUrl: ''
    },
    defaultSettings: {
      backgroundColor: '#3b82f6',
      textColor: '#ffffff',
      fontSize: '1rem',
      fontWeight: 'medium',
      padding: '0.75rem 1.5rem',
      borderRadius: '6px',
      width: 'auto', // auto, full
      hoverEffect: 'darken',
      loadingText: 'Adding...'
    }
  },
  {
    id: 'wc-cart',
    name: 'Cart',
    icon: ShoppingCart,
    category: 'Product Elements',
    description: 'Shopping cart display',
    defaultContent: {
      showCoupons: true,
      showShipping: true,
      showTotals: true,
      showThumbnails: true,
      showQuantity: true,
      showRemove: true,
      showContinueShopping: true,
      continueShopping: 'Continue Shopping',
      proceedToCheckout: 'Proceed to Checkout',
      layout: 'table' // table, list, compact
    },
    defaultSettings: {
      tableBackground: '#ffffff',
      tableBorder: '1px solid #e5e7eb',
      headerBackground: '#f8fafc',
      headerTextColor: '#374151',
      rowPadding: '1rem',
      thumbnailSize: '80px',
      quantityInputWidth: '80px',
      buttonStyle: 'primary',
      totalsBackground: '#f8fafc'
    }
  },
  {
    id: 'wc-checkout',
    name: 'Checkout',
    icon: CreditCard,
    category: 'Product Elements',
    description: 'Checkout form',
    defaultContent: {
      layout: 'two-column', // one-column, two-column, stepped
      showOrderReview: true,
      showCoupons: true,
      showCreateAccount: true,
      showShippingFirst: false,
      showPaymentMethods: true,
      showTerms: true,
      showOrderNotes: true,
      showLoginForm: false
    },
    defaultSettings: {
      formBackground: '#ffffff',
      formBorder: '1px solid #e5e7eb',
      formBorderRadius: '8px',
      formPadding: '2rem',
      fieldSpacing: '1rem',
      columnGap: '3rem',
      labelColor: '#374151',
      inputBackground: '#ffffff',
      inputBorder: '1px solid #d1d5db',
      buttonStyle: 'primary'
    }
  },
  {
    id: 'wc-my-account',
    name: 'My Account',
    icon: Users,
    category: 'Product Elements',
    description: 'Customer account dashboard',
    defaultContent: {
      showNavigation: true,
      showDashboard: true,
      showOrders: true,
      showDownloads: true,
      showAddresses: true,
      showAccountDetails: true,
      navigationPosition: 'left', // left, right, top
      showWelcomeMessage: true,
      ordersPerPage: 10
    },
    defaultSettings: {
      backgroundColor: '#ffffff',
      navigationBackground: '#f8fafc',
      navigationWidth: '250px',
      contentPadding: '2rem',
      navigationPadding: '1rem',
      linkColor: '#3b82f6',
      activeLinkColor: '#1e40af',
      borderColor: '#e5e7eb',
      borderRadius: '8px'
    }
  },
  {
    id: 'wc-order-tracking',
    name: 'Order Tracking',
    icon: Truck,
    category: 'Product Elements',
    description: 'Order tracking form',
    defaultContent: {
      showOrderNumber: true,
      showBillingEmail: true,
      title: 'Track Your Order',
      description: 'Enter your order details to track your shipment.',
      buttonText: 'Track Order',
      notFoundMessage: 'Order not found. Please check your details.'
    },
    defaultSettings: {
      backgroundColor: '#ffffff',
      formBackground: '#f8fafc',
      formPadding: '2rem',
      formBorderRadius: '8px',
      fieldSpacing: '1rem',
      titleColor: '#333333',
      titleSize: '1.5rem',
      inputBackground: '#ffffff',
      inputBorder: '1px solid #d1d5db',
      buttonStyle: 'primary'
    }
  },
  {
    id: 'wc-mini-cart',
    name: 'Mini Cart',
    icon: ShoppingCart,
    category: 'Product Elements',
    description: 'Cart dropdown/sidebar',
    defaultContent: {
      trigger: 'icon', // icon, text, icon-count, custom
      position: 'right', // left, right, top, bottom
      showThumbnails: true,
      showQuantity: true,
      showPrice: true,
      showSubtotal: true,
      showButtons: true,
      showShipping: false,
      viewCartText: 'View Cart',
      checkoutText: 'Checkout',
      emptyMessage: 'Your cart is empty'
    },
    defaultSettings: {
      triggerIconSize: '1.5rem',
      triggerIconColor: '#333333',
      backgroundColor: '#ffffff',
      overlayColor: 'rgba(0,0,0,0.5)',
      width: '350px',
      maxHeight: '400px',
      padding: '1rem',
      borderRadius: '8px',
      boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
      itemSpacing: '1rem',
      thumbnailSize: '60px'
    }
  },
  {
    id: 'wc-product-search',
    name: 'Product Search',
    icon: Search,
    category: 'Product Elements',
    description: 'Product search with filters',
    defaultContent: {
      showFilters: true,
      showSorting: true,
      showResults: true,
      showPagination: true,
      ajax: true,
      placeholder: 'Search products...',
      filters: ['category', 'price', 'rating', 'brand'],
      sortOptions: ['popularity', 'rating', 'date', 'price', 'price-desc'],
      resultsPerPage: 12,
      layout: 'grid'
    },
    defaultSettings: {
      searchBackground: '#ffffff',
      searchBorder: '1px solid #d1d5db',
      searchBorderRadius: '6px',
      filterBackground: '#f8fafc',
      filterPadding: '1rem',
      filterSpacing: '1rem',
      resultsSpacing: '2rem',
      buttonStyle: 'primary'
    }
  },
  {
    id: 'wc-product-filter',
    name: 'Product Filter',
    icon: Filter,
    category: 'Product Elements',
    description: 'Product filtering widget',
    defaultContent: {
      filterBy: 'category', // category, price, attribute, rating, brand
      displayType: 'list', // list, dropdown, checkbox, radio, range
      showCounts: true,
      showHierarchy: true,
      showClearAll: true,
      ajax: true,
      multiSelect: true,
      orderBy: 'name',
      hideEmpty: true
    },
    defaultSettings: {
      backgroundColor: '#ffffff',
      titleColor: '#333333',
      titleSize: '1.125rem',
      linkColor: '#666666',
      activeLinkColor: '#3b82f6',
      countColor: '#999999',
      borderColor: '#e5e7eb',
      padding: '1rem',
      spacing: '0.5rem'
    }
  },
  {
    id: 'wc-wishlist',
    name: 'Wishlist',
    icon: Heart,
    category: 'Product Elements',
    description: 'Product wishlist',
    defaultContent: {
      showButton: true,
      buttonText: 'Add to Wishlist',
      removeText: 'Remove from Wishlist',
      showIcon: true,
      iconPosition: 'left', // left, right, only
      showCount: false,
      requireLogin: false,
      showPage: true,
      allowSharing: true
    },
    defaultSettings: {
      buttonBackground: 'transparent',
      buttonColor: '#666666',
      buttonActiveColor: '#ef4444',
      iconSize: '1.25rem',
      fontSize: '0.875rem',
      borderRadius: '6px',
      padding: '0.5rem 1rem',
      hoverEffect: 'scale',
      showTooltip: true
    }
  },
  {
    id: 'wc-compare',
    name: 'Product Compare',
    icon: Eye,
    category: 'Product Elements',
    description: 'Product comparison',
    defaultContent: {
      showButton: true,
      buttonText: 'Compare',
      maxProducts: 4,
      showAttributes: true,
      showImages: true,
      showPrices: true,
      showRatings: true,
      showAddToCart: true,
      layout: 'table' // table, grid
    },
    defaultSettings: {
      buttonBackground: 'transparent',
      buttonColor: '#666666',
      iconSize: '1.25rem',
      fontSize: '0.875rem',
      tableBackground: '#ffffff',
      tableBorder: '1px solid #e5e7eb',
      headerBackground: '#f8fafc',
      cellPadding: '1rem'
    }
  },
  {
    id: 'wc-quick-view',
    name: 'Quick View',
    icon: Eye,
    category: 'Product Elements',
    description: 'Product quick view modal',
    defaultContent: {
      showButton: true,
      buttonText: 'Quick View',
      showIcon: true,
      trigger: 'button', // button, hover, click
      showGallery: true,
      showTitle: true,
      showPrice: true,
      showRating: true,
      showDescription: true,
      showAddToCart: true,
      showMeta: false
    },
    defaultSettings: {
      buttonBackground: 'rgba(0,0,0,0.7)',
      buttonColor: '#ffffff',
      iconSize: '1.25rem',
      fontSize: '0.875rem',
      modalWidth: '800px',
      modalBackground: '#ffffff',
      overlayColor: 'rgba(0,0,0,0.8)',
      borderRadius: '8px',
      padding: '2rem'
    }
  },
  {
    id: 'wc-recently-viewed',
    name: 'Recently Viewed',
    icon: Eye,
    category: 'Product Elements',
    description: 'Recently viewed products',
    defaultContent: {
      title: 'Recently Viewed Products',
      productsNumber: 6,
      columns: 3,
      showImage: true,
      showTitle: true,
      showPrice: true,
      showAddToCart: true,
      cookieExpiry: 30, // days
      hideIfEmpty: true
    },
    defaultSettings: {
      titleColor: '#333333',
      titleSize: '1.5rem',
      backgroundColor: '#f8fafc',
      padding: '2rem',
      borderRadius: '8px',
      productSpacing: '1rem',
      cardBackground: '#ffffff',
      cardBorder: '1px solid #e5e7eb'
    }
  },
  {
    id: 'wc-cross-sells',
    name: 'Cross-sells',
    icon: Zap,
    category: 'Product Elements',
    description: 'Cross-sell products',
    defaultContent: {
      title: 'You may also like',
      productsNumber: 4,
      columns: 4,
      showImage: true,
      showTitle: true,
      showPrice: true,
      showAddToCart: true,
      location: 'cart' // cart, checkout, both
    },
    defaultSettings: {
      titleColor: '#333333',
      titleSize: '1.5rem',
      backgroundColor: '#ffffff',
      padding: '2rem',
      borderRadius: '8px',
      productSpacing: '1rem',
      cardBackground: '#ffffff',
      cardBorder: '1px solid #e5e7eb'
    }
  },
  {
    id: 'wc-upsells',
    name: 'Up-sells',
    icon: ArrowRight,
    category: 'Product Elements',
    description: 'Up-sell products',
    defaultContent: {
      title: 'Upgrade Your Purchase',
      productsNumber: 4,
      columns: 4,
      showImage: true,
      showTitle: true,
      showPrice: true,
      showAddToCart: true,
      showSavings: true
    },
    defaultSettings: {
      titleColor: '#333333',
      titleSize: '1.5rem',
      backgroundColor: '#ffffff',
      padding: '2rem',
      borderRadius: '8px',
      productSpacing: '1rem',
      cardBackground: '#ffffff',
      cardBorder: '1px solid #e5e7eb',
      savingsColor: '#10b981'
    }
  },
  {
    id: 'wc-reviews',
    name: 'Product Reviews',
    icon: MessageSquare,
    category: 'Product Elements',
    description: 'Product reviews and ratings',
    defaultContent: {
      showRating: true,
      showReviewForm: true,
      showReviewList: true,
      requireLogin: false,
      verifiedOwner: false,
      reviewsPerPage: 10,
      showHelpful: true,
      showPhotos: true,
      allowGuests: true
    },
    defaultSettings: {
      backgroundColor: '#ffffff',
      borderColor: '#e5e7eb',
      borderRadius: '8px',
      padding: '1.5rem',
      starColor: '#fbbf24',
      starSize: '1rem',
      reviewSpacing: '1.5rem',
      avatarSize: '48px',
      ratingBarColor: '#fbbf24',
      ratingBarBackground: '#e5e7eb'
    }
  },
  {
    id: 'wc-sale-flash',
    name: 'Sale Flash',
    icon: Tag,
    category: 'Product Elements',
    description: 'Sale badge/flash',
    defaultContent: {
      text: 'Sale!',
      showPercentage: true,
      showAmount: false,
      position: 'top-left', // top-left, top-right, bottom-left, bottom-right
      shape: 'circle', // circle, square, rounded, ribbon
      animation: 'none' // none, pulse, bounce, flash
    },
    defaultSettings: {
      backgroundColor: '#ef4444',
      textColor: '#ffffff',
      fontSize: '0.75rem',
      fontWeight: 'bold',
      size: '3rem',
      borderRadius: '50%',
      zIndex: 10
    }
  },
  {
    id: 'wc-stock-status',
    name: 'Stock Status',
    icon: CheckCircle,
    category: 'Product Elements',
    description: 'Product stock status',
    defaultContent: {
      showIcon: true,
      showText: true,
      showQuantity: false,
      lowStockThreshold: 5,
      inStockText: 'In Stock',
      outOfStockText: 'Out of Stock',
      lowStockText: 'Low Stock',
      backorderText: 'Available on backorder'
    },
    defaultSettings: {
      inStockColor: '#10b981',
      outOfStockColor: '#ef4444',
      lowStockColor: '#f59e0b',
      backorderColor: '#3b82f6',
      fontSize: '0.875rem',
      iconSize: '1rem',
      spacing: '0.25rem'
    }
  },
  {
    id: 'wc-price',
    name: 'Product Price',
    icon: Tag,
    category: 'Product Elements',
    description: 'Product price display',
    defaultContent: {
      showRegularPrice: true,
      showSalePrice: true,
      showCurrency: true,
      showSavings: true,
      savingsFormat: 'amount', // amount, percentage, both
      showTax: false,
      taxText: 'incl. tax'
    },
    defaultSettings: {
      regularPriceColor: '#666666',
      salePriceColor: '#3b82f6',
      savingsColor: '#10b981',
      fontSize: '1.125rem',
      regularPriceSize: '1rem',
      salePriceSize: '1.25rem',
      savingsSize: '0.875rem',
      spacing: '0.5rem',
      strikethrough: true
    }
  },
  {
    id: 'wc-product-gallery',
    name: 'Product Gallery',
    icon: Image,
    category: 'Product Elements',
    description: 'Product image gallery',
    defaultContent: {
      layout: 'thumbnails', // thumbnails, slider, grid, stacked
      thumbnailPosition: 'bottom', // bottom, left, right, top
      showZoom: true,
      showLightbox: true,
      showFullscreen: true,
      autoplay: false,
      autoplaySpeed: 3000,
      showDots: false,
      showArrows: true
    },
    defaultSettings: {
      mainImageRatio: '1:1',
      thumbnailSize: '80px',
      thumbnailSpacing: '0.5rem',
      borderRadius: '8px',
      zoomLevel: 2,
      arrowColor: '#ffffff',
      arrowBackground: 'rgba(0,0,0,0.5)',
      dotColor: '#ffffff',
      dotActiveColor: '#3b82f6'
    }
  },
  {
    id: 'wc-checkout-steps',
    name: 'Checkout Steps',
    icon: CheckCircle,
    category: 'Product Elements',
    description: 'Checkout progress indicator',
    defaultContent: {
      steps: ['Cart', 'Information', 'Payment', 'Confirmation'],
      showIcons: true,
      showLabels: true,
      showProgress: true,
      currentStep: 1,
      clickable: false
    },
    defaultSettings: {
      activeColor: '#3b82f6',
      completedColor: '#10b981',
      inactiveColor: '#d1d5db',
      textColor: '#333333',
      activeTextColor: '#3b82f6',
      fontSize: '0.875rem',
      iconSize: '1.5rem',
      spacing: '2rem',
      connectorHeight: '2px'
    }
  },
  {
    id: 'wc-shipping-calculator',
    name: 'Shipping Calculator',
    icon: Truck,
    category: 'Product Elements',
    description: 'Shipping cost calculator',
    defaultContent: {
      showCountry: true,
      showState: true,
      showPostcode: true,
      showCity: false,
      calculateText: 'Calculate Shipping',
      updateText: 'Update',
      title: 'Calculate Shipping',
      showRates: true,
      defaultCountry: '',
      defaultState: ''
    },
    defaultSettings: {
      backgroundColor: '#f8fafc',
      borderColor: '#e5e7eb',
      borderRadius: '8px',
      padding: '1.5rem',
      fieldSpacing: '1rem',
      titleColor: '#333333',
      titleSize: '1.125rem',
      inputBackground: '#ffffff',
      inputBorder: '1px solid #d1d5db',
      buttonStyle: 'primary'
    }
  },
  {
    id: 'wc-coupon-form',
    name: 'Coupon Form',
    icon: Gift,
    category: 'Product Elements',
    description: 'Coupon code input',
    defaultContent: {
      placeholder: 'Coupon code',
      buttonText: 'Apply Coupon',
      showIcon: true,
      inline: true,
      showAppliedCoupons: true,
      removeText: 'Remove',
      successMessage: 'Coupon applied successfully!'
    },
    defaultSettings: {
      backgroundColor: '#ffffff',
      inputBackground: '#ffffff',
      inputBorder: '1px solid #d1d5db',
      inputBorderRadius: '6px',
      buttonBackground: '#3b82f6',
      buttonColor: '#ffffff',
      iconColor: '#666666',
      fontSize: '0.875rem',
      spacing: '0.5rem'
    }
  },
  {
    id: 'wc-order-summary',
    name: 'Order Summary',
    icon: BarChart3,
    category: 'Product Elements',
    description: 'Order totals summary',
    defaultContent: {
      showSubtotal: true,
      showTax: true,
      showShipping: true,
      showCoupons: true,
      showTotal: true,
      showItemCount: true,
      collapsible: false,
      defaultExpanded: true,
      title: 'Order Summary'
    },
    defaultSettings: {
      backgroundColor: '#f8fafc',
      borderColor: '#e5e7eb',
      borderRadius: '8px',
      padding: '1.5rem',
      titleColor: '#333333',
      titleSize: '1.25rem',
      rowSpacing: '0.75rem',
      totalColor: '#333333',
      totalSize: '1.125rem',
      totalWeight: 'bold'
    }
  },
  {
    id: 'wc-payment-methods',
    name: 'Payment Methods',
    icon: CreditCard,
    category: 'Product Elements',
    description: 'Payment options display',
    defaultContent: {
      showIcons: true,
      showLabels: true,
      showDescriptions: true,
      layout: 'vertical', // vertical, horizontal, grid
      allowSaved: true,
      showSaveOption: true,
      defaultMethod: '',
      iconStyle: 'brand' // brand, outline, filled
    },
    defaultSettings: {
      backgroundColor: '#ffffff',
      borderColor: '#e5e7eb',
      borderRadius: '8px',
      padding: '1rem',
      itemSpacing: '1rem',
      iconSize: '2rem',
      labelColor: '#333333',
      labelSize: '1rem',
      descriptionColor: '#666666',
      descriptionSize: '0.875rem',
      activeColor: '#3b82f6'
    }
  }
];

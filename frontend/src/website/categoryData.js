export const categoryIcons = {
  'Automotive Products': '🚗', 'Baby & Maternity': '🍼', 'Beauty & Personal Care': '🧴',
  'Books & Stationery': '📚', 'Building & Home Improvement': '🧱', 'Computers & Accessories': '💻',
  Electronics: '🎧', Fashion: '👕', 'Gardening & Outdoor': '🌿', 'Gifts & Handicrafts': '🎁',
  'Grocery & Gourmet Food': '🛒', 'Health & Wellness': '🩺', 'Home & Kitchen': '🍳',
  'Home Appliances': '🏠', 'Industrial & Business Supplies': '⚙️', Jewellery: '💍',
  'Mobiles & Accessories': '📱', 'Musical Instruments': '🎵', 'Office Products': '🗂️',
  'Pet Supplies': '🐾', 'Renewable Energy': '☀️', 'Sports & Fitness': '⚽', 'Toys & Baby Products': '🧸',
  'Agriculture Services': '🌾', 'Automobile Services': '🚗', 'Beauty & Wellness Services': '💆',
  'Business & Professional Services': '💼', 'Construction Services': '🏗️', 'Digital Marketing Services': '📣',
  'Education & Training Services': '🎓', 'Event & Wedding Services': '🎉', 'Finance & Insurance Services': '💳',
  'Gardening Services': '🌱', 'Healthcare Services': '🩺', 'Home Services': '🏠',
  'IT & Technology Services': '💻', 'Laundry Services': '🧺', 'Logistics Services': '🚚',
  'Personal Services': '🤝', 'Pet Care Services': '🐾', 'Photography & Media Services': '📷',
  'Rental Services': '🔑', 'Repair & Maintenance Services': '🔧', 'Security Services': '🛡️',
  'Travel & Hospitality Services': '✈️',
}

const productDepartmentDescriptions = {
  'Automotive Products': 'Browse categories for vehicle parts, accessories and automotive care.',
  'Baby & Maternity': 'Explore products for babies, parents and maternity needs.',
  'Beauty & Personal Care': 'Explore beauty, grooming and personal care categories.',
  'Books & Stationery': 'Browse books, writing materials and stationery categories.',
  'Building & Home Improvement': 'Explore materials and supplies for building and home improvement.',
  'Computers & Accessories': 'Browse computers and related accessories.',
  Electronics: 'Explore electronics and related accessories.',
  Fashion: 'Browse clothing and fashion categories.',
  'Gardening & Outdoor': 'Explore gardening and outdoor product categories.',
  'Gifts & Handicrafts': 'Browse gift ideas and handcrafted product categories.',
  'Grocery & Gourmet Food': 'Explore grocery and food categories.',
  'Health & Wellness': 'Browse health and wellness product categories.',
  'Home & Kitchen': 'Explore products for the home and kitchen.',
  'Home Appliances': 'Browse home appliance categories.',
  'Industrial & Business Supplies': 'Explore supplies for industrial and business use.',
  Jewellery: 'Browse jewellery categories.',
  'Mobiles & Accessories': 'Explore mobile phones and accessories.',
  'Musical Instruments': 'Browse musical instrument categories.',
  'Office Products': 'Explore products for office use.',
  'Pet Supplies': 'Browse supplies for pets.',
  'Renewable Energy': 'Explore renewable energy product categories.',
  'Sports & Fitness': 'Browse sports and fitness product categories.',
  'Toys & Baby Products': 'Explore toys and products for babies.',
}

export function productCategoryDetails(item) {
  const department = item.group?.trim()
  return {
    imageUrl: '/images/product-category.svg',
    icon: categoryIcons[department] || '📦',
    description: `${item.subcategory} is listed under ${item.category}${department ? ` in ${department}` : ''}. ${productDepartmentDescriptions[department] || 'Explore related product categories in the directory.'}`,
  }
}

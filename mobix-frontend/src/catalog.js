export const categories = {
  mobile: 'Mobile phones',
  accessory: 'Accessories',
  laptop: 'Laptops',
  tablet: 'Tablets',
  gaming: 'Gaming',
  computer: 'PCs & components',
  audio: 'Audio',
  wearable: 'Wearables',
  camera: 'Cameras',
  tv: 'TVs & displays',
  appliance: 'Home appliances',
  other: 'Other electronics',
}

export const conditionGrades = [
  { grade: 'Like New', color: '#22C55E', desc: 'No scratches, original accessories, under 3 months old' },
  { grade: 'Excellent', color: '#3B82F6', desc: 'Minor signs of use, fully functional, all accessories included' },
  { grade: 'Good', color: '#F59E0B', desc: 'Visible wear but fully functional, may lack some accessories' },
  { grade: 'Fair', color: '#F97316', desc: 'Noticeable damage or missing parts, functional with caveats' },
  { grade: 'For Parts', color: '#F43F5E', desc: 'Not fully functional, sold as-is for repair or parts' },
]

export const CITIES = ['Lahore', 'Karachi', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Peshawar']
export const CONDITIONS = conditionGrades.map(c => c.grade)
export const conditionColor = Object.fromEntries(conditionGrades.map(c => [c.grade, c.color]))
export const CONDITION_DESC = Object.fromEntries(conditionGrades.map(c => [c.grade, c.desc]))
export const formatPrice = price => 'Rs. ' + Number(price).toLocaleString('en-PK')

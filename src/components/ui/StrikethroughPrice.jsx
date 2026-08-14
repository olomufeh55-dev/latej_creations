/**
 * StrikethroughPrice Component
 * Renders the current price, and if an old price is provided, renders the old price
 * with an overlay "X" sign crossed over it.
 */
const StrikethroughPrice = ({ 
  price, 
  oldPrice, 
  currency = '₦', 
  priceClassName = 'fw-bold text-primary',
  oldPriceClassName = 'text-muted small fw-normal',
  className = 'd-flex align-items-center gap-2'
}) => {
  const hasOldPrice = oldPrice !== undefined && oldPrice !== null && oldPrice !== '' && parseFloat(oldPrice) > 0

  if (!hasOldPrice) {
    return <span className={priceClassName}>{currency}{parseFloat(price || 0).toLocaleString()}</span>
  }

  return (
    <div className={className}>
      {/* Old Price with dynamic overlay X */}
      <span 
        className={`position-relative px-1 ${oldPriceClassName}`}
        style={{ display: 'inline-block' }}
      >
        {currency}{parseFloat(oldPrice).toLocaleString()}
        {/* SVG overlay drawing a clean red X over the old price text */}
        <svg
          className="position-absolute top-0 start-0 w-100 h-100"
          style={{ pointerEvents: 'none' }}
          xmlns="http://www.w3.org/2000/svg"
        >
          <line x1="0" y1="0" x2="100%" y2="100%" stroke="var(--bs-danger, #dc3545)" strokeWidth="1.5" opacity="0.85" />
          <line x1="0" y1="100%" x2="100%" y2="0" stroke="var(--bs-danger, #dc3545)" strokeWidth="1.5" opacity="0.85" />
        </svg>
      </span>
      
      {/* New Price */}
      <span className={priceClassName}>
        {currency}{parseFloat(price || 0).toLocaleString()}
      </span>
    </div>
  )
}

export default StrikethroughPrice
